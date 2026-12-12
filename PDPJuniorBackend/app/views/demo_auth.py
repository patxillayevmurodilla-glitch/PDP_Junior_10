"""Opt-in local demo account; never authenticates an existing real user."""
from hmac import compare_digest

from django.conf import settings
from django.db import transaction, IntegrityError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from app.models.auth import User, StudentProfile
from app.throttling import AuthEndpointThrottle

from app.services.demo_content import DEMO_ID, DEMO_PHONE, DEMO_PASSWORD, ensure_demo_content


class DemoLoginAPIView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [AuthEndpointThrottle]
    swagger_schema = None

    def enabled(self, request):
        return (
            settings.DEBUG and getattr(settings, 'PDP_DEMO_LOGIN', False)
            and settings.DATABASES['default']['ENGINE'] == 'django.db.backends.sqlite3'
            and request.META.get('REMOTE_ADDR') in ('127.0.0.1', '::1')
            and request.get_host().split(':')[0] in ('localhost', '127.0.0.1')
        )

    def get(self, request):
        return Response({'enabled': True}, headers={'Cache-Control': 'no-store'}) if self.enabled(request) else Response({'enabled': False}, status=404, headers={'Cache-Control': 'no-store'})

    def post(self, request):
        if not self.enabled(request):
            return Response({'message': 'Demo faqat lokal sinov uchun mavjud.'}, status=404)
        if (request.data.get('phone_number') != DEMO_PHONE or
                not compare_digest(str(request.data.get('password', '')).encode(), DEMO_PASSWORD.encode())):
            return Response({'message': 'Demo telefon yoki parol noto‘g‘ri.'}, status=400)
        try:
            with transaction.atomic():
                user, _ = User.objects.get_or_create(pk=DEMO_ID, defaults={
                    'phone_number': DEMO_PHONE, 'first_name': 'Demo', 'last_name': 'O‘quvchi',
                    'role': User.RoleChoices.STUDENT, 'password': '!',
                    'is_staff': False, 'is_superuser': False,
                })
                if (user.phone_number != DEMO_PHONE or not user.is_active or not user.is_student
                        or user.is_staff or user.is_superuser or user.has_usable_password()
                        or user.groups.exists() or user.user_permissions.exists()):
                    return Response({'message': 'Demo akkaunt xavfsizlik tekshiruvidan o‘tmadi.'}, status=409)
                profile, _ = StudentProfile.objects.get_or_create(user=user, defaults={'group_name': 'DEMO'})
                if profile.external_id or profile.pdp_access_token:
                    return Response({'message': 'Demo tashqi akkauntga ulanmasligi kerak.'}, status=409)
                ensure_demo_content(profile)
                refresh = RefreshToken.for_user(user)
                return Response({
                    'access_token': str(refresh.access_token), 'refresh_token': str(refresh),
                    'token_type': 'Bearer', 'user': {
                        'id': str(user.pk), 'phone_number': user.phone_number,
                        'first_name': user.first_name, 'last_name': user.last_name,
                        'full_name': user.full_name, 'group_name': profile.group_name,
                    },
                }, headers={'Cache-Control': 'no-store'})
        except IntegrityError:
            return Response({'message': 'Demo raqam band. Mavjud akkaunt o‘zgartirilmadi.'}, status=409)
