from sqlalchemy import Column, Integer, String, DateTime, Text, Float
from datetime import datetime, date
from database import Base


class User(Base):
    __tablename__ = "users"

    id              = Column(Integer, primary_key=True, index=True)
    name            = Column(String, nullable=False)
    email           = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at      = Column(DateTime, default=datetime.utcnow)
    notepad         = Column(Text, default="")
    todos_json      = Column(Text, default="[]")
    profile_json    = Column(Text, default="{}")


class Flashcard(Base):
    """
    Stores one flashcard per row together with its SM-2 learning state.

    SM-2 fields
    -----------
    repetitions     how many consecutive successful reviews
    easiness        difficulty factor (≥ 1.3; default 2.5)
    interval        days until next review (grows over time)
    next_review     ISO date string — when the card should appear again
    """
    __tablename__ = "flashcards"

    id               = Column(Integer, primary_key=True, index=True)
    user_id          = Column(Integer, nullable=True)   # null = anonymous session
    source_filename  = Column(String,  nullable=False)
    front            = Column(Text,    nullable=False)  # question
    back             = Column(Text,    nullable=False)  # answer

    # SM-2 state — reset to these defaults when a new card is created
    repetitions      = Column(Integer, default=0)
    easiness         = Column(Float,   default=2.5)
    interval         = Column(Integer, default=1)
    next_review      = Column(String,  default=lambda: date.today().isoformat())

    created_at       = Column(String,  default=lambda: date.today().isoformat())
    last_reviewed_at = Column(String,  nullable=True)
