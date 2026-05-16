import os
import joblib
import numpy as np
from sentence_transformers import SentenceTransformer
from sklearn.preprocessing import normalize
from .data_preprocessing import clean_text

MODEL_DIR     = os.path.dirname(os.path.abspath(__file__))
_DEFAULT_NAME = "all-MiniLM-L6-v2"

_model    = None
_embedder = None
_tfidf    = None


def load_models():
    global _model, _embedder, _tfidf
    if _model is not None and _embedder is not None and _tfidf is not None:
        return True

    model_path    = os.path.join(MODEL_DIR, "rf_model.pkl")
    tfidf_path    = os.path.join(MODEL_DIR, "tfidf_vectorizer.pkl")
    embedder_file = os.path.join(MODEL_DIR, "embedder_name.txt")

    if not (os.path.exists(model_path) and os.path.exists(tfidf_path)):
        return False

    _model = joblib.load(model_path)
    _tfidf = joblib.load(tfidf_path)
    name   = open(embedder_file).read().strip() if os.path.exists(embedder_file) else _DEFAULT_NAME
    _embedder = SentenceTransformer(name)
    return True


def predict_career_path(resume_text: str) -> str:
    if not load_models():
        return "Model not trained yet."

    cleaned   = clean_text(resume_text)
    truncated = " ".join(cleaned.split()[:400])

    X_emb   = _embedder.encode([truncated], normalize_embeddings=True)
    X_tfidf = normalize(_tfidf.transform([cleaned]).toarray())
    X       = np.hstack([X_emb, X_tfidf])

    probabilities = _model.predict_proba(X)[0]
    max_prob = max(probabilities)

    if max_prob < 0.20:
        return "Unknown"

    return str(_model.classes_[probabilities.argmax()])
