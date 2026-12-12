from drf_yasg import openapi
from drf_yasg.utils import swagger_auto_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from app.serializers.lead import LeadCreateSerializer
from app.services.portal.lead_service import create_lead
from app.throttling import LeadThrottle

SUCCESS_MESSAGE = "Arizangiz qabul qilindi. Tez orada bog‘lanamiz."


class LeadCreateAPIView(APIView):
    """POST /api/leads — saytdagi "Kursga yozilish" va kontakt formasi."""

    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [LeadThrottle]

    @swagger_auto_schema(
        tags=["Public / Arizalar"],
        operation_summary="Kursga ariza yoki kontakt xabarini yuborish",
        operation_description=(
            "Token talab qilinmaydi. `source=application` — kursga ariza "
            "(`name`, `phone`, ixtiyoriy `course`); `source=contact` — kontakt "
            "xabari (`name`, `phone`, `message`, ixtiyoriy `subject`). Telefon "
            "istalgan ko‘rinishda yuborilishi mumkin, `+998XXXXXXXXX` ga keltiriladi. "
            "Ariza adminkada **Arizalar** bo‘limida va Telegram'da ko‘rinadi."
        ),
        request_body=LeadCreateSerializer,
        responses={
            201: openapi.Response(
                description="Ariza saqlandi.",
                examples={"application/json": {"success": True, "message": SUCCESS_MESSAGE}},
            ),
            400: openapi.Response(description="Ism yoki telefon noto‘g‘ri."),
            429: openapi.Response(description="Juda ko‘p so‘rov."),
        },
    )
    def post(self, request, *args, **kwargs):
        serializer = LeadCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = dict(serializer.validated_data)
        honeypot = data.pop("website", "")
        if not honeypot:
            create_lead(**data)
        return Response(
            {"success": True, "message": SUCCESS_MESSAGE},
            status=status.HTTP_201_CREATED,
        )
