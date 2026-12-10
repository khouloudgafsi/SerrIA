"""Filtre « est-ce une feuille ? » : part de pixels de feuillage (teinte jaune-vert à vert).
Le modèle M1 n'a que 10 classes de tomate et prédit TOUJOURS l'une d'elles, même pour un dessin (100 % de confiance).
Ce filtre écarte les images qui ne contiennent presque pas de végétation. Limites : une autre plante verte passe,
et une feuille presque entièrement brune/grise peut être refusée (seuil LEAF_MIN à valider, voir notebook)."""
import numpy as np
from PIL import Image, ImageOps

def leaf_ratio(img, size=128):
    im = ImageOps.exif_transpose(img).convert("RGB").resize((size, size))
    hsv = np.asarray(im.convert("HSV"), dtype="float32")
    h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    return float(((h >= 30) & (h <= 140) & (s >= 0.20) & (v >= 0.15)).mean())