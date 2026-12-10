"""Grad-CAM sans gradients, à partir du TFLite à 3 sorties (probabilités, carte 7x7x1280, GAP).
Tête du modèle : GAP -> Dropout -> Dense(softmax). On utilise le score AVANT softmax (logit) de la classe c, centré :
  score = z_c - moyenne(z)   =>   poids_k = W[k,c] - moyenne_j W[k,j]   ;   cam = ReLU( somme_k poids_k * A_k )
Pourquoi pas la probabilité : quand le modèle est très sûr (p proche de 1), son gradient s'annule et la carte disparaît.
Le calcul sur le logit ne dépend ni des probabilités ni du biais : il ne s'annule jamais.
Montre OÙ le modèle a regardé : ce n'est pas une preuve de maladie."""
import base64, io
import cv2
import numpy as np
from PIL import Image, ImageOps

def cam_from(fmap, probs, W):
    c = int(np.argmax(probs))
    w = W[:, c] - W.mean(axis=1)
    cam = fmap @ w
    pos = np.maximum(cam, 0)
    if float(pos.max()) > 1e-8:
        return (pos / pos.max()).astype("float32")
    cam = cam - cam.min()                       # repli : aucune zone positive, on montre le relief du score
    m = float(cam.max())
    return None if m <= 1e-8 else (cam / m).astype("float32")

def overlay_b64(img, cam, alpha=0.5, max_side=640):
    im = ImageOps.exif_transpose(img).convert("RGB")
    k = min(1.0, max_side / max(im.size))
    if k < 1: im = im.resize((round(im.width * k), round(im.height * k)))
    arr = np.asarray(im)
    c = np.clip(cv2.resize(cam, (arr.shape[1], arr.shape[0]), interpolation=cv2.INTER_CUBIC), 0, 1)
    heat = cv2.applyColorMap(np.uint8(255 * c), cv2.COLORMAP_JET)[:, :, ::-1]
    out = (arr * (1 - alpha) + heat * alpha).astype("uint8")
    buf = io.BytesIO(); Image.fromarray(out).save(buf, "JPEG", quality=82)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()