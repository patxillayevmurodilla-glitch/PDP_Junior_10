"""Bazada shifrlangan holda saqlanadigan matn maydoni.

Nima uchun. `StudentProfile.pdp_access_token` — backend adminapi.pdp.uz ga
o'quvchi nomidan murojaat qiladigan haqiqiy credential. Ilgari u bazada
ochiq matnda turardi: baza zaxira nusxasi, JSON eksport yoki SQL
konsolga kirgan har kim barcha o'quvchilarning PDP tokenlarini o'qiy olardi.

Qanday ishlaydi. Qiymat Fernet (AES-128-CBC + HMAC) bilan shifrlanadi va
`enc:` prefiksi bilan saqlanadi. Kalit `FIELD_ENCRYPTION_KEY` env
o'zgaruvchisidan, u bo'lmasa `SECRET_KEY` dan hosil qilinadi.

* Prefikssiz (eski, ochiq) qiymat o'qilganda o'zgarishsiz qaytadi va
  keyingi saqlashda shifrlanadi — migratsiya ham shuni qiladi.
* Kalit almashsa, eski qiymatni ochib bo'lmaydi: maydon `None` qaytaradi.
  PDP tokeni uchun bu xavfsiz — o'quvchi keyingi kirishda yangi token oladi.
* Shifrlash tasodifiy, shuning uchun bu maydon bo'yicha `=` bilan
  qidirib bo'lmaydi (faqat `isnull` ishlaydi).
"""

import base64
import hashlib
import logging

from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.db import models

logger = logging.getLogger(__name__)

PREFIX = "enc:"


def _fernet() -> Fernet:
    raw = getattr(settings, "FIELD_ENCRYPTION_KEY", "") or ""
    if raw:
        try:
            return Fernet(raw.encode() if isinstance(raw, str) else raw)
        except (ValueError, TypeError):
            # To'g'ri Fernet kaliti emas — undan kalit hosil qilamiz.
            pass
    secret = raw or settings.SECRET_KEY
    digest = hashlib.sha256(f"pdpj-field-encryption:{secret}".encode()).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


def encrypt_value(value):
    if value in (None, ""):
        return value
    value = str(value)
    if value.startswith(PREFIX):
        return value
    return PREFIX + _fernet().encrypt(value.encode()).decode()


def decrypt_value(value):
    if value in (None, ""):
        return value
    value = str(value)
    if not value.startswith(PREFIX):
        return value  # eski, hali shifrlanmagan qiymat
    try:
        return _fernet().decrypt(value[len(PREFIX):].encode()).decode()
    except (InvalidToken, ValueError):
        logger.warning("Shifrlangan maydonni ochib bo'lmadi (kalit o'zgargan bo'lishi mumkin).")
        return None


class EncryptedTextField(models.TextField):
    def from_db_value(self, value, expression, connection):
        return decrypt_value(value)

    def to_python(self, value):
        return decrypt_value(super().to_python(value))

    def get_prep_value(self, value):
        return encrypt_value(super().get_prep_value(value))
