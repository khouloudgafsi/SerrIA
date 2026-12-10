"""Service de prédiction M1 (MobileNetV2, 10 classes).
Prétraitement identique au notebook : 224x224 RGB (cv2 INTER_LINEAR) puis x/127.5 - 1.
class_names.json est la source de vérité de l'ordre des classes.
Le TFLite à 3 sorties (probs, fmap, gap) + head_w.npy permettent aussi le Grad-CAM ; sans eux, pas de carte."""
import json, logging, threading
from pathlib import Path
import cv2
import numpy as np
from django.conf import settings
from PIL import Image, ImageOps
from .gate import leaf_ratio
from . import gradcam

_lock = threading.Lock()
_inst = None

class Predictor:
    def __init__(self, model_path, names_path, head_w_path=None):
        self.names = json.loads(Path(names_path).read_text(encoding="utf-8"))
        self.kind = "tflite" if str(model_path).endswith(".tflite") else "keras"
        self.W = np.load(head_w_path).astype("float32") if head_w_path and Path(head_w_path).exists() else None
        self.roles = {}
        if self.kind == "tflite":
            try:
                from ai_edge_litert.interpreter import Interpreter
            except ImportError:
                from tflite_runtime.interpreter import Interpreter
            self.it = Interpreter(model_path=str(model_path)); self.it.allocate_tensors()
            self.inp = self.it.get_input_details()[0]
            for o in self.it.get_output_details():
                s = o["shape"]
                self.roles["fmap" if len(s) == 4 else "probs" if s[-1] == len(self.names) else "gap"] = o["index"]
        else:
            from tensorflow import keras
            self.m = keras.models.load_model(model_path)

    @staticmethod
    def preprocess(img):
        arr = np.asarray(ImageOps.exif_transpose(img).convert("RGB"))
        arr = cv2.resize(arr, (224, 224), interpolation=cv2.INTER_LINEAR).astype("float32")
        return (arr / 127.5 - 1.0)[None]

    def run(self, img):
        """Retourne (probabilités, carte de caractéristiques ou None)."""
        x = self.preprocess(img)
        if self.kind == "tflite":
            self.it.set_tensor(self.inp["index"], x.astype(self.inp["dtype"])); self.it.invoke()
            fm = self.it.get_tensor(self.roles["fmap"])[0] if "fmap" in self.roles else None
            return self.it.get_tensor(self.roles["probs"])[0], fm
        return self.m.predict(x, verbose=0)[0], None

def get_predictor():
    global _inst
    with _lock:
        if _inst is None:
            _inst = Predictor(settings.MODEL_PATH, settings.CLASS_NAMES_PATH, settings.HEAD_W_PATH)
    return _inst

def diagnose(img):
    ratio = leaf_ratio(img)
    if ratio < settings.LEAF_MIN:   # pas assez de feuillage : on ne laisse pas le modèle inventer une maladie
        return {"classe": None, "confiance": 0.0, "etat": "hors_sujet", "top3": [], "ratio_vegetal": round(ratio, 3), "gradcam": None}
    p = get_predictor(); pr, fm = p.run(img)
    order = np.argsort(pr)[::-1]
    top3 = [{"classe": p.names[i], "confiance": round(float(pr[i]), 4)} for i in order[:3]]
    c1, c2 = top3[0]["confiance"], top3[1]["confiance"]
    label = top3[0]["classe"]
    if c1 < settings.CONF_THR or (c1 - c2) < settings.MARGIN_THR:
        state = "incertain"
    else:
        state = "saine" if label == "healthy" else "malade"
    cam_img, cam_info = None, ""
    if fm is None: cam_info = "le TFLite n'a qu'une seule sortie : utilisez celui à 3 sorties (m1_tomato.tflite du notebook express)"
    elif p.W is None: cam_info = "head_w.npy est introuvable dans backend/ml_models"
    elif p.W.shape[0] != fm.shape[-1]: cam_info = "head_w.npy ne correspond pas au modèle"
    else:
        try:
            cam = gradcam.cam_from(fm, pr, p.W)
            if cam is None: cam_info = "carte plate pour cette image"
            else: cam_img = gradcam.overlay_b64(img, cam)
        except Exception as e:   # la carte est un bonus : jamais bloquer le diagnostic
            cam_info = f"erreur {type(e).__name__} : {e}"
            logging.getLogger(__name__).exception("Grad-CAM")
    return {"classe": label, "confiance": c1, "etat": state, "top3": top3, "gradcam": cam_img, "gradcam_info": cam_info}