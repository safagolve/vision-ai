from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import study, career, auth, tools, chat, flashcards
from database import engine
import models

# Create all DB tables on startup
models.Base.metadata.create_all(bind=engine)

# Auto-migrate: add new columns if they don't exist yet (safe for SQLite)
def _migrate():
    import sqlite3, os
    db_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vision.db")
    if not os.path.exists(db_path):
        return
    con = sqlite3.connect(db_path)
    cur = con.cursor()
    existing = {row[1] for row in cur.execute("PRAGMA table_info(users)")}
    if "notepad" not in existing:
        cur.execute("ALTER TABLE users ADD COLUMN notepad TEXT DEFAULT ''")
    if "todos_json" not in existing:
        cur.execute("ALTER TABLE users ADD COLUMN todos_json TEXT DEFAULT '[]'")
    if "profile_json" not in existing:
        cur.execute("ALTER TABLE users ADD COLUMN profile_json TEXT DEFAULT '{}'")
    con.commit()
    con.close()

_migrate()

app = FastAPI(
    title="Vision API",
    description="Backend services for Study Assistant and Career Advisor",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(study.router)
app.include_router(career.router)
app.include_router(tools.router)
app.include_router(chat.router)
app.include_router(flashcards.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to Vision API. Go to /docs for Swagger documentation."}
