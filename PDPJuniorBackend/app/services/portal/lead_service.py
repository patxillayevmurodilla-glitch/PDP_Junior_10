"""Saytdagi ariza va kontakt formalarini qabul qilish."""

import html
import json
import logging
from urllib import error, request

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from app.models.lead import Lead

logger = logging.getLogger(__name__)


def create_lead(**data) -> Lead:
    lead = Lead.objects.create(**data)
    transaction.on_commit(lambda lead_id=lead.pk: _dispatch_lead_notification(lead_id))
    return lead


def _dispatch_lead_notification(lead_id):
    if settings.CELERY_ENABLED:
        from app.tasks import send_lead_notification_task

        send_lead_notification_task.delay(str(lead_id))
        return
    send_lead_notification(lead_id)


def build_lead_message(lead: Lead) -> str:
    created_at = timezone.localtime(lead.created_at).strftime("%d.%m.%Y %H:%M")
    lines = [
        f"<b>Yangi {html.escape(lead.get_source_display().lower())}</b>",
        "",
        f"<b>Ism:</b> {html.escape(lead.name)}",
        f"<b>Telefon:</b> {html.escape(lead.phone)}",
    ]
    if lead.course:
        lines.append(f"<b>Kurs:</b> {html.escape(lead.course)}")
    if lead.subject:
        lines.append(f"<b>Mavzu:</b> {html.escape(lead.subject)}")
    if lead.message:
        lines.append(f"<b>Xabar:</b> {html.escape(lead.message[:1500])}")
    lines.append(f"<b>Vaqt:</b> {created_at}")
    return "\n".join(lines)


def send_lead_notification(lead_id) -> bool:
    lead = Lead.objects.get(pk=lead_id)
    token = settings.TELEGRAM_BOT_TOKEN
    chat_id = getattr(settings, "TELEGRAM_LEADS_CHAT_ID", "")

    if not token or not chat_id:
        Lead.objects.filter(pk=lead_id).update(
            telegram_error="TELEGRAM_BOT_TOKEN yoki TELEGRAM_LEADS_CHAT_ID sozlanmagan."
        )
        return False

    payload = json.dumps(
        {
            "chat_id": chat_id,
            "text": build_lead_message(lead),
            "parse_mode": "HTML",
            "disable_web_page_preview": True,
        }
    ).encode("utf-8")
    telegram_request = request.Request(
        f"https://api.telegram.org/bot{token}/sendMessage",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with request.urlopen(telegram_request, timeout=5) as response:
            response_data = json.loads(response.read().decode("utf-8"))
        if not response_data.get("ok"):
            raise RuntimeError(response_data.get("description", "Telegram xatosi"))
    except (error.URLError, TimeoutError, RuntimeError, ValueError) as exc:
        logger.warning("Ariza Telegram'ga yuborilmadi: %s", exc)
        Lead.objects.filter(pk=lead_id).update(telegram_error=str(exc)[:1000])
        return False

    Lead.objects.filter(pk=lead_id).update(telegram_sent_at=timezone.now(), telegram_error="")
    return True
