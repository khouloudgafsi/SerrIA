# SerrIA – vision, architecture, données, API, planning

## Vision (plateforme d'aide à la décision, pas seulement détection)
Boucle : **Observer** (photo, notes) -> **Comprendre** (diagnostic + fiche) -> **Anticiper** (risques météo) -> **Agir** (recommandations de prévention) -> **Suivre** (historique, alertes).
Essentielles : diagnostic avec incertitude, fiches maladie, météo + risques, exploitations/parcelles, historique, tableau de bord.
Innovantes mais réalistes : croisement diagnostic récent x risque météo (niveau +1) ; alertes préventives ; assistant ancré dans la base de connaissances ; transparence (sources, fiabilité, limites affichées).
À ne PAS promettre : traitements/doses, diagnostic certain, mesures de serre issues d'une API.

## Simplification de l'architecture proposée
Garder : React PWA + Django/DRF + SQLite (PostgreSQL possible en production) + Open-Meteo (gratuit, sans clé ; vérifier les conditions d'usage non commercial).
Simplifier : TFLite via `ai-edge-litert` plutôt que TensorFlow complet ; assistant à base de connaissances (pas de LLM payant) avec point d'extension RAG ; pas de service de cartographie (GPS navigateur) ; notifications push en phase 2 (alertes in-app d'abord) ; Celery/Redis non nécessaires (calcul des risques à la demande, cache 30 min).
Hébergement : front sur Netlify/Vercel/GitHub Pages ; backend sur une offre gratuite (le modèle ~9 Mo reste léger ; attention aux mises en veille).

## Modèle de données
User 1-N Farm(lat, lon) 1-N Plot(kind serre/plein_champ, variété, date de plantation) ; Plot 1-N Diagnosis(image, classe, confiance, état, top3), Observation(note, mesures de serre saisies à la main) ; Farm 1-N Alert(règle, niveau, message, preuves).

## API (préfixe /api)
POST auth/register, auth/token, auth/token/refresh · CRUD farms, plots, observations · POST diagnoses/predict (multipart) + GET diagnoses · GET farms/{id}/weather, farms/{id}/risks, farms/{id}/irrigation (docs/IRRIGATION.md) · GET alerts, POST alerts/{id}/read · GET dashboard · POST assistant.

## Méthode de risque (docs/RISQUES.md)
Règles sur statistiques journalières dérivées de l'horaire Open-Meteo. Mildiou = critères de Hutton (adaptés, validés surtout pour la pomme de terre). Autres seuils = valeurs initiales « indicatives » à valider (littérature / agronome / service de protection des végétaux). TYLCV et mosaïque : pas de règle météo (vecteur / transmission mécanique) -> affichés comme non estimés. Pas de mesure d'humidité foliaire : HR >= 90 % est une approximation. Sous serre, la météo extérieure ne reflète pas le microclimat : mention affichée.

## Parcours utilisateur
Connexion -> créer exploitation (GPS) -> Accueil (météo, risques, priorités, derniers diagnostics) -> Photo -> résultat (état, confiance, symptômes, prévention, limites) -> Assistant.

## Planning (indicatif, 8 semaines)
S1 corriger le notebook + réexport + jeu de test terrain · S2 backend auth/fermes/prédiction · S3 météo + risques + tests · S4 base de connaissances validée par un agronome · S5 front diagnostic + dashboard · S6 PWA (installation, cache) + alertes · S7 tests utilisateurs (agriculteurs), arabe · S8 déploiement, rapport, démo.

## Limites
Domaine PlantVillage, seuils non validés, météo extérieure, pas de mode hors ligne pour le diagnostic (inférence côté serveur ; seule l'interface est en cache), pas de tests de bout en bout réalisés dans ce livrable.
