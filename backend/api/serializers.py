from django.contrib.auth.models import User
from rest_framework import serializers
from .models import Farm, Plot, Diagnosis, Observation, Alert

class FarmS(serializers.ModelSerializer):
    class Meta: model = Farm; fields = ["id", "name", "latitude", "longitude", "created_at"]
class PlotS(serializers.ModelSerializer):
    class Meta: model = Plot; fields = ["id", "farm", "name", "kind", "variety", "planting_date"]
    def validate_farm(self, f):
        if f.owner != self.context["request"].user: raise serializers.ValidationError("Exploitation invalide.")
        return f
class DiagnosisS(serializers.ModelSerializer):
    class Meta: model = Diagnosis; fields = ["id", "plot", "image", "predicted_class", "confidence", "state", "top3", "created_at"]; read_only_fields = fields
class ObservationS(serializers.ModelSerializer):
    class Meta: model = Observation; fields = ["id", "plot", "date", "note", "greenhouse_temp", "greenhouse_humidity", "irrigation_mm"]
    def validate_plot(self, p):
        if p.farm.owner != self.context["request"].user: raise serializers.ValidationError("Parcelle invalide.")
        return p
class AlertS(serializers.ModelSerializer):
    class Meta: model = Alert; fields = ["id", "farm", "disease", "level", "message", "is_read", "created_at"]
class RegisterS(serializers.ModelSerializer):
    class Meta: model = User; fields = ["username", "password", "email"]; extra_kwargs = {"password": {"write_only": True}}
    def validate_password(self, v):
        from django.contrib.auth.password_validation import validate_password
        validate_password(v); return v
    def create(self, d): return User.objects.create_user(**d)
