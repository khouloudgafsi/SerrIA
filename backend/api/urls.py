from django.urls import include, path
from rest_framework.routers import DefaultRouter
from . import views as v
r = DefaultRouter()
r.register("farms", v.FarmVS, "farm"); r.register("plots", v.PlotVS, "plot")
r.register("observations", v.ObservationVS, "obs"); r.register("diagnoses", v.DiagnosisVS, "diag")
r.register("alerts", v.AlertVS, "alert")
urlpatterns = [path("", include(r.urls)), path("dashboard/", v.DashboardView.as_view()), path("assistant/", v.AssistantView.as_view())]
