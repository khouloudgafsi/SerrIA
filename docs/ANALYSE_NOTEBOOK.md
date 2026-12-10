# Analyse du notebook `SerrIA_M1_Tomate_Colab`

## Ce que fait le notebook (fait établi)
- Données : PlantVillage (Kaggle `arjuntejaswi/plant-village`), classes Tomato : 16 011 images -> 15 994 après nettoyage (3 trop sombres/claires, 14 doublons). Toutes 256x256 RGB.
- 10 classes (ordre de `class_names.json`, tri alphabétique sensible à la casse) : Bacterial_spot, Early_blight, Late_blight, Leaf_Mold, Septoria_leaf_spot, Spider_mites_Two_spotted_spider_mite, Target_Spot, YellowLeaf_Curl_Virus, healthy, mosaic_virus.
- Déséquilibre : 3208 (TYLCV) contre 373 (mosaic_virus), ratio 8,6 -> poids de classes `balanced`.
- Split stratifié 70/15/15 (11 195 / 2 399 / 2 400), seed 42.
- Prétraitement : resize 224x224 (`tf.image.resize`, bilinéaire), `mobilenet_v2.preprocess_input` (valeurs dans [-1, 1]). Augmentation (train seul) : flips, rotation 0,15, zoom 0,15, contraste, luminosité, bruit gaussien.
- Modèle : MobileNetV2 ImageNet -> GAP -> Dropout 0,3 -> Dense(10, softmax) ; 2 270 794 paramètres.
- Entraînement : phase 1 (base gelée, lr 1e-3), phase 2 (30 dernières couches, lr 1e-5), phase 3 (80 dernières couches, lr 1e-4, 20 époques, BatchNorm gelées).
- Résultats test (2 400 images, modèle final après phase 3, nouvelle exécution) : accuracy 0,9708 ; F1 macro 0,9660 ; ECE 0,0140 ; environ 70 erreurs. Seuil 0,70 : couverture 97,8 %, précision 98,0 %.
- Classes les plus faibles : Early_blight (rappel 0,913, F1 0,932 ; ~5 % pris pour du mildiou, ~3 % pour des taches cibles) ; mosaic_virus (précision 0,889, rappel 1,000, seulement 56 images de test) ; Leaf_Mold (rappel 0,951).
- Modèle livré : TFLite float32 (8,9 Mo), prétraitement cv2 INTER_LINEAR : accuracy 0,9700, F1 macro 0,9656, accord avec Keras 0,995, 12,8 ms/image sur CPU Colab.
- Grad-CAM, fonction `diagnose` (état saine / malade / incertain), export TFLite (quantification dynamique).

## Problèmes relevés dans la première version (corrigés dans `SerrIA_M1_Tomate_Colab_corrige.ipynb`)
1. Accord TFLite/Keras de 0,88 : diagnostic refait. TFLite float32 + redimensionnement TF = 1,000 (export correct) ; quantifié = 0,980 (non retenu) ; PIL = 0,982 ; cv2 = 0,992 (retenu pour le backend). Le modèle est faiblement sensible au redimensionnement (échantillon de 600 images).
2. `metrics` non défini : corrigé (`metrics.json` produit).
3. Archive : contient désormais `m1_final.keras` et `m1_tomato.tflite` (et non le checkpoint de la phase 2).
4. Courbes : incluent les 3 phases.

## Limites restantes
5. **Validité externe** : PlantVillage = feuilles isolées, fond uniforme, laboratoire ; plusieurs photos par feuille (fuite possible entre train et test). 97 % ne garantit rien sur des photos de champ. Aucune classe « pas une feuille de tomate » : le modèle prédit toujours une des 10 classes ; le seuil de confiance atténue sans résoudre.
6. Aucune évaluation sur images réelles : à faire (100 à 200 photos de terrain étiquetées par un expert).
7. Les résultats varient d'un entraînement à l'autre (94,8 % puis 97,1 % sur deux exécutions) : à mentionner dans le rapport ; fixer et archiver le modèle retenu.

## Ce que le modèle permet / ne permet pas
Permet : suggérer une classe parmi 10 avec une confiance calibrée (ECE faible) ; signaler l'incertitude. Ne permet pas : sévérité, stade, fruits/tiges, autres cultures, détection d'image hors sujet, diagnostic certain.
