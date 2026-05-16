"""
SM-2 Spaced Repetition Algorithm
Based on the SuperMemo 2 method by Piotr Wozniak (1987).

Core idea: each time you review a flashcard, you rate your recall
quality (1–5). The algorithm uses that rating to decide when you
should see the card next.  Easy cards come back later; hard cards
come back sooner.  Over time, the spacing grows — this is the
"spaced repetition" effect that dramatically improves long-term memory.
"""

from datetime import date, timedelta
from dataclasses import dataclass


@dataclass
class SM2Result:
    repetitions: int    # how many consecutive successful reviews
    easiness: float     # difficulty factor (higher = easier card)
    interval: int       # days until next review
    next_review: str    # ISO-format date string (YYYY-MM-DD)


def sm2_update(
    quality: int,       # 1–5  (1 = forgot completely, 5 = perfect recall)
    repetitions: int,   # current repetition count for this card
    easiness: float,    # current easiness factor (starts at 2.5)
    interval: int,      # current interval in days
) -> SM2Result:
    """
    Run one SM-2 update cycle and return the new card state.

    Rules
    -----
    - quality < 3  →  card is reset (forgotten; see it again tomorrow)
    - quality >= 3 →  interval grows; first two reviews are fixed
                      (day 1, then day 6), after that interval *= easiness

    Easiness formula (Wozniak's original):
        EF = EF + 0.1 − (5 − quality) × (0.08 + (5 − quality) × 0.02)
        EF must never drop below 1.3
    """
    q = quality

    if q < 3:
        # Failed recall — reset the card back to the beginning
        repetitions = 0
        interval = 1
    else:
        # Successful recall — advance the schedule
        if repetitions == 0:
            interval = 1
        elif repetitions == 1:
            interval = 6
        else:
            # Grow interval by the easiness factor
            interval = round(interval * easiness)
        repetitions += 1

    # Recalculate easiness (poor recall makes the card harder in future)
    easiness = easiness + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)
    easiness = max(1.3, round(easiness, 4))   # floor at 1.3

    next_review = (date.today() + timedelta(days=interval)).isoformat()

    return SM2Result(
        repetitions=repetitions,
        easiness=easiness,
        interval=interval,
        next_review=next_review,
    )


def is_due(next_review: str) -> bool:
    """Return True if the card is due today or overdue."""
    return date.fromisoformat(next_review) <= date.today()


def mastery_level(repetitions: int, interval: int) -> str:
    """Human-readable mastery label based on current SM-2 state."""
    if repetitions == 0 and interval == 1:
        return "new"
    if interval < 7:
        return "learning"
    if interval < 21:
        return "reviewing"
    return "mastered"
