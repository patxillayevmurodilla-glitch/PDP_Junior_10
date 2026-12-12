from django.utils import translation


class AdminUzbekLocaleMiddleware:
    """Admin panel tilini brauzer tilidan qat’i nazar o‘zbekcha qiladi."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path.startswith("/admin"):
            translation.activate("uz")
            request.LANGUAGE_CODE = "uz"
        return self.get_response(request)


class AdminLoginRateLimitMiddleware:
    """Admin panelga parol tanlab kirishni (brute-force) cheklaydi.

    DRF throttle'lari faqat API view'larga ta'sir qiladi — Django admin
    login sahifasi umuman himoyalanmagan edi. Bu middleware bitta IP'dan
    ketma-ket muvaffaqiyatsiz urinishlarni sanaydi va chegaradan oshsa
    `ADMIN_LOGIN_LOCKOUT_SECONDS` davomida 429 qaytaradi. Muvaffaqiyatli
    kirish hisoblagichni nolga tushiradi.

    Kesh ishlamasa (Redis yiqilsa) so'rov o'tkaziladi — admin panel
    butunlay yopilib qolmasligi kerak.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    @staticmethod
    def _settings():
        from django.conf import settings

        return (
            getattr(settings, "ADMIN_LOGIN_MAX_ATTEMPTS", 10),
            getattr(settings, "ADMIN_LOGIN_LOCKOUT_SECONDS", 900),
        )

    def __call__(self, request):
        if request.method != "POST" or not request.path.rstrip("/").endswith("/admin/login"):
            return self.get_response(request)

        from django.core.cache import cache
        from django.http import HttpResponse

        from app.throttling import _client_ip

        max_attempts, lockout = self._settings()
        key = f"admin-login-fail:{_client_ip(request)}"

        try:
            failures = cache.get(key, 0) or 0
        except Exception:
            failures = 0

        if max_attempts and failures >= max_attempts:
            minutes = max(1, lockout // 60)
            return HttpResponse(
                f"Juda ko‘p urinish. {minutes} daqiqadan keyin qayta urinib ko‘ring.",
                status=429,
                content_type="text/plain; charset=utf-8",
            )

        response = self.get_response(request)

        try:
            # Muvaffaqiyatli login — redirect (302). Xato parol — forma
            # qaytadan chiziladi (200).
            if response.status_code in (301, 302, 303):
                cache.delete(key)
            elif response.status_code == 200:
                try:
                    cache.incr(key)
                except ValueError:
                    cache.set(key, 1, lockout)
        except Exception:
            pass
        return response
