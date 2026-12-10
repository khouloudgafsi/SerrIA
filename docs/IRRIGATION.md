# Conseil d'arrosage (v0)
Méthode : bilan hydrique simplifié inspiré de FAO-56. Besoin journalier = Kc x ET0 ; ET0 (évapotranspiration de référence) vient d'Open-Meteo (`et0_fao_evapotranspiration`).
- Kc tomate (FAO-56) selon l'âge depuis la plantation : 0,6 (0-30 j), montée vers 1,15 (30-70 j), 1,15 (70-115 j), descente vers 0,8 (115-145 j). Sans date de plantation : 1,05.
- Pluie efficace : 0 si < 2 mm, sinon 80 % ; ignorée sous serre.
- Déficit = somme sur 3 jours (Kc x ET0 - pluie efficace) - arrosages notés par l'agriculteur.
- Décision : pluie prévue aujourd'hui + demain >= 5 mm -> attendre ; déficit >= 10 mm -> arroser (quantité ≈ déficit, 1 mm = 1 L/m²) ; >= 5 mm -> surveiller (test du doigt) ; sinon pas besoin.
- Conseils de moment : matin si chaleur (>= 32 °C) ou risque fongique ; pas d'aspersion si vent >= 30 km/h.
Limites : seuils (5 mm, 10 mm, 5 mm de pluie) = valeurs initiales à valider ; pas de type de sol, pas de système d'irrigation, pas de mesure d'humidité du sol ; météo extérieure (en serre la demande réelle diffère).
Endpoint : GET /api/farms/{id}/irrigation/?plot={id}. Arrosage effectué : POST /api/observations/ avec `irrigation_mm`.
