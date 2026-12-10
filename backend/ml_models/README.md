Placez ici : `m1_tomato.tflite` (ou `.keras`) et `class_names.json` produits par le notebook.
Ordre des classes (class_names.json) : Bacterial_spot, Early_blight, Late_blight, Leaf_Mold, Septoria_leaf_spot,
Spider_mites_Two_spotted_spider_mite, Target_Spot, YellowLeaf_Curl_Virus, healthy, mosaic_virus.
Accord TFLite f32 / Keras = 0,995 (voir docs/ANALYSE_NOTEBOOK.md).

Modèle retenu : m1_tomato_f32.tflite renommé m1_tomato.tflite (float32, 8,9 Mo). Prétraitement : cv2 INTER_LINEAR, 224x224, x/127.5-1.
La version quantifiée (2,5 Mo) n'est pas retenue (accord 0,980 avec Keras).
