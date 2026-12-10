"""Assistant à base de connaissances (sans LLM payant) : répond depuis knowledge.json et le contexte de l'app.
Point d'extension : remplacer `answer` par un appel LLM en lui passant KB + contexte (RAG)."""
import json, re, unicodedata
from pathlib import Path

KB = json.loads((Path(__file__).resolve().parent.parent / "knowledge.json").read_text(encoding="utf-8"))
ALIASES = {"mildiou": "Late_blight", "alternariose": "Early_blight", "cladosporiose": "Leaf_Mold",
           "septoriose": "Septoria_leaf_spot", "acarien": "Spider_mites_Two_spotted_spider_mite",
           "tetranyque": "Spider_mites_Two_spotted_spider_mite", "cible": "Target_Spot", "bacterienne": "Bacterial_spot",
           "tylcv": "YellowLeaf_Curl_Virus", "cuillere": "YellowLeaf_Curl_Virus", "mosaique": "mosaic_virus"}
DISCLAIMER = "Information générale : elle ne remplace pas l'avis d'un conseiller agricole."
#normalisation du texte
def _norm(s): return re.sub(r"[^a-z ]", " ", unicodedata.normalize("NFKD", s.lower()).encode("ascii", "ignore").decode())

def answer(message, risks=None, last_diag=None, irrigation=None):
    m = _norm(message); cls = next((c for k, c in ALIASES.items() if k in m), None)
    if not cls and last_diag and any(k in m for k in ("resultat", "diagnostic", "ma feuille", "derniere")): cls = last_diag["predicted_class"]
    if cls:
        k = KB[cls]
        if any(w in m for w in ("symptome", "reconnaitre", "signe")):
            body = "Symptômes : " + " ".join(k["symptomes"]) if k["symptomes"] else k["resume"]
        elif any(w in m for w in ("prevenir", "prevention", "eviter", "traiter", "traitement", "que faire")):
            body = "Mesures préventives : " + " ".join(k["prevention"]) + " " + k["conseil"]
        else:
            body = f"{k['resume']} Type : {k['type']}. " + (("Symptômes : " + " ".join(k["symptomes"])) if k["symptomes"] else "")
        return f"{k['nom']} — {body}\n\n{DISCLAIMER}"
    if any(w in m for w in ("arros", "irrig")):
        if not irrigation or irrigation.get("decision") == "inconnu": return "Je ne peux pas estimer l'arrosage pour l'instant (météo indisponible ou exploitation non créée)."
        return f"{irrigation['title']}.\n" + " ".join(irrigation["reasons"][:2]) + f"\n{irrigation['timing']}\n\nConseil indicatif (météo extérieure, pas une mesure du sol). {DISCLAIMER}"
    if any(w in m for w in ("risque", "meteo", "alerte", "humidite", "pluie")):
        if not risks: return "Aucun risque notable détecté d'après la météo extérieure actuelle (estimation indicative)."
        lines = [f"- {r['label']} : niveau {'élevé' if r['level'] == 2 else 'modéré'} (vers le {r['date']})" for r in risks[:4]]
        return "Risques estimés d'après la météo extérieure (pas une mesure de serre) :\n" + "\n".join(lines) + f"\n\n{DISCLAIMER}"
    return "Je peux expliquer une maladie (ex. « symptômes du mildiou »), commenter vos risques météo ou votre dernier diagnostic. Reformulez avec un nom de maladie ou « risques »."
