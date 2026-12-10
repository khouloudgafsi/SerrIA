"""Conseil d'arrosage : bilan hydrique simplifié inspiré de FAO-56 (besoin = Kc x ET0 - pluie efficace).
Pur Python. Seuils (5 et 10 mm, 5 mm de pluie) = valeurs initiales indicatives, à valider avec un agronome.
Ne tient pas compte du type de sol ni du système d'irrigation."""
from datetime import date

# Tomate, FAO-56 : phases 30/40/45/30 j ; Kc 0,6 -> 1,15 -> 0,8
STAGES = [(0, .6), (30, .6), (70, 1.15), (115, 1.15), (145, .8)]

def kc_for(age):
    if age is None: return 1.05, "stade inconnu"
    age = max(age, 0); kc = .8
    for (a0, k0), (a1, k1) in zip(STAGES, STAGES[1:]):
        if a0 <= age <= a1: kc = k0 + (k1 - k0) * (age - a0) / (a1 - a0); break
    name = "installation" if age < 30 else "croissance" if age < 70 else "floraison et fruits" if age < 115 else "maturation"
    return round(kc, 2), name

def advise(days, today, planting_date=None, kind="plein_champ", irrigated_mm=0.0, fungal_risk=False):
    base = {"decision": "inconnu", "reasons": [], "rows": [], "timing": "", "assumptions": [], "amount_mm": 0, "deficit_mm": 0}
    if not days: return {**base, "title": "Données météo indisponibles"}
    idx = next((i for i, d in enumerate(days) if d["date"] >= today), len(days) - 1)
    if days[idx].get("et0") is None:
        return {**base, "title": "Évapotranspiration indisponible", "reasons": ["Le service météo n'a pas fourni l'ET0 : conseil impossible pour l'instant."]}
    age = (date.fromisoformat(today) - planting_date).days if planting_date else None
    kc, stage = kc_for(age); indoor = kind == "serre"
    def peff(d): return 0.0 if indoor or d["rain"] < 2 else 0.8 * d["rain"]
    rows = []
    for d in days[max(0, idx - 2): idx + 3]:
        etc = kc * (d.get("et0") or 0)
        rows.append({"date": d["date"], "etc": round(etc, 1), "rain": d["rain"], "peff": round(peff(d), 1), "past": d["date"] < today, "today": d["date"] == today})
    past3 = days[max(0, idx - 2): idx + 1]
    deficit = max(0.0, sum(kc * (d.get("et0") or 0) - peff(d) for d in past3) - (irrigated_mm or 0))
    nxt = days[idx + 1] if idx + 1 < len(days) else None
    rain_soon = 0.0 if indoor else days[idx]["rain"] + (nxt["rain"] if nxt else 0)
    etc_today = kc * days[idx]["et0"]
    reasons = [f"Consommation estimée aujourd'hui : {etc_today:.1f} mm (stade : {stage}, Kc {kc})."]
    if irrigated_mm: reasons.append(f"Arrosage déjà noté : {irrigated_mm:.0f} mm déduits.")
    if rain_soon >= 5:
        decision, title, amount = "attendre", "Inutile d'arroser : la pluie arrive", 0
        reasons.insert(0, f"{rain_soon:.0f} mm de pluie prévus aujourd'hui et demain.")
    elif deficit >= 10:
        decision, amount = "arroser", int(round(deficit))
        title = f"Arrosez aujourd'hui (≈ {amount} L/m²)"
        reasons.insert(0, f"Les plants ont perdu environ {deficit:.0f} mm d'eau ces 3 derniers jours sans pluie suffisante.")
    elif deficit >= 5:
        decision, title, amount = "surveiller", "Sol à surveiller", 0
        reasons.insert(0, f"Déficit estimé : {deficit:.0f} mm. Test du doigt : sec à 5 cm de profondeur = arrosez.")
    else:
        decision, title, amount = "non", "Pas besoin d'arroser aujourd'hui", 0
        reasons.insert(0, f"Déficit en eau faible ({deficit:.0f} mm).")
    t = ["Arrosez au pied des plants, sans mouiller le feuillage."]
    if decision == "arroser":
        t.insert(0, "Le matin tôt est le meilleur moment." if (fungal_risk or days[idx]["tmax"] >= 32) else "Tôt le matin ou en fin de journée.")
    if fungal_risk: t.append("Risque de maladies fongiques : évitez d'arroser le soir.")
    if days[idx]["wind_max"] >= 30: t.append("Vent fort : évitez l'aspersion.")
    ass = ["Méthode FAO-56 : besoin = Kc × ET0 − pluie efficace. Seuils indicatifs ; sol et matériel d'irrigation non pris en compte."]
    if age is None: ass.append("Date de plantation inconnue : coefficient moyen 1,05 utilisé.")
    if indoor: ass.append("Sous serre, la pluie extérieure est ignorée ; la demande réelle peut différer de la météo extérieure.")
    return {"decision": decision, "title": title, "amount_mm": amount, "deficit_mm": round(deficit, 1), "kc": kc, "stage": stage,
            "reasons": reasons, "timing": " ".join(t), "rows": rows, "assumptions": ass}
