"""Moteur de risques phytosanitaires par règles (pur Python, testable sans Django).
IMPORTANT : seuils = paramètres initiaux à valider avec un agronome / la littérature (voir docs/RISQUES.md).
La règle Late_blight suit les critères de Hutton (2 jours consécutifs Tmin>=10 °C et >=6 h HR>=90 %).
Données = météo extérieure (modèle). Pas de mesure d'humidité foliaire : HR>=90 % sert d'approximation."""

def _n(win, cond): return sum(1 for d in win if cond(d))

def late_blight(w):  # Hutton
    if _n(w, lambda d: d["tmin"] >= 10 and d["h_rh90"] >= 6) == len(w): return 2
    return 1 if _n(w, lambda d: d["tmin"] >= 8 and d["h_rh90"] >= 4) == len(w) else 0
def leaf_mold(w):
    n = _n(w, lambda d: d["rh_mean"] >= 85 and 18 <= d["tmean"] <= 26)
    return 2 if n == len(w) else (1 if n else 0)
def early_blight(w):
    n = _n(w, lambda d: 20 <= d["tmean"] <= 30 and (d["h_rh90"] >= 6 or d["rain"] >= 1))
    return 2 if n == len(w) else (1 if n else 0)
def target_spot(w):
    n = _n(w, lambda d: 20 <= d["tmean"] <= 30 and d["h_rh90"] >= 8)
    return 2 if n == len(w) else (1 if n else 0)
def septoria(w):
    n = _n(w, lambda d: 15 <= d["tmean"] <= 27 and d["rain"] >= 2)
    return 2 if n == len(w) else (1 if n else 0)
def bacterial_spot(w):
    if _n(w, lambda d: 20 <= d["tmean"] <= 32 and d["rain"] >= 2 and d["wind_max"] >= 20) >= 1: return 2
    return 1 if _n(w, lambda d: 20 <= d["tmean"] <= 32 and d["rain"] >= 2) >= 1 else 0
def spider_mites(w):
    n = _n(w, lambda d: d["tmax"] >= 30 and d["rh_mean"] < 50)
    return 2 if n == len(w) else (1 if n >= len(w) - 1 and n else 0)

RULES = [
 ("late_blight", "Late_blight", "Mildiou", 2, late_blight, "Critères de Hutton (adaptés)", "moyenne"),
 ("leaf_mold", "Leaf_Mold", "Cladosporiose", 2, leaf_mold, "Seuils indicatifs", "faible"),
 ("early_blight", "Early_blight", "Alternariose", 2, early_blight, "Seuils indicatifs", "faible"),
 ("target_spot", "Target_Spot", "Taches cibles", 2, target_spot, "Seuils indicatifs", "faible"),
 ("septoria", "Septoria_leaf_spot", "Septoriose", 2, septoria, "Seuils indicatifs", "faible"),
 ("bacterial_spot", "Bacterial_spot", "Tache bactérienne", 2, bacterial_spot, "Seuils indicatifs", "faible"),
 ("spider_mites", "Spider_mites_Two_spotted_spider_mite", "Acariens", 3, spider_mites, "Seuils indicatifs", "faible"),
]
# TYLCV et mosaïque : pas de règle météo fiable (vecteur / transmission mécanique) -> non estimés.
NOT_ESTIMATED = ["YellowLeaf_Curl_Virus", "mosaic_virus"]

def evaluate(days, today, recent_diseases=(), plot_kind="plein_champ"):
    """days : sortie de weather.daily_stats ; today : 'YYYY-MM-DD'. Évalue aujourd'hui et les 2 jours à venir.
    recent_diseases : classes diagnostiquées (état 'malade') dans les 14 derniers jours -> +1 niveau."""
    idx = next((i for i, d in enumerate(days) if d["date"] >= today), len(days) - 1)
    res = []
    for rid, cls, label, win, fn, ref, rel in RULES:
        best = (0, None)
        for end in range(idx, min(idx + 3, len(days))):
            w = days[max(0, end - win + 1): end + 1]
            if len(w) < win: continue
            lvl = fn(w)
            if lvl > best[0]: best = (lvl, days[end]["date"])
        lvl, when = best
        boosted = cls in recent_diseases and lvl > 0
        if boosted: lvl = min(2, lvl + 1)
        if lvl:
            res.append({"rule_id": rid, "disease": cls, "label": label, "level": lvl, "date": when,
                        "reference": ref, "reliability": rel, "boosted_by_diagnosis": boosted,
                        "greenhouse_note": plot_kind == "serre"})
    return sorted(res, key=lambda r: -r["level"])
