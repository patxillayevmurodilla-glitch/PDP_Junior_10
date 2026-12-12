from django.db import models

from app.models.auth import BaseModel, uzb_phone_validator


class Lead(BaseModel):
    """Saytdagi "Kursga yozilish" va "Xabar yuborish" formalaridan kelgan ariza.

    Ilgari bu formalar hech narsa yubormasdi — faqat "Rahmat" oynasini
    ko'rsatardi, ya'ni ota-onalar qoldirgan arizalar yo'qolardi.
    """

    class SourceChoices(models.TextChoices):
        APPLICATION = "application", "Kursga ariza"
        CONTACT = "contact", "Kontakt xabari"

    class StatusChoices(models.TextChoices):
        NEW = "new", "Yangi"
        CONTACTED = "contacted", "Bog‘lanildi"
        CLOSED = "closed", "Yopildi"

    name = models.CharField(max_length=120, verbose_name="Ismi")
    phone = models.CharField(max_length=13, validators=[uzb_phone_validator], verbose_name="Telefon")
    course = models.CharField(max_length=60, blank=True, default="", verbose_name="Qiziqqan kurs")
    subject = models.CharField(max_length=200, blank=True, default="", verbose_name="Mavzu")
    message = models.TextField(blank=True, default="", verbose_name="Xabar")
    source = models.CharField(
        max_length=20,
        choices=SourceChoices.choices,
        default=SourceChoices.APPLICATION,
        verbose_name="Manba",
    )
    status = models.CharField(
        max_length=20,
        choices=StatusChoices.choices,
        default=StatusChoices.NEW,
        db_index=True,
        verbose_name="Holati",
    )
    admin_note = models.TextField(blank=True, default="", verbose_name="Admin izohi")
    telegram_sent_at = models.DateTimeField(blank=True, null=True, verbose_name="Telegramga yuborildi")
    telegram_error = models.TextField(blank=True, default="", verbose_name="Telegram xatosi")

    class Meta:
        db_table = "leads"
        ordering = ["-created_at"]
        verbose_name = "Ariza"
        verbose_name_plural = "Arizalar"

    def __str__(self):
        return f"{self.name} · {self.phone}"
