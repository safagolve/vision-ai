import json
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from models import User
from auth_utils import decode_token

router = APIRouter(prefix="/api/tools", tags=["tools"])
bearer = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated.")
    payload = decode_token(credentials.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="Token invalid or expired.")
    user = db.query(User).filter(User.id == int(payload["sub"])).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    return user


# ── Notepad ──────────────────────────────────────────────

class NotepadBody(BaseModel):
    content: str

@router.get("/notepad")
def get_notepad(user: User = Depends(get_current_user)):
    return {"content": user.notepad or ""}

@router.put("/notepad")
def save_notepad(
    body: NotepadBody,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user.notepad = body.content
    db.commit()
    words = len(body.content.split()) if body.content.strip() else 0
    chars = len(body.content)
    return {"ok": True, "words": words, "chars": chars}


# ── Todos ─────────────────────────────────────────────────

class TodoItem(BaseModel):
    id: str
    text: str
    done: bool
    priority: str  # "high" | "medium" | "low"

class TodosBody(BaseModel):
    todos: List[TodoItem]

@router.get("/todos")
def get_todos(user: User = Depends(get_current_user)):
    try:
        raw = json.loads(user.todos_json or "[]")
        return raw
    except Exception:
        return []

@router.put("/todos")
def save_todos(
    body: TodosBody,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user.todos_json = json.dumps([t.dict() for t in body.todos])
    db.commit()
    done_count = sum(1 for t in body.todos if t.done)
    return {"ok": True, "total": len(body.todos), "done": done_count}
