import os
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from groq import Groq
from typing import List

router = APIRouter(prefix="/api/chat", tags=["chat"])

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
client = Groq(api_key=GROQ_API_KEY)

SYSTEM_PROMPT = """You are Vision AI, an intelligent assistant built into Vision — a study and career platform for university students.

You specialise in:
- Study strategies: spaced repetition, active recall, Pomodoro, Feynman technique
- Career guidance: CV advice, skill gap analysis, role targeting, job market trends
- Interview preparation: technical and behavioural questions, STAR answers, feedback
- Academic support: explaining concepts, structuring essays, exam preparation
- Productivity and motivation: overcoming procrastination, time management, focus

Personality: warm, direct, encouraging. Keep answers concise and practical — avoid filler sentences.
If the user shares their role or CV details, use that context to personalise advice.
When unsure, say so honestly rather than guessing."""


class Message(BaseModel):
    role: str     # "user" | "assistant"
    content: str

class ChatRequest(BaseModel):
    messages: List[Message]

class ChatResponse(BaseModel):
    reply: str


@router.post("/message", response_model=ChatResponse)
async def chat(req: ChatRequest):
    if not req.messages:
        raise HTTPException(status_code=400, detail="No messages provided.")

    # Keep last 20 turns to stay within context limits
    history = [{"role": m.role, "content": m.content} for m in req.messages[-20:]]

    try:
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "system", "content": SYSTEM_PROMPT}] + history,
            max_tokens=800,
            temperature=0.7,
        )
        reply = completion.choices[0].message.content or ""
        return ChatResponse(reply=reply)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI error: {str(e)}")
