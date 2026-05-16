from fastapi import APIRouter, UploadFile, File, HTTPException, Form
from pydantic import BaseModel
from typing import List, Optional
import io, json, os
import PyPDF2
import google.generativeai as genai
import vector_store
from groq import Groq as GroqClient

GROQ_KEY   = os.getenv("GROQ_API_KEY", "")
GEMINI_KEY = os.getenv("GEMINI_API_KEY", "")

_groq = GroqClient(api_key=GROQ_KEY)
genai.configure(api_key=GEMINI_KEY)
_gemini = genai.GenerativeModel('gemini-1.5-flash')

router = APIRouter(prefix="/api/study", tags=["study"])


class SummaryResponse(BaseModel):
    filename: str
    text_preview: str
    message: str
    total_word_count: int = 0


def _pdf_to_text(content: bytes) -> tuple[str, int]:
    """Extract text from PDF bytes. Returns (text, page_count)."""
    reader = PyPDF2.PdfReader(io.BytesIO(content))
    pages = [reader.pages[i].extract_text() or "" for i in range(len(reader.pages))]
    return "\n".join(pages), len(reader.pages)


def _pptx_to_text(content: bytes) -> tuple[str, int]:
    """Extract text from PPTX bytes. Returns (text, slide_count)."""
    from pptx import Presentation
    prs = Presentation(io.BytesIO(content))
    slides_text = []
    for slide in prs.slides:
        parts = []
        for shape in slide.shapes:
            if shape.has_text_frame:
                for para in shape.text_frame.paragraphs:
                    line = " ".join(run.text for run in para.runs if run.text.strip())
                    if line.strip():
                        parts.append(line)
        if parts:
            slides_text.append("\n".join(parts))
    return "\n\n".join(slides_text), len(prs.slides)


def _extract_text(filename: str, content: bytes) -> tuple[str, int]:
    """Route to correct extractor based on file extension."""
    name = filename.lower()
    if name.endswith(".pdf"):
        return _pdf_to_text(content)
    if name.endswith(".pptx"):
        return _pptx_to_text(content)
    raise ValueError(f"Unsupported file type: {filename}")


def _analyse(text: str, filename: str, page_count: int, word_count: int) -> str:
    # Full prompt for Gemini (can handle large context)
    gemini_prompt = f"""You are a senior academic study assistant and subject matter expert. Your goal is to transform complex documents into clear, high-impact learning materials.

Analyse the document "{filename}" ({page_count} pages, ~{word_count} words) and provide a professional, structured report.

Follow this exact structure:

# 📊 Executive Summary
A concise yet deep summary of the document's primary thesis and value proposition (3-4 sentences).

# 💡 Core Knowledge Pillars
Identify and explain the 5-7 most critical concepts, theories, or methodologies discussed. Use bullet points with bold headers.

# 🎯 Strategic Insights
What are the "non-obvious" takeaways? Provide 3-5 high-level insights that a regular reader might miss.

# 🛠️ Practical Application & Study Tips
- How can a student apply this knowledge in an exam or project?
- Suggest 3 specific active recall or Feynman technique exercises tailored to this specific content.

# 📝 Glossary of Terms
Define 5 key technical terms found in the text.

Document Content:
---
{text}
"""
    try:
        response = _gemini.generate_content(gemini_prompt)
        return response.text
    except Exception:
        pass

    # Groq fallback — use a much shorter text slice to stay within token limits
    short_text = text[:4_000]
    groq_prompt = f"""You are an academic study assistant. Analyse this excerpt from "{filename}" ({page_count} pages) and write a structured study report.

Include:
1. Executive Summary (3-4 sentences)
2. Core Knowledge Pillars (5 key concepts with brief explanations)
3. Key Insights (3 non-obvious takeaways)
4. Study Tips (2-3 active recall exercises)
5. Glossary (5 key terms with definitions)

Document excerpt:
---
{short_text}
"""
    completion = _groq.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[{"role": "user", "content": groq_prompt}],
        max_tokens=1500,
        temperature=0.4,
    )
    return completion.choices[0].message.content


@router.post("/upload", response_model=SummaryResponse)
async def upload_document(
    file: UploadFile = File(...),
    word_limit: Optional[int] = Form(None),
):
    if not file.filename.lower().endswith((".pdf", ".pptx")):
        raise HTTPException(status_code=400, detail="Only PDF and PPTX files are supported.")

    try:
        content = await file.read()
        text, page_count = _extract_text(file.filename, content)

        if not text.strip():
            raise HTTPException(status_code=400, detail="Could not extract text from this PDF.")

        words = text.split()
        total_word_count = len(words)

        # Apply word limit if set
        if word_limit and 0 < word_limit < total_word_count:
            text_to_analyse = " ".join(words[:word_limit])
            used_words = word_limit
        else:
            text_to_analyse = text
            used_words = total_word_count

        reading_time = max(1, round(used_words / 200))
        ai_analysis = _analyse(text_to_analyse[:25_000], file.filename, page_count, used_words)

        # Store full text as embeddings in ChromaDB (background, non-blocking)
        try:
            vector_store.store_document(file.filename, text)
        except Exception:
            pass  # Vector store failure must not block the response

        summary = (
            f'# 📑 AI Analysis Report: {file.filename}\n\n'
            f"## 📊 Document Overview\n"
            f"- **Pages:** {page_count}\n"
            f"- **Words Analysed:** {used_words:,} / {total_word_count:,} total\n"
            f"- **Reading Time:** ~{reading_time} minute(s)\n\n"
            f"--- \n\n"
            f"{ai_analysis}\n\n"
            f"---\n"
            f"*This report was dynamically generated by **Vision AI** to help you master the content efficiently.*"
        )

        return SummaryResponse(
            filename=file.filename,
            text_preview=summary,
            message="Document analyzed successfully.",
            total_word_count=total_word_count,
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing file: {str(e)}")


@router.post("/upload-together", response_model=SummaryResponse)
async def upload_together(
    files: List[UploadFile] = File(...),
    word_limit: Optional[int] = Form(None),
):
    try:
        combined_parts: List[str] = []
        total_words = 0
        filenames: List[str] = []

        raw_texts: dict = {}  # filename → raw text for vector storage
        for f in files:
            if not f.filename.lower().endswith((".pdf", ".pptx")):
                continue
            content = await f.read()
            text, _ = _extract_text(f.filename, content)
            combined_parts.append(f"=== {f.filename} ===\n{text}")
            total_words += len(text.split())
            filenames.append(f.filename)
            raw_texts[f.filename] = text

        if not combined_parts:
            raise HTTPException(status_code=400, detail="No valid PDF or PPTX files were provided.")

        combined_text = "\n\n".join(combined_parts)
        all_words = combined_text.split()

        if word_limit and 0 < word_limit < len(all_words):
            text_to_analyse = " ".join(all_words[:word_limit])
        else:
            text_to_analyse = combined_text

        prompt = f"""You are an expert AI study assistant. The following is a combination of {len(filenames)} documents. Provide a single unified structured report in English only.

## Overview
Summarise what these documents are about and how they relate (2-3 sentences).

## Key Concepts
List 8-12 most important terms/theories across all documents.

## Key Insights
Provide 5-7 actionable insights for a student studying all these documents.

## Connections & Themes
Identify 2-3 common themes or connections between the documents.

## Study Tips
Suggest 2-3 strategies for mastering all this content together.

Documents: {", ".join(filenames)}
Total words: {total_words:,}

---
{text_to_analyse[:50_000]}
"""
        try:
            response = _gemini.generate_content(prompt)
            ai_text = response.text
        except Exception:
            completion = _groq.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=1500,
                temperature=0.4,
            )
            ai_text = completion.choices[0].message.content

        # Store each file's text as embeddings in ChromaDB
        for fn, raw_text in raw_texts.items():
            try:
                vector_store.store_document(fn, raw_text)
            except Exception:
                pass

        doc_list = "\n".join(f"- {fn}" for fn in filenames)
        summary = (
            f"# 📚 Combined AI Analysis Report\n\n"
            f"### Analysed Documents:\n{doc_list}\n\n"
            f"- **Total Word Count:** {total_words:,}\n\n"
            f"---\n\n"
            f"{ai_text}\n\n"
            f"---\n"
            f"*This unified report was generated by **Vision AI** to help you master all content together.*"
        )

        return SummaryResponse(
            filename=f"Combined ({len(filenames)} documents)",
            text_preview=summary,
            message=f"Combined analysis of {len(filenames)} documents completed.",
            total_word_count=total_words,
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing files: {str(e)}")


# ── AI Study Plan Generator ───────────────────────────────────────────────────

import re as _re

SCHEDULE_COLORS = ['#f97316', '#a855f7', '#3b82f6', '#22c55e', '#f59e0b']


def _parse_days(duration: str) -> int:
    """Convert a duration string like '7 days', '2 weeks', '1 month' to integer days."""
    d = duration.strip().lower()
    m = _re.match(r'(\d+)\s*(day|days|week|weeks|month|months)', d)
    if not m:
        return 30
    n = int(m.group(1))
    unit = m.group(2)
    if unit.startswith('week'):
        return n * 7
    if unit.startswith('month'):
        return n * 30
    return n


def _make_schedule(total_days: int) -> list:
    """
    Build a session schedule based on total study days.
    ≤7 days  → one session per day: Day 1, Day 2, …, Day N
    >7 days  → 5 phases with grouped labels: Phase 1 (Days 1–6), …
    """
    if total_days <= 7:
        return [
            {
                'day_label':  f'Day {i + 1}',
                'day_number': i + 1,
                'color':      SCHEDULE_COLORS[i % len(SCHEDULE_COLORS)],
            }
            for i in range(total_days)
        ]
    # Split into 5 phases
    phases = []
    for i in range(5):
        start = round(i * total_days / 5) + 1
        end   = round((i + 1) * total_days / 5)
        if i == 4:
            end = total_days
        label = (
            f'Phase {i + 1} (Day {start})'
            if start == end
            else f'Phase {i + 1} (Days {start}–{end})'
        )
        phases.append({
            'day_label':  label,
            'day_number': start,
            'color':      SCHEDULE_COLORS[i],
        })
    return phases


class ProfileModule(BaseModel):
    name:   str = ""
    code:   str = ""
    grade:  str = ""
    status: str = "active"

class PlanRequest(BaseModel):
    summaries:     List[str]
    filenames:     List[str]
    study_style:   str
    duration:      str
    hours_per_day: str
    modules:       List[ProfileModule] = []
    interests:     List[str] = []
    career_goal:   str = ""

class PlanSession(BaseModel):
    session:             int
    day_label:           str
    day_number:          int = 1
    color:               str
    topic:               str
    focus:               str
    learning_objectives: List[str] = []
    activities:          List[str] = []
    duration_hint:       str

class PlanResponse(BaseModel):
    overview:   str
    sessions:   List[PlanSession]
    doc_count:  int
    total_days: int = 30


@router.post("/generate-plan", response_model=PlanResponse)
async def generate_plan(req: PlanRequest):
    if not req.summaries:
        raise HTTPException(status_code=400, detail="No document summaries provided.")

    # Trim each summary to avoid token overflow
    combined = "\n\n---\n\n".join(
        f"Document: {fn}\n{s[:1500]}"
        for fn, s in zip(req.filenames, req.summaries)
    )

    # Build profile context
    profile_lines = []
    if req.career_goal:
        profile_lines.append(f"- Career goal: {req.career_goal}")
    if req.interests:
        profile_lines.append(f"- Interests: {', '.join(req.interests)}")
    if req.modules:
        weak = [m for m in req.modules if m.grade in ('C+', 'C', 'C-', 'D', 'F', 'In Progress')]
        strong = [m for m in req.modules if m.grade in ('A+', 'A', 'A-', 'B+', 'B', 'B-')]
        if strong:
            profile_lines.append(f"- Strong modules: {', '.join(f'{m.name} ({m.grade})' for m in strong)}")
        if weak:
            profile_lines.append(f"- Needs improvement: {', '.join(f'{m.name} ({m.grade})' for m in weak)} — prioritise these in sessions")
    profile_section = ("\n\nStudent profile:\n" + "\n".join(profile_lines)) if profile_lines else ""

    # Semantic search: find the most relevant raw chunks from ChromaDB
    # Build a query from profile + study style to pull targeted content
    search_query_parts = [req.study_style]
    if req.interests:
        search_query_parts.extend(req.interests[:3])
    if req.career_goal:
        search_query_parts.append(req.career_goal)
    if req.modules:
        weak_names = [m.name for m in req.modules if m.grade in ('C+', 'C', 'C-', 'D', 'F', 'In Progress')]
        search_query_parts.extend(weak_names[:3])
    search_query = " ".join(search_query_parts) or "key concepts overview"

    semantic_context = ""
    try:
        hits = vector_store.search(
            query=search_query,
            n_results=6,
            filenames=req.filenames if req.filenames else None,
        )
        if hits:
            chunks_text = "\n\n".join(
                f"[{h['filename']} — chunk {h['chunk_idx']}]\n{h['text']}"
                for h in hits
            )
            semantic_context = f"\n\nRelevant source passages (retrieved by semantic search):\n{chunks_text}"
    except Exception:
        pass  # Vector search failure must not block plan generation

    total_days = _parse_days(req.duration)
    schedule   = _make_schedule(total_days)
    n_sessions = len(schedule)

    schedule_lines = "\n".join(
        f"{i + 1}. {s['day_label']}"
        for i, s in enumerate(schedule)
    )

    # Build an explicit JSON skeleton so the AI knows exactly how many sessions to fill
    sessions_example = "\n    ".join(
        f'{{"session": {i + 1}, "topic": "...", "focus": "...", "learning_objectives": ["...", "...", "..."], "activities": ["...", "...", "...", "...", "..."], "duration_hint": "{req.hours_per_day}h"}}'
        for i in range(n_sessions)
    )

    prompt = f"""You are a world-class academic study coach producing a detailed, professional study plan. Create a plan with EXACTLY {n_sessions} sessions based on the document analysis below.

Study profile:
- Learning style: {req.study_style}
- Total duration: {req.duration} ({total_days} days)
- Daily study time: {req.hours_per_day} hours{profile_section}

Sessions MUST map to these {n_sessions} slots — do NOT add more, do NOT produce fewer:
{schedule_lines}

Document analysis:
{combined}{semantic_context}

Return ONLY a valid JSON object. The "sessions" array MUST contain exactly {n_sessions} objects:
{{
  "overview": "3-4 sentence professional overview describing the plan's pedagogical approach and expected outcomes",
  "sessions": [
    {sessions_example}
  ]
}}

Field requirements per session:
- "topic": A precise, content-specific title (e.g. "Gradient Descent & Backpropagation Mechanics" not "Introduction").
- "focus": 2-3 professional sentences explaining the session's learning goal, what cognitive work the student will do, and why it matters at this stage.
- "learning_objectives": Exactly 3 bullet points starting with action verbs (Define / Analyse / Apply / Evaluate / Construct / Compare) describing measurable outcomes.
- "activities": Exactly 5 concrete, time-tagged study tasks (e.g. "Read section 2.3 on loss functions and annotate key equations (20 min)", "Solve 3 practice problems using gradient descent step-by-step (25 min)").
- "duration_hint": total session length in hours.

Critical rules:
- Every field MUST reference real concepts, terms, equations, or methods from the document — never generic filler.
- Activities must include time estimates in minutes.
- The "sessions" array length must equal {n_sessions}."""

    try:
        completion = _groq.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            max_tokens=2048,
            temperature=0.35,
        )
        raw  = completion.choices[0].message.content or "{}"
        data = json.loads(raw)

        raw_sessions = data.get("sessions", [])[:n_sessions]
        # If AI returned fewer than expected, pad with placeholders using remaining schedule slots
        while len(raw_sessions) < n_sessions:
            raw_sessions.append({})

        sessions = [
            PlanSession(
                session             = i + 1,
                day_label           = schedule[i]['day_label'],
                day_number          = schedule[i]['day_number'],
                color               = schedule[i]['color'],
                topic               = s.get("topic", f"Session {i + 1}"),
                focus               = s.get("focus", ""),
                learning_objectives = s.get("learning_objectives", []),
                activities          = s.get("activities", []),
                duration_hint       = s.get("duration_hint", f"{req.hours_per_day}h"),
            )
            for i, s in enumerate(raw_sessions)
        ]

        return PlanResponse(
            overview   = data.get("overview", "Personalised study plan generated."),
            sessions   = sessions,
            doc_count  = len(req.summaries),
            total_days = total_days,
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Plan generation failed: {str(e)}")
