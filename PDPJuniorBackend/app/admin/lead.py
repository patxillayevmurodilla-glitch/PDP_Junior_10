from django.contrib import admin

from app.models.lead import Lead


@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = ("name", "phone", "source", "course", "status", "created_at")
    list_filter = ("status", "source", "course", "created_at")
    list_editable = ("status",)
    search_fields = ("name", "phone", "course", "subject", "message")
    readonly_fields = (
        "name", "phone", "course", "subject", "message", "source",
        "telegram_sent_at", "telegram_error", "created_at", "updated_at",
    )
    fields = (
        "status", "admin_note", "name", "phone", "source", "course",
        "subject", "message", "telegram_sent_at", "telegram_error",
        "created_at", "updated_at",
    )
    ordering = ("-created_at",)
    date_hierarchy = "created_at"

    def has_add_permission(self, request):
        # Arizalar faqat saytdan keladi.
        return False
