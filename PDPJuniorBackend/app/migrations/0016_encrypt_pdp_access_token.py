"""`StudentProfile.pdp_access_token` ni shifrlangan maydonga o'tkazadi.

Ustun turi o'zgarmaydi (text), faqat mavjud ochiq qiymatlar shifrlanadi.
Orqaga qaytarishda qiymatlar yana ochiq matnga yoziladi.
"""

from django.db import migrations

import app.utils.encrypted_fields
from app.utils.encrypted_fields import decrypt_value, encrypt_value


def _rows(StudentProfile, connection):
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT id, pdp_access_token FROM student_profiles "
            "WHERE pdp_access_token IS NOT NULL AND pdp_access_token <> ''"
        )
        return cursor.fetchall()


def encrypt_existing(apps, schema_editor):
    StudentProfile = apps.get_model("app", "StudentProfile")
    connection = schema_editor.connection
    with connection.cursor() as cursor:
        for pk, raw in _rows(StudentProfile, connection):
            new = encrypt_value(raw)
            if new != raw:
                cursor.execute(
                    "UPDATE student_profiles SET pdp_access_token = %s WHERE id = %s",
                    [new, pk],
                )


def decrypt_existing(apps, schema_editor):
    StudentProfile = apps.get_model("app", "StudentProfile")
    connection = schema_editor.connection
    with connection.cursor() as cursor:
        for pk, raw in _rows(StudentProfile, connection):
            new = decrypt_value(raw)
            if new != raw:
                cursor.execute(
                    "UPDATE student_profiles SET pdp_access_token = %s WHERE id = %s",
                    [new, pk],
                )


class Migration(migrations.Migration):

    dependencies = [
        ("app", "0015_uzbek_admin_labels"),
    ]

    operations = [
        migrations.AlterField(
            model_name="studentprofile",
            name="pdp_access_token",
            field=app.utils.encrypted_fields.EncryptedTextField(
                blank=True, null=True, verbose_name="PDP tokeni"
            ),
        ),
        migrations.RunPython(encrypt_existing, decrypt_existing),
    ]
