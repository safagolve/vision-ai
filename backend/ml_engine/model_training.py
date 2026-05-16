import os
import json
import joblib
import numpy as np
from datetime import datetime
from sentence_transformers import SentenceTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.preprocessing import normalize
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, classification_report
from .data_preprocessing import load_and_preprocess_data

MODEL_DIR     = os.path.dirname(os.path.abspath(__file__))
METRICS_PATH  = os.path.join(MODEL_DIR, "metrics.json")
EMBEDDER_NAME = "all-MiniLM-L6-v2"


def _encode(texts, embedder):
    truncated = [" ".join(t.split()[:400]) for t in texts]
    return embedder.encode(truncated, batch_size=64, show_progress_bar=True,
                           normalize_embeddings=True)


def _build_features(X_raw, embedder, tfidf=None, fit_tfidf=False):
    """Return dense hybrid matrix: L2-normalised embeddings ‖ L2-normalised TF-IDF."""
    X_emb   = _encode(X_raw, embedder)
    if fit_tfidf:
        X_tfidf = tfidf.fit_transform(X_raw).toarray()
    else:
        X_tfidf = tfidf.transform(X_raw).toarray()
    X_tfidf = normalize(X_tfidf)
    return np.hstack([X_emb, X_tfidf])


def _save_metrics(clf, X_test, y_test, y, train_size: int):
    y_pred = clf.predict(X_test)

    accuracy  = round(accuracy_score(y_test, y_pred) * 100, 2)
    precision = round(precision_score(y_test, y_pred, average='weighted', zero_division=0) * 100, 2)
    recall    = round(recall_score(y_test, y_pred, average='weighted', zero_division=0) * 100, 2)
    f1        = round(f1_score(y_test, y_pred, average='weighted', zero_division=0) * 100, 2)

    report = classification_report(y_test, y_pred, output_dict=True, zero_division=0)
    classes = sorted(
        [
            {
                "label":     k,
                "precision": round(v["precision"] * 100, 1),
                "recall":    round(v["recall"]    * 100, 1),
                "f1":        round(v["f1-score"]  * 100, 1),
                "support":   int(v["support"]),
            }
            for k, v in report.items()
            if isinstance(v, dict) and k not in ("accuracy", "macro avg", "weighted avg")
        ],
        key=lambda x: x["f1"],
        reverse=True,
    )

    metrics = {
        "accuracy":    accuracy,
        "precision":   precision,
        "recall":      recall,
        "f1":          f1,
        "num_classes": len(clf.classes_),
        "train_size":  train_size,
        "test_size":   len(y_test),
        "total_size":  len(y),
        "top_classes": classes[:10],
        "trained_at":  datetime.utcnow().isoformat(),
    }

    with open(METRICS_PATH, "w") as f:
        json.dump(metrics, f, indent=2)

    print(f"Metrics saved — Accuracy: {accuracy}%  Precision: {precision}%  Recall: {recall}%  F1: {f1}%")
    return metrics


def load_metrics() -> dict | None:
    if not os.path.exists(METRICS_PATH):
        return None
    try:
        with open(METRICS_PATH) as f:
            return json.load(f)
    except Exception:
        return None


def train_and_save_model(csv_filename="resume.csv"):
    print("Loading data...")
    csv_path = os.path.join(MODEL_DIR, csv_filename)
    X_raw, y = load_and_preprocess_data(csv_path)

    if X_raw is None or len(X_raw) == 0:
        print("Failed to load data. Cannot train model.")
        return False

    print(f"Loaded {len(X_raw)} records.")
    embedder = SentenceTransformer(EMBEDDER_NAME)
    tfidf = TfidfVectorizer(
        sublinear_tf=True, stop_words='english',
        max_features=15000, ngram_range=(1, 2), min_df=1,
    )

    print("Building hybrid features (embeddings + TF-IDF)...")
    X = _build_features(X_raw, embedder, tfidf, fit_tfidf=True)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    print("Training CalibratedLinearSVC on hybrid features...")
    base = LinearSVC(C=5.0, max_iter=5000, random_state=42)
    clf  = CalibratedClassifierCV(base, cv=5)
    clf.fit(X_train, y_train)

    _save_metrics(clf, X_test, y_test, y, len(y_train))

    joblib.dump(clf,   os.path.join(MODEL_DIR, "rf_model.pkl"))
    joblib.dump(tfidf, os.path.join(MODEL_DIR, "tfidf_vectorizer.pkl"))
    with open(os.path.join(MODEL_DIR, "embedder_name.txt"), "w") as f:
        f.write(EMBEDDER_NAME)
    print("Model saved to disk.")
    return True


def compute_metrics_from_existing(csv_filename="resume.csv") -> dict | None:
    model_path    = os.path.join(MODEL_DIR, "rf_model.pkl")
    tfidf_path    = os.path.join(MODEL_DIR, "tfidf_vectorizer.pkl")
    embedder_file = os.path.join(MODEL_DIR, "embedder_name.txt")
    csv_path      = os.path.join(MODEL_DIR, csv_filename)

    if not (os.path.exists(model_path) and os.path.exists(tfidf_path)):
        return None

    clf      = joblib.load(model_path)
    tfidf    = joblib.load(tfidf_path)
    name     = open(embedder_file).read().strip() if os.path.exists(embedder_file) else EMBEDDER_NAME
    embedder = SentenceTransformer(name)

    X_raw, y = load_and_preprocess_data(csv_path)
    if X_raw is None or len(X_raw) == 0:
        return None

    X = _build_features(X_raw, embedder, tfidf, fit_tfidf=False)
    _, X_test, _, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    train_size = len(y) - len(y_test)

    return _save_metrics(clf, X_test, y_test, y, train_size)


if __name__ == "__main__":
    train_and_save_model()
