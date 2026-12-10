import json
from datetime import timedelta
from pathlib import Path
from django.conf import settings
from django.db.models import Count
from django.utils import timezone
from PIL import Image
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Farm, Plot, Diagnosis, Observation, Alert
from .serializers import *
from .services import assistant, irrigation, predictor, risk, weather

KB = assistant.KB

class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterS; permission_classes = [permissions.AllowAny]

class FarmVS(viewsets.ModelViewSet):
    serializer_class = FarmS
    def get_queryset(self): return Farm.objects.filter(owner=self.request.user)
    def perform_create(self, s): s.save(owner=self.request.user)

    @action(detail=True, methods=["get"])
    def weather(self, request, pk=None):
        f = self.get_object()
        try: raw = weather.fetch(f.latitude, f.longitude)
        except Exception: return Response({"detail": "Météo indisponible."}, status=503)
        return Response({"source": raw["_source"], "current": raw.get("current"), "daily": weather.daily_stats(raw)})

    @action(detail=True, methods=["get"])
    def risks(self, request, pk=None):
        return Response(compute_risks(self.get_object()))

    @action(detail=True, methods=["get"])
    def irrigation(self, request, pk=None):
        return Response(compute_irrigation(self.get_object(), request.query_params.get("plot")))

def compute_risks(farm):
    try: raw = weather.fetch(farm.latitude, farm.longitude)
    except Exception: return {"available": False, "risks": [], "detail": "Météo indisponible."}
    since = timezone.now() - timedelta(days=14)
    recent = set(Diagnosis.objects.filter(plot__farm=farm, state="malade", created_at__gte=since).values_list("predicted_class", flat=True))
    kinds = list(farm.plots.values_list("kind", flat=True))
    res = risk.evaluate(weather.daily_stats(raw), timezone.now().date().isoformat(), recent, "serre" if "serre" in kinds else "plein_champ")
    for r in res:  # alertes (une seule non lue / règle / 24 h)
        if not Alert.objects.filter(farm=farm, rule_id=r["rule_id"], created_at__gte=timezone.now() - timedelta(hours=24)).exists():
            Alert.objects.create(farm=farm, rule_id=r["rule_id"], disease=r["disease"], level=r["level"], evidence=r,
                message=f"Risque {'élevé' if r['level'] == 2 else 'modéré'} de {r['label'].lower()} d'après la météo extérieure (vers le {r['date']}). Surveillez vos plants.")
    return {"available": True, "source": raw["_source"], "risks": res,
            "not_estimated": risk.NOT_ESTIMATED, "disclaimer": "Estimation indicative basée sur la météo extérieure, pas une mesure de serre."}

def compute_irrigation(farm, plot_id=None):
    plot = farm.plots.filter(pk=plot_id).first() if plot_id else farm.plots.first()
    try: raw = weather.fetch(farm.latitude, farm.longitude)
    except Exception: return {"decision": "inconnu", "title": "Météo indisponible", "reasons": [], "rows": [], "timing": "", "assumptions": []}
    days = weather.daily_stats(raw); today = timezone.now().date()
    done = 0.0
    if plot:
        obs = Observation.objects.filter(plot=plot, irrigation_mm__isnull=False, date__gte=today - timedelta(days=2))
        done = sum(o.irrigation_mm for o in obs)
    fungal = any(r["rule_id"] in ("late_blight", "leaf_mold") for r in risk.evaluate(days, today.isoformat()))
    res = irrigation.advise(days, today.isoformat(), plot.planting_date if plot else None, plot.kind if plot else "plein_champ", done, fungal)
    res["plot"] = plot.id if plot else None
    res["disclaimer"] = "Conseil indicatif basé sur la météo extérieure (modèle), pas sur une mesure d'humidité du sol."
    return res

class PlotVS(viewsets.ModelViewSet):
    serializer_class = PlotS
    def get_queryset(self): return Plot.objects.filter(farm__owner=self.request.user)

class ObservationVS(viewsets.ModelViewSet):
    serializer_class = ObservationS
    def get_queryset(self): return Observation.objects.filter(plot__farm__owner=self.request.user)
    def perform_create(self, s): s.save(user=self.request.user)

class DiagnosisVS(viewsets.ReadOnlyModelViewSet):
    serializer_class = DiagnosisS
    def get_queryset(self): return Diagnosis.objects.filter(user=self.request.user)

    @action(detail=False, methods=["post"], parser_classes=[MultiPartParser])
    def predict(self, request):
        f = request.FILES.get("image")
        if not f: raise ValidationError({"image": "Image requise."})
        if f.size > settings.MAX_UPLOAD_MB * 1024 * 1024: raise ValidationError({"image": "Image trop lourde."})
        try: Image.open(f).verify(); f.seek(0); img = Image.open(f); img.load()
        except Exception: raise ValidationError({"image": "Fichier image invalide."})
        plot = None
        if request.data.get("plot"):
            plot = Plot.objects.filter(pk=request.data["plot"], farm__owner=request.user).first()
            if not plot: raise ValidationError({"plot": "Parcelle invalide."})
        f.seek(0)
        r = predictor.diagnose(img)
        if r["etat"] == "hors_sujet":
            return Response({**r, "message": "L'image ne contient pas assez de feuillage vert. Photographiez une feuille de tomate seule, bien éclairée, qui remplit le cadre."})
        d = Diagnosis.objects.create(user=request.user, plot=plot, image=f, predicted_class=r["classe"],
                                     confidence=r["confiance"], state=r["etat"], top3=r["top3"])
        info = KB.get(r["classe"], {})
        return Response({"id": d.id, **r, "fiche": info, "avertissement":
            "Résultat d'une IA entraînée sur des photos de laboratoire (PlantVillage) : indicatif, à confirmer sur le terrain." +
            (" Confiance insuffisante : reprenez une photo nette, feuille seule, bien éclairée." if r["etat"] == "incertain" else "")},
            status=status.HTTP_201_CREATED)

class AlertVS(viewsets.ReadOnlyModelViewSet):
    serializer_class = AlertS
    def get_queryset(self): return Alert.objects.filter(farm__owner=self.request.user)
    @action(detail=True, methods=["post"])
    def read(self, request, pk=None):
        a = self.get_object(); a.is_read = True; a.save(update_fields=["is_read"]); return Response(AlertS(a).data)

class DashboardView(APIView):
    def get(self, request):
        farm = Farm.objects.filter(owner=request.user, pk=request.query_params.get("farm")).first() or Farm.objects.filter(owner=request.user).first()
        diags = Diagnosis.objects.filter(user=request.user)
        data = {"farm": FarmS(farm).data if farm else None,
                "last_diagnoses": DiagnosisS(diags[:5], many=True, context={"request": request}).data,
                "history": list(diags.values("predicted_class").annotate(n=Count("id")).order_by("-n")),
                "alerts": AlertS(Alert.objects.filter(farm__owner=request.user, is_read=False)[:5], many=True).data}
        recos = []
        if farm:
            rk = compute_risks(farm); data["risks"] = rk
            if rk["available"] and farm:
                try: data["weather_now"] = weather.fetch(farm.latitude, farm.longitude).get("current")
                except Exception: pass
            data["irrigation"] = compute_irrigation(farm)
            for r in rk["risks"][:3]:
                recos.append({"title": f"{r['label']} : surveiller", "text": KB[r["disease"]]["prevention"][0], "level": r["level"]})
        data["recommendations"] = recos
        return Response(data)

class AssistantView(APIView):
    def post(self, request):
        msg = str(request.data.get("message", ""))[:500]
        if not msg.strip(): raise ValidationError({"message": "Message vide."})
        farm = Farm.objects.filter(owner=request.user).first()
        risks = compute_risks(farm)["risks"] if farm else []
        last = Diagnosis.objects.filter(user=request.user).values("predicted_class").first()
        irr = compute_irrigation(farm) if farm else None
        return Response({"answer": assistant.answer(msg, risks, last, irr)})