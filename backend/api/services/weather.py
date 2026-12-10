"""Météo via Open-Meteo (sans clé). Données de MODÈLE météo extérieures, PAS des mesures de serre."""
import requests
from django.core.cache import cache

URL = "https://api.open-meteo.com/v1/forecast"
BASE = "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,shortwave_radiation"
EXT = BASE + ",et0_fao_evapotranspiration,precipitation_probability"

def _get(lat, lon, hourly):
    r = requests.get(URL, params={"latitude": lat, "longitude": lon, "hourly": hourly,
        "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m",
        "past_days": 3, "forecast_days": 3, "timezone": "auto"}, timeout=10)
    r.raise_for_status()
    return r.json()

def fetch(lat, lon):
    key = f"wx2:{round(lat, 2)}:{round(lon, 2)}"
    data = cache.get(key)
    if data == "FAIL": raise RuntimeError("Météo indisponible (échec récent)")
    if data: return data
    try:
        try: data = _get(lat, lon, EXT)
        except requests.HTTPError: data = _get(lat, lon, BASE)   # repli seulement si l'API refuse une variable
    except Exception:
        cache.set(key, "FAIL", 60)                               # évite de réattendre à chaque appel pendant 1 minute
        raise
    data["_source"] = "Open-Meteo (données météo extérieures, pas des mesures de serre)"
    cache.set(key, data, 30 * 60)
    return data

def daily_stats(raw):
    h = raw["hourly"]; et = h.get("et0_fao_evapotranspiration"); pp = h.get("precipitation_probability"); days = {}
    for i, t in enumerate(h["time"]):
        d = days.setdefault(t[:10], {"t": [], "rh": [], "rain": 0.0, "wind": [], "sw": [], "et0": [], "pop": []})
        if h["temperature_2m"][i] is None: continue
        d["t"].append(h["temperature_2m"][i]); d["rh"].append(h["relative_humidity_2m"][i])
        d["rain"] += h["precipitation"][i] or 0; d["wind"].append(h["wind_speed_10m"][i] or 0)
        d["sw"].append(h["shortwave_radiation"][i] or 0)
        if et and et[i] is not None: d["et0"].append(et[i])
        if pp and pp[i] is not None: d["pop"].append(pp[i])
    out = []
    for date, d in sorted(days.items()):
        if len(d["t"]) < 20: continue
        out.append({"date": date, "tmin": min(d["t"]), "tmax": max(d["t"]), "tmean": sum(d["t"]) / len(d["t"]),
                    "rh_mean": sum(d["rh"]) / len(d["rh"]), "h_rh90": sum(1 for x in d["rh"] if x >= 90),
                    "rain": round(d["rain"], 1), "wind_max": max(d["wind"]), "sw_mean": sum(d["sw"]) / len(d["sw"]),
                    "et0": round(sum(d["et0"]), 2) if len(d["et0"]) >= 20 else None,
                    "pop": max(d["pop"]) if d["pop"] else None})
    return out
