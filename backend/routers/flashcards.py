"""
Flashcard API routes.

POST   /api/flashcards/generate      – generate cards from text (auth optional)
GET    /api/flashcards/               – list all cards for the user
GET    /api/flashcards/due            – cards due for review today
GET    /api/flashcards/stats          – learning statistics
POST   /api/flashcards/{id}/review   – submit a quality rating (1–5)
DELETE /api/flashcards/{id}          – delete a card
"""

from typing import Optional
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from models import Flashcard
from auth_utils import decode_token
from sm2_engine import sm2_update, is_due, mastery_level
from flashcard_generator import generate_flashcards

router = APIRouter(prefix="/api/flashcards", tags=["flashcards"])

# ── Auth helpers ──────────────────────────────────────────────────────────────

_bearer_optional = HTTPBearer(auto_error=False)
_bearer_required = HTTPBearer(auto_error=True)


def _optional_uid(
    creds: Optional[HTTPAuthorizationCredentials] = Depends(_bearer_optional),
) -> Optional[int]:
    """Return user_id if a valid token is provided, else None."""
    if not creds:
        return None
    payload = decode_token(creds.credentials)
    if not payload:
        return None
    try:
        return int(payload["sub"])
    except (KeyError, TypeError, ValueError):
        return None


def _required_uid(
    creds: HTTPAuthorizationCredentials = Depends(_bearer_required),
) -> int:
    """Return user_id or raise 401."""
    payload = decode_token(creds.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    try:
        return int(payload["sub"])
    except (KeyError, TypeError, ValueError):
        raise HTTPException(status_code=401, detail="Malformed token payload")


# ── Pydantic schemas ──────────────────────────────────────────────────────────

class GenerateRequest(BaseModel):
    filename: str
    text: str
    count: int = 12


class ReviewRequest(BaseModel):
    quality: int   # 1–5


# ── Helpers ───────────────────────────────────────────────────────────────────

def _card_dict(card: Flashcard) -> dict:
    return {
        "id":              card.id,
        "front":           card.front,
        "back":            card.back,
        "source_filename": card.source_filename,
        "repetitions":     card.repetitions,
        "easiness":        card.easiness,
        "interval":        card.interval,
        "next_review":     card.next_review,
        "mastery":         mastery_level(card.repetitions, card.interval),
        "is_due":          is_due(card.next_review),
    }


# ── Routes ────────────────────────────────────────────────────────────────────

@router.post("/generate")
def generate(
    req: GenerateRequest,
    user_id: Optional[int] = Depends(_optional_uid),
    db: Session = Depends(get_db),
):
    """
    Generate Q&A flashcards from the supplied text using TF-IDF + regex.
    No AI API is called — everything runs locally.

    If the caller is authenticated the cards are saved to the database
    and returned with proper integer IDs.
    If not authenticated the raw cards are returned so the frontend
    can store them in localStorage.
    """
    raw = generate_flashcards(req.text, req.filename, req.count)

    if user_id:
        # Avoid duplicates: skip cards whose front already exists for this user+file
        existing = {
            r[0]
            for r in db.query(Flashcard.front).filter_by(
                user_id=user_id, source_filename=req.filename
            )
        }
        saved = []
        for c in raw:
            if c["front"] in existing:
                continue
            card = Flashcard(
                user_id=user_id,
                source_filename=c["source_filename"],
                front=c["front"],
                back=c["back"],
                next_review=date.today().isoformat(),
                created_at=date.today().isoformat(),
            )
            db.add(card)
            db.flush()
            saved.append(_card_dict(card))
        db.commit()
        return {"cards": saved, "saved_to_db": True, "count": len(saved)}

    # Unauthenticated: return raw cards; frontend assigns temporary IDs
    return {"cards": raw, "saved_to_db": False, "count": len(raw)}


@router.get("/")
def list_cards(
    user_id: int = Depends(_required_uid),
    db: Session = Depends(get_db),
):
    """Return all flashcards for the authenticated user."""
    cards = (
        db.query(Flashcard)
        .filter_by(user_id=user_id)
        .order_by(Flashcard.created_at.desc())
        .all()
    )
    return {"cards": [_card_dict(c) for c in cards]}


@router.get("/stats")
def get_stats(
    user_id: int = Depends(_required_uid),
    db: Session = Depends(get_db),
):
    """Learning statistics for the authenticated user."""
    cards = db.query(Flashcard).filter_by(user_id=user_id).all()
    if not cards:
        return {"total": 0, "due": 0, "mastered": 0, "learning": 0, "retention_rate": 0.0}

    total     = len(cards)
    due_count = sum(1 for c in cards if is_due(c.next_review))
    mastered  = sum(1 for c in cards if mastery_level(c.repetitions, c.interval) == "mastered")
    learning  = total - mastered

    reviewed    = [c for c in cards if c.last_reviewed_at]
    successful  = [c for c in reviewed if c.repetitions > 0]
    retention   = round(len(successful) / len(reviewed) * 100, 1) if reviewed else 0.0

    return {
        "total":          total,
        "due":            due_count,
        "mastered":       mastered,
        "learning":       learning,
        "retention_rate": retention,
    }


@router.get("/due")
def get_due(
    user_id: int = Depends(_required_uid),
    db: Session = Depends(get_db),
):
    """Return only the cards that are due for review today."""
    cards = db.query(Flashcard).filter_by(user_id=user_id).all()
    due   = [_card_dict(c) for c in cards if is_due(c.next_review)]
    return {"cards": due, "count": len(due)}


@router.post("/{card_id}/review")
def review_card(
    card_id: int,
    req: ReviewRequest,
    user_id: int = Depends(_required_uid),
    db: Session = Depends(get_db),
):
    """
    Submit a quality rating (1–5) for one card.
    Runs SM-2 and updates the card's next review date.
    """
    if not 1 <= req.quality <= 5:
        raise HTTPException(status_code=400, detail="quality must be between 1 and 5")

    card = db.query(Flashcard).filter_by(id=card_id, user_id=user_id).first()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    result = sm2_update(req.quality, card.repetitions, card.easiness, card.interval)
    card.repetitions     = result.repetitions
    card.easiness        = result.easiness
    card.interval        = result.interval
    card.next_review     = result.next_review
    card.last_reviewed_at = date.today().isoformat()
    db.commit()

    return {
        "interval":    result.interval,
        "next_review": result.next_review,
        "mastery":     mastery_level(result.repetitions, result.interval),
    }


@router.delete("/{card_id}")
def delete_card(
    card_id: int,
    user_id: int = Depends(_required_uid),
    db: Session = Depends(get_db),
):
    """Delete a flashcard."""
    card = db.query(Flashcard).filter_by(id=card_id, user_id=user_id).first()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")
    db.delete(card)
    db.commit()
    return {"ok": True}
