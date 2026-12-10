from django.conf import settings
from django.db import models

U = settings.AUTH_USER_MODEL

class Farm(models.Model):
    owner = models.ForeignKey(U, on_delete=models.CASCADE, related_name="farms")
    name = models.CharField(max_length=120)
    latitude = models.FloatField()
    longitude = models.FloatField()
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self): return self.name
    class Meta: verbose_name, verbose_name_plural = "exploitation", "exploitations"

class Plot(models.Model):
    KINDS = [("serre", "Serre"), ("plein_champ", "Plein champ")]
    farm = models.ForeignKey(Farm, on_delete=models.CASCADE, related_name="plots")
    name = models.CharField(max_length=120)
    kind = models.CharField(max_length=20, choices=KINDS, default="plein_champ")
    variety = models.CharField(max_length=80, blank=True)
    planting_date = models.DateField(null=True, blank=True)
    def __str__(self): return f"{self.farm.name} / {self.name}"
    class Meta: verbose_name, verbose_name_plural = "parcelle", "parcelles"

class Diagnosis(models.Model):
    user = models.ForeignKey(U, on_delete=models.CASCADE, related_name="diagnoses")
    plot = models.ForeignKey(Plot, null=True, blank=True, on_delete=models.SET_NULL, related_name="diagnoses")
    image = models.ImageField(upload_to="diagnoses/%Y/%m/")
    predicted_class = models.CharField(max_length=60)
    confidence = models.FloatField()
    state = models.CharField(max_length=12)            # saine | malade | incertain
    top3 = models.JSONField(default=list)
    model_version = models.CharField(max_length=40, default="m1_mobilenetv2")
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta: ordering = ["-created_at"]; verbose_name, verbose_name_plural = "diagnostic", "diagnostics"

class Observation(models.Model):
    plot = models.ForeignKey(Plot, on_delete=models.CASCADE, related_name="observations")
    user = models.ForeignKey(U, on_delete=models.CASCADE)
    date = models.DateField()
    note = models.TextField()
    # mesures saisies à la main par l'agriculteur (jamais présentées comme météo API)
    greenhouse_temp = models.FloatField(null=True, blank=True)
    greenhouse_humidity = models.FloatField(null=True, blank=True)
    irrigation_mm = models.FloatField(null=True, blank=True)   # arrosage effectué (mm = L/m²)
    class Meta: ordering = ["-date"]; verbose_name, verbose_name_plural = "observation", "observations"

class Alert(models.Model):
    LEVELS = [(1, "modéré"), (2, "élevé")]
    farm = models.ForeignKey(Farm, on_delete=models.CASCADE, related_name="alerts")
    rule_id = models.CharField(max_length=40)
    disease = models.CharField(max_length=60)
    level = models.IntegerField(choices=LEVELS)
    message = models.TextField()
    evidence = models.JSONField(default=dict)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta: ordering = ["-created_at"]; verbose_name, verbose_name_plural = "alerte", "alertes"
