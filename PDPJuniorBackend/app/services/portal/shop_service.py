from __future__ import annotations

from django.db import connection, transaction
from django.core.exceptions import ValidationError
from django.conf import settings

from app.models.auth import StudentProfile
from app.models.coin import CoinOrder, CoinProduct
from app.services.portal.shop_notification_service import (
    send_shop_order_notification,
)


def serialize_shop_product(product: CoinProduct, request=None) -> dict:
    image_url = product.get_display_image_url(request)

    return {
        "id": str(product.id),
        "title": product.name,
        "name": product.name,
        "description": product.description,
        "price": product.price,
        "category": product.category,
        "cat": product.category,
        "stock": product.stock,
        "emoji": product.emoji,
        "bg_gradient": product.bg_gradient,
        "image": image_url,
        "in_stock": product.stock > 0,
    }


def products_for_user(user):
    from app.services.demo_content import DEMO_ID, DEMO_GIFT_IDS, enabled
    products = CoinProduct.objects.filter(is_active=True)
    if getattr(user, 'pk', None) == DEMO_ID:
        return products.filter(pk__in=DEMO_GIFT_IDS) if enabled() else products.none()
    return products.exclude(pk__in=DEMO_GIFT_IDS)


def get_shop_catalog(*, category: str | None, request=None) -> dict:
    products = products_for_user(getattr(request, 'user', None)).order_by("price")
    if category and category != "all":
        products = products.filter(category=category)

    items = [serialize_shop_product(product, request) for product in products]
    categories = [
        {"id": "all", "label": "Barchasi"},
        {"id": "academy", "label": "Maktab", "emoji": "📚"},
        {"id": "gadget", "label": "Gadjetlar", "emoji": "📱"},
        {"id": "book", "label": "Kitoblar", "emoji": "📗"},
        {"id": "special", "label": "Maxsus", "emoji": "🎁"},
    ]
    return {"categories": categories, "products": items}


def get_student_balance(profile: StudentProfile) -> int:
    return profile.total_coin or 0


def serialize_order(order: CoinOrder) -> dict:
    return {
        "id": str(order.id),
        "title": order.product_title,
        "product_id": str(order.product_id) if order.product_id else None,
        "price": order.price,
        "status": order.status,
        "date": order.created_at.isoformat(),
    }


@transaction.atomic
def purchase_product(*, profile: StudentProfile, product_id) -> tuple[CoinOrder | None, str | None]:
    # DIQQAT: `select_for_update()` ni nullable FK'lar bo'yicha
    # `select_related()` bilan birga ishlatib bo'lmaydi. `course` va
    # `branch` null bo'lishi mumkin, shuning uchun Django LEFT OUTER JOIN
    # quradi va PostgreSQL "FOR UPDATE cannot be applied to the nullable
    # side of an outer join" xatosini beradi — ya'ni productionda HAR
    # BIR XARID 500 bilan tugardi. (SQLite bu cheklovni e'tiborsiz
    # qoldirgani uchun lokal testlarda ko'rinmasdi.)
    #
    # Yechim: PostgreSQL'da faqat asosiy jadvalni qulflaymiz (`of`),
    # buni qo'llab-quvvatlamaydigan backendlarda esa `select_related`siz.
    locked = StudentProfile.objects.select_for_update(
        of=("self",) if connection.features.has_select_for_update_of else ()
    )
    if connection.features.has_select_for_update_of:
        locked = locked.select_related("user", "course", "branch")
    profile = locked.get(pk=profile.pk)

    try:
        product = products_for_user(profile.user).select_for_update().get(id=product_id)
    except (CoinProduct.DoesNotExist, ValidationError, ValueError, TypeError):
        return None, "Mahsulot topilmadi."

    from app.services.demo_content import DEMO_ID
    if profile.user_id == DEMO_ID and CoinOrder.objects.filter(student_profile=profile, product=product).exclude(status=CoinOrder.StatusChoices.CANCELLED).exists():
        return None, "Bu sovg‘aga avval buyurtma berilgan."

    if product.stock <= 0:
        return None, "Mahsulot tugagan."

    balance_before = get_student_balance(profile)
    if balance_before < product.price:
        return None, "Coin yetarli emas."

    # Coin ikki manbadan keladi: `api_coin` (PDP boshqaradi, har
    # sinxronizatsiyada qayta yoziladi) va `test_coin` (biz beramiz).
    # Shuning uchun xarid ularning hech qaysisidan yechilmaydi — sarflangan
    # miqdor alohida `spent_coin` da yig'iladi va balans
    #   api_coin + test_coin - spent_coin
    # sifatida hisoblanadi. Aks holda keyingi PDP sinxronizatsiyasi
    # xaridni bekor qilib, cheksiz bepul sovg'aga yo'l ochardi.
    profile.spent_coin = (profile.spent_coin or 0) + product.price
    profile.recalculate_total_coin(save=False)
    profile.save(update_fields=["spent_coin", "total_coin", "updated_at"])

    product.stock -= 1
    product.save(update_fields=["stock", "updated_at"])

    order = CoinOrder.objects.create(
        student_profile=profile,
        product=product,
        product_title=product.name,
        price=product.price,
        status=CoinOrder.StatusChoices.PENDING,
        student_name=profile.user.full_name,
        student_phone=profile.user.phone_number,
        course_name=profile.course.name if profile.course else "",
        branch_name=profile.branch.name if profile.branch else "",
        group_name=profile.group_name,
        balance_before=balance_before,
        balance_after=profile.total_coin,
    )
    if profile.user_id != DEMO_ID:
        transaction.on_commit(
            lambda order_id=order.pk: _dispatch_shop_notification(order_id)
        )
    return order, None


@transaction.atomic
def cancel_order(*, order_id) -> tuple[CoinOrder | None, str | None]:
    """Buyurtmani bekor qiladi: coin o'quvchiga, mahsulot omborga qaytadi.

    Ilgari admin buyurtmani `cancelled` qilsa, o'quvchining `spent_coin` i
    ham, mahsulot `stock` i ham o'zgarmasdi — ya'ni bekor qilingan xarid
    uchun ham coin yechilgan bo'lib qolardi.

    Idempotent: allaqachon bekor qilingan buyurtma qayta bekor qilinmaydi
    (coin ikki marta qaytmaydi).
    """
    try:
        order = CoinOrder.objects.select_for_update().get(pk=order_id)
    except CoinOrder.DoesNotExist:
        return None, "Buyurtma topilmadi."

    if order.status == CoinOrder.StatusChoices.CANCELLED:
        return order, "Buyurtma allaqachon bekor qilingan."

    profile = StudentProfile.objects.select_for_update().get(pk=order.student_profile_id)
    profile.spent_coin = max(0, (profile.spent_coin or 0) - (order.price or 0))
    profile.recalculate_total_coin(save=False)
    profile.save(update_fields=["spent_coin", "total_coin", "updated_at"])

    if order.product_id:
        product = CoinProduct.objects.select_for_update().filter(pk=order.product_id).first()
        if product is not None:
            product.stock += 1
            product.save(update_fields=["stock", "updated_at"])

    order.status = CoinOrder.StatusChoices.CANCELLED
    order.save(update_fields=["status", "updated_at"])
    return order, None


def _dispatch_shop_notification(order_id):
    """Celery yoqilgan productionda HTTP Telegram so'rovini bloklamaydi."""
    if settings.CELERY_ENABLED:
        from app.tasks import send_shop_order_notification_task

        send_shop_order_notification_task.delay(str(order_id))
        return

    # Redis/Celery yo'q lokal muhit uchun mavjud xatti-harakat saqlanadi.
    send_shop_order_notification(order_id)
