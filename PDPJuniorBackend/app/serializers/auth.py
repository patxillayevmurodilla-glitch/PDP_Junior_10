import re
from rest_framework import serializers

# PDP SMS kodi raqamlardan iborat (frontend 6 xonali kutadi). Format xato
# bo'lsa so'rov tashqi servisga umuman yuborilmaydi.
SMS_CODE_RE = re.compile(r"^\d{4,8}$")


def validate_sms_code(value):
    value = (value or "").strip()
    if not SMS_CODE_RE.match(value):
        raise serializers.ValidationError("SMS kod faqat raqamlardan iborat bo‘lishi kerak.")
    return value


def validate_uzb_phone(value):
    if not re.match(r"^\+998\d{9}$", value):
        raise serializers.ValidationError(
            "Telefon raqami +998XXXXXXXXX formatida bo‘lishi kerak."
        )
    return value


class CheckPhoneSerializer(serializers.Serializer):
    phone_number = serializers.CharField(max_length=13)

    def validate_phone_number(self, value):
        return validate_uzb_phone(value)


class EnterPasswordSerializer(serializers.Serializer):
    phone_number = serializers.CharField(max_length=13)
    password = serializers.CharField(write_only=True)

    def validate_phone_number(self, value):
        return validate_uzb_phone(value)


class CheckSMSCodeSerializer(serializers.Serializer):
    sms_code_id = serializers.CharField(max_length=100)
    sms_code = serializers.CharField(max_length=8)
    phone_number = serializers.CharField(max_length=13)

    def validate_sms_code(self, value):
        return validate_sms_code(value)

    def validate_phone_number(self, value):
        return validate_uzb_phone(value)


class ForgotPasswordSerializer(serializers.Serializer):
    phone_number = serializers.CharField(max_length=13)

    def validate_phone_number(self, value):
        return validate_uzb_phone(value)


class VerifySMSCodeSerializer(serializers.Serializer):
    # DIQQAT: bu bosqichda kod PDP'da tekshirilmaydi — tekshirish kodni
    # "ishlatib yuboradi" va oxirgi bosqichda parol o'rnatib bo'lmay qoladi.
    # Shuning uchun bu yerda kamida format tekshiriladi; kodning to'g'riligini
    # PDP `set-new-password` bosqichida tasdiqlaydi.
    sms_code_id = serializers.CharField(max_length=100)
    sms_code = serializers.CharField(max_length=8)
    phone_number = serializers.CharField(max_length=13)

    def validate_sms_code(self, value):
        return validate_sms_code(value)

    def validate_phone_number(self, value):
        return validate_uzb_phone(value)


class SetNewPasswordSerializer(serializers.Serializer):
    pre_reset_token = serializers.CharField()
    password = serializers.CharField(write_only=True, min_length=6)
    repeat_password = serializers.CharField(write_only=True, min_length=6)

    def validate_phone_number(self, value):
        return validate_uzb_phone(value)

    def validate(self, attrs):
        if attrs["password"] != attrs["repeat_password"]:
            raise serializers.ValidationError({
                "repeat_password": "Parollar bir xil bo‘lishi kerak."
            })
        return attrs