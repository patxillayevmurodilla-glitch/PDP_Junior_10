import re

from rest_framework import serializers

from app.models.lead import Lead


def normalize_uz_phone(value: str) -> str:
    """'+998 90 123-45-67', '901234567', '998901234567' -> '+998901234567'."""
    digits = re.sub(r"\D", "", value or "")
    if digits.startswith("998"):
        digits = digits[3:]
    if len(digits) != 9:
        raise serializers.ValidationError("Telefon raqamini to‘liq kiriting (+998 XX XXX XX XX).")
    return f"+998{digits}"


class LeadCreateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=120, trim_whitespace=True)
    phone = serializers.CharField(max_length=32)
    course = serializers.CharField(max_length=60, required=False, allow_blank=True, default="")
    subject = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")
    message = serializers.CharField(max_length=2000, required=False, allow_blank=True, default="")
    source = serializers.ChoiceField(
        choices=Lead.SourceChoices.choices,
        required=False,
        default=Lead.SourceChoices.APPLICATION,
    )
    # Spam-botlar uchun tuzoq: odam ko'rmaydigan maydon. To'ldirilgan bo'lsa
    # ariza saqlanmaydi, lekin javob odatdagidek qaytadi.
    website = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_name(self, value):
        if not value.strip():
            raise serializers.ValidationError("Ismingizni kiriting.")
        return value.strip()

    def validate_phone(self, value):
        return normalize_uz_phone(value)

    def validate(self, attrs):
        if attrs["source"] == Lead.SourceChoices.CONTACT and not attrs.get("message", "").strip():
            raise serializers.ValidationError({"message": "Xabaringizni yozing."})
        return attrs
