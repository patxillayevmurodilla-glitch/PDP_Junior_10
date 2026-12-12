from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.core.cache import cache
from app.models import Course
from app.models.auth import StudentProfile
from app.services.demo_content import DEMO_ID, ensure_demo_content


class Command(BaseCommand):
    help = "Local demo: add four sample courses without changing existing courses."

    @transaction.atomic
    def handle(self, *args, **options):
        if not (settings.DEBUG and settings.PDP_DEMO_LOGIN and settings.DATABASES['default']['ENGINE'] == 'django.db.backends.sqlite3'):
            raise CommandError('Only local DEBUG SQLite demo is supported.')
        from .seed_frontend_data import COURSES
        for order, (name, description, image_url) in enumerate(COURSES, 1):
            Course.objects.get_or_create(name=name, defaults={
                'description': description, 'image_url': image_url,
                'sort_order': order, 'is_active': True,
            })
        profile = StudentProfile.objects.filter(user_id=DEMO_ID).select_related("user").first()
        ensure_demo_content(profile)
        transaction.on_commit(cache.clear)
        self.stdout.write(self.style.SUCCESS('Demo course, 30 questions and 8 gifts prepared; existing balances and stock preserved.'))
