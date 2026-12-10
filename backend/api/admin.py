from django.contrib import admin
from .models import Farm, Plot, Diagnosis, Observation, Alert


@admin.register(Farm)
class FarmAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "owner", "latitude", "longitude", "created_at")
    search_fields = ("name", "owner__username")


@admin.register(Plot)
class PlotAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "farm", "kind", "variety", "planting_date")
    list_filter = ("kind",)


@admin.register(Diagnosis)
class DiagnosisAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "predicted_class", "confiance", "state", "plot", "created_at")
    list_filter = ("state", "predicted_class")
    search_fields = ("user__username",)

    @admin.display(description="Confiance", ordering="confidence")
    def confiance(self, obj):
        return f"{obj.confidence:.1%}"


@admin.register(Observation)
class ObservationAdmin(admin.ModelAdmin):
    list_display = ("id", "plot", "user", "date", "irrigation_mm", "greenhouse_temp", "greenhouse_humidity")
    list_filter = ("date",)


@admin.register(Alert)
class AlertAdmin(admin.ModelAdmin):
    list_display = ("id", "farm", "disease", "level", "is_read", "created_at")
    list_filter = ("level", "is_read")
