"""
Step 4: Train the intent classification model.

Reads intents_dataset.csv, trains a TF-IDF + Naive Bayes classifier,
evaluates it, and saves the trained model + vectorizer to disk
(intent_model.pkl and vectorizer.pkl) so the chatbot can load them
later without retraining every time.
"""

import pandas as pd
import joblib
import re

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import train_test_split
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import classification_report, accuracy_score


def clean_text(text: str) -> str:
    """Lowercase and strip punctuation/extra spaces."""
    text = text.lower()
    text = re.sub(r"[^a-z0-9\u0900-\u097F\s]", " ", text)  # keep Hindi (Devanagari) + English + numbers
    text = re.sub(r"\s+", " ", text).strip()
    return text


def main():
    # 1. Load dataset
    df = pd.read_csv("intents_dataset.csv")
    print(f"Loaded {len(df)} examples across {df['intent'].nunique()} intents.\n")

    # 2. Clean text
    df["clean_text"] = df["text"].apply(clean_text)

    # 3. Split into train/test sets (80/20)
    X_train, X_test, y_train, y_test = train_test_split(
        df["clean_text"], df["intent"],
        test_size=0.2, random_state=42, stratify=df["intent"]
    )

    # 4. Vectorize text using TF-IDF
    vectorizer = TfidfVectorizer(ngram_range=(1, 2))  # unigrams + bigrams
    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)

    # 5. Train the classifier
    # LinearSVC is often stronger than Naive Bayes for TF-IDF text
    # classification; wrap in CalibratedClassifierCV so we still get
    # predict_proba() for confidence-based fallback routing.
    base_model = LinearSVC(C=1.0, max_iter=5000)
    model = CalibratedClassifierCV(base_model, cv=3)
    model.fit(X_train_vec, y_train)

    # 6. Evaluate
    y_pred = model.predict(X_test_vec)
    acc = accuracy_score(y_test, y_pred)
    print(f"Test accuracy: {acc:.2%}\n")
    print("Classification report:")
    print(classification_report(y_test, y_pred, zero_division=0))

    # 7. Save model + vectorizer for later use in the chatbot
    joblib.dump(model, "intent_model.pkl")
    joblib.dump(vectorizer, "vectorizer.pkl")
    print("Saved intent_model.pkl and vectorizer.pkl")

    # 8. Quick manual test
    print("\n--- Quick manual test ---")
    test_messages = [
        "mujhe tractor chahiye kal ke liye",
        "harvester ka rate kya hai",
        "booking cancel karni hai",
        "aaj weather kaisa hai"
    ]
    for msg in test_messages:
        cleaned = clean_text(msg)
        vec = vectorizer.transform([cleaned])
        pred = model.predict(vec)[0]
        proba = model.predict_proba(vec).max()
        print(f"  '{msg}' -> {pred} (confidence: {proba:.2f})")


if __name__ == "__main__":
    main()
