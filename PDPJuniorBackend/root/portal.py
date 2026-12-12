from django.conf import settings
from django.http import FileResponse, Http404
from django.views.decorators.http import require_safe

PAGES = frozenset("index about contact gallery heroes login register forgot_password forgot_password_verify reset_password sms_verification dashboard lessons bilim coin shop ranking profile payment practice".split())

@require_safe
def portal_page(request, page="index"):
    if page not in PAGES:
        raise Http404
    path = settings.FRONTEND_DIR / (page + ".html")
    if not path.is_file():
        raise Http404("Frontend is not installed")
    response = FileResponse(path.open("rb"), content_type="text/html; charset=utf-8")
    response["Cache-Control"] = "no-cache"
    return response
