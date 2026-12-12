from django.contrib import admin, messages
from django.utils import timezone
from app.admin.mixins import RowActionsAdminMixin
from app.admin.resources import (
    CoinOrderResource,
    CoinProductResource,
    PrettyImportExportModelAdmin,
)
from app.models.coin import CoinProduct, CoinOrder
from app.services.portal.shop_service import cancel_order


@admin.register(CoinProduct)
class CoinProductAdmin(PrettyImportExportModelAdmin):
    resource_class = CoinProductResource

    list_display = ["name", "category", "price", "stock", "emoji", "is_active", "created_at"]
    list_filter = ["category", "is_active", "created_at"]
    search_fields = ["name", "description", "image_url"]
    readonly_fields = ["id", "created_at", "updated_at"]


@admin.register(CoinOrder)
class CoinOrderAdmin(PrettyImportExportModelAdmin):
    resource_class = CoinOrderResource

    def get_model_perms(self, request):
        return {}

    list_display = [
        "product_title",
        "student_name",
        "branch_name",
        "price",
        "balance_after",
        "status",
        "created_at",
    ]
    list_filter = ["status", "created_at"]
    search_fields = [
        "product_title",
        "student_name",
        "student_phone",
        "branch_name",
        "group_name",
    ]
    readonly_fields = [
        "id",
        "student_profile",
        "product",
        "product_title",
        "price",
        "student_name",
        "student_phone",
        "course_name",
        "branch_name",
        "group_name",
        "balance_before",
        "balance_after",
        "telegram_sent_at",
        "telegram_error",
        "is_admin_read",
        "admin_read_at",
        "created_at",
        "updated_at",
    ]

    def change_view(self, request, object_id, form_url="", extra_context=None):
        CoinOrder.objects.filter(
            pk=object_id,
            is_admin_read=False,
        ).update(
            is_admin_read=True,
            admin_read_at=timezone.now(),
        )
        return super().change_view(request, object_id, form_url, extra_context)

    actions = ["cancel_selected_orders"]

    def get_readonly_fields(self, request, obj=None):
        fields = list(super().get_readonly_fields(request, obj))
        # Bekor qilingan buyurtma qayta "bajarildi" qilinmasin — aks holda
        # coin qaytarilgan bo'lsa ham mahsulot beriladi.
        if obj is not None and obj.status == CoinOrder.StatusChoices.CANCELLED:
            fields.append("status")
        return fields

    def save_model(self, request, obj, form, change):
        if (
            change
            and "status" in form.changed_data
            and obj.status == CoinOrder.StatusChoices.CANCELLED
        ):
            # Holatni oddiy save bilan emas, servis orqali o'zgartiramiz:
            # u coin va mahsulotni bitta tranzaksiyada qaytaradi.
            _, error = cancel_order(order_id=obj.pk)
            if error:
                self.message_user(request, error, level=messages.WARNING)
            else:
                self.message_user(
                    request,
                    f"Buyurtma bekor qilindi: {obj.price} coin o‘quvchiga qaytarildi.",
                    level=messages.SUCCESS,
                )
            obj.refresh_from_db()
            return
        super().save_model(request, obj, form, change)

    @admin.action(description="Tanlangan buyurtmalarni bekor qilish (coin qaytariladi)")
    def cancel_selected_orders(self, request, queryset):
        cancelled = 0
        for order_id in queryset.values_list("pk", flat=True):
            _, error = cancel_order(order_id=order_id)
            if not error:
                cancelled += 1
        self.message_user(
            request,
            f"{cancelled} ta buyurtma bekor qilindi, coin o‘quvchilarga qaytarildi.",
            level=messages.SUCCESS,
        )
