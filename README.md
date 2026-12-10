# SerrIA – plateforme d'aide à la décision pour producteurs de tomates (PWA)
Backend Django/DRF + modèle M1 (MobileNetV2) · Frontend React PWA · Météo Open-Meteo.

## Démarrage
1. Copier `m1_tomato.tflite` (ou `m1_final.keras`) et `class_names.json` dans `backend/ml_models/` (modèle retenu : TFLite float32, voir docs/ANALYSE_NOTEBOOK.md).
2. Backend : `cd backend && pip install -r requirements.txt && python manage.py migrate && python manage.py createsuperuser && python manage.py runserver`
. Tests : `python manage.py test`.
3. Frontend : `cd frontend && npm install && npm run dev` (variable `VITE_API_URL`, défaut http://localhost:8000/api).
   Ajouter `public/icon-192.png` et `public/icon-512.png` pour l'installation PWA.

## Statut honnête
Écrit mais NON exécuté de bout en bout (pas de réseau ni de modèle disponibles ici). Vérifié : compilation Python, règles de risque (tests unitaires logiques), cohérence knowledge.json / 10 classes.
Nouveau (v0.2) : champ vivant animé, météo + conseil d'arrosage, radar des risques et alertes, assistant vocal. Après mise à jour : `python manage.py makemigrations api && python manage.py migrate` (nouveau champ `irrigation_mm`).
Front : syntaxe TSX vérifiée avec esbuild, mais `npm install` + `npm run dev` non exécutés ici.
À faire : migrations (`makemigrations api`), build front, essai réel avec votre modèle, icônes PWA.
