"""
Flashcard Generator
Turns AI-extracted PDF summaries into Q&A flashcard pairs.

No external API calls.  The pipeline is:
  1. Clean the text  (strip emoji, markdown, normalise whitespace)
  2. Extract definition-style sentences with regex  (highest confidence)
  3. Extract numbered-list concepts with regex      (medium confidence)
  4. Rank remaining sentences by TF-IDF importance  (fill remaining slots)
  5. Convert each important sentence to a Q&A pair
  6. Deduplicate and return up to `count` cards
"""

import re
from typing import Optional

from sklearn.feature_extraction.text import TfidfVectorizer


# ── 1. Text cleaning ──────────────────────────────────────────────────────────

_EMOJI_RE = re.compile(
    "[\U0001F300-\U0001F5FF"
    "\U0001F600-\U0001F64F"
    "\U0001F680-\U0001F9FF"
    "☀-⛿✀-➿]+",
    flags=re.UNICODE,
)


def _clean(text: str) -> str:
    """Remove emoji, markdown formatting and normalise whitespace."""
    text = _EMOJI_RE.sub("", text)
    text = re.sub(r"\*\*(.+?)\*\*", r"\1", text)   # **bold** → bold
    text = re.sub(r"\*(.+?)\*",     r"\1", text)   # *italic* → italic
    text = re.sub(r"#+\s+",          "",   text)   # ## headers
    text = re.sub(r"[•–—]",          "-",  text)   # normalise bullets
    text = re.sub(r"\s+",            " ",  text)   # collapse whitespace
    return text.strip()


def _split_sentences(text: str) -> list[str]:
    """
    Split into sentences on '.', '!', '?', keeping only those
    with at least 25 characters (filters out headings, labels, etc.).
    """
    raw = re.split(r"(?<=[.!?])\s+(?=[A-Z])", text)
    return [s.strip() for s in raw if len(s.strip()) >= 25]


# ── 2. Regex-based extraction ─────────────────────────────────────────────────

def _extract_definitions(text: str) -> list[tuple[str, str]]:
    """
    Match patterns like:
      - Term: definition
      • Term: definition
      X is a definition sentence.
      X refers to something important.
    Returns a list of (term, definition) pairs.
    """
    pairs: list[tuple[str, str]] = []

    # Bullet/dash glossary style:  "- Gradient: the vector of partial..."
    for m in re.finditer(
        r"[-•]\s+([A-Z][^:\n]{2,40}):\s+([^.\n]{20,200})",
        text,
    ):
        term, defn = m.group(1).strip(), m.group(2).strip()
        if 1 <= len(term.split()) <= 5:
            pairs.append((term, defn))

    # "X is [a/an] definition." pattern
    for m in re.finditer(
        r"\b([A-Z][a-z][a-z\s]{1,30}?)\s+(?:is|are|refers to|means)\s+([^.]{20,200})\.",
        text,
    ):
        term, defn = m.group(1).strip(), m.group(2).strip()
        if 1 <= len(term.split()) <= 4:
            pairs.append((term, defn + "."))

    return pairs


def _extract_numbered_concepts(text: str) -> list[tuple[str, str]]:
    """
    Match numbered lists that name a concept then describe it:
      1. Supervised Learning: training with labelled examples...
      2. Gradient Descent - an optimisation algorithm that...
    """
    pairs: list[tuple[str, str]] = []
    for m in re.finditer(
        r"\d+\.\s+([^:\-\n*]{3,45})[:\-]\s*([^.\n]{15,200})",
        text,
    ):
        term = m.group(1).strip().strip("*")
        defn = m.group(2).strip()
        if term and defn:
            pairs.append((term, defn))
    return pairs


# ── 3. TF-IDF sentence ranking ────────────────────────────────────────────────

def _rank_sentences_by_tfidf(sentences: list[str], top_n: int = 10) -> list[str]:
    """
    Score each sentence by the sum of its TF-IDF term weights.
    Sentences that contain rare, important terms score higher.
    Returns the top-N sentences in their original order.
    """
    if len(sentences) < 3:
        return sentences[:top_n]

    try:
        vectorizer = TfidfVectorizer(
            max_features=200,
            stop_words="english",
            ngram_range=(1, 2),   # unigrams + bigrams
        )
        matrix = vectorizer.fit_transform(sentences)
        scores = matrix.sum(axis=1).A1              # total TF-IDF weight per sentence
        top_indices = scores.argsort()[::-1][:top_n]
        return [sentences[i] for i in sorted(top_indices)]
    except Exception:
        return sentences[:top_n]


# ── 4. Sentence → Q&A conversion ─────────────────────────────────────────────

def _sentence_to_qa(sentence: str) -> Optional[tuple[str, str]]:
    """
    Try to turn a sentence into a (question, answer) pair.
    Prefers the "X is Y" structure; falls back to "Explain: …" format.
    """
    # "X is/are/was Y"
    m = re.match(
        r"^([A-Z][a-z][a-z\s]{1,25}?)\s+(?:is|are|was|were)\s+(.+)",
        sentence,
    )
    if m:
        subject = m.group(1).strip()
        return (f"What is {subject}?", sentence)

    # Fallback: use first three words as a topic hint
    words = sentence.split()
    if len(words) >= 7:
        hint = " ".join(words[:3])
        return (f"Explain: {hint}…", sentence)

    return None


# ── 5. Main entry point ───────────────────────────────────────────────────────

def generate_flashcards(
    text: str,
    filename: str,
    count: int = 12,
) -> list[dict]:
    """
    Generate up to `count` flashcard dicts from `text`.

    Each dict has:
        front           – the question
        back            – the answer / explanation
        source_filename – which document it came from
    """
    # Safety cap — very long texts slow down TF-IDF unnecessarily
    text = text[:12_000]

    cleaned = _clean(text)
    cards: list[dict] = []
    seen: set[str] = set()

    def _add(front: str, back: str) -> bool:
        key = front.lower().strip()
        if key in seen or len(back) < 10:
            return False
        seen.add(key)
        cards.append({
            "front": front,
            "back": back,
            "source_filename": filename,
        })
        return True

    # ── Pass 1: definition patterns (highest confidence) ──────────────────────
    for term, defn in _extract_definitions(cleaned):
        _add(f"What is {term}?", f"{term} is {defn}")
        if len(cards) >= count:
            return cards

    # ── Pass 2: numbered concepts ─────────────────────────────────────────────
    for term, defn in _extract_numbered_concepts(cleaned):
        _add(f"What is {term}?", defn)
        if len(cards) >= count:
            return cards

    # ── Pass 3: TF-IDF important sentences ───────────────────────────────────
    sentences = _split_sentences(cleaned)
    important = _rank_sentences_by_tfidf(sentences, top_n=count * 2)
    for sentence in important:
        qa = _sentence_to_qa(sentence)
        if qa:
            _add(qa[0], qa[1])
        if len(cards) >= count:
            break

    return cards
