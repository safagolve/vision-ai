from fastapi import APIRouter, UploadFile, File, HTTPException, Form
from pydantic import BaseModel
from typing import List, Optional
from ml_engine.recommender import predict_career_path
from ml_engine.model_training import train_and_save_model, load_metrics, compute_metrics_from_existing
from groq import Groq as GroqClient
import os, re, json

router = APIRouter(prefix="/api/career", tags=["career"])

GROQ_KEY = os.getenv("GROQ_API_KEY", "")
_groq = GroqClient(api_key=GROQ_KEY)

_ANALYSIS_MODEL = "llama-3.3-70b-versatile"
_FAST_MODEL     = "llama-3.1-8b-instant"

_SYS_CAREER = (
    "You are a senior career advisor and technical recruiter with 15+ years of experience. "
    "You give precise, insightful, and actionable analysis. "
    "When asked for JSON, return ONLY valid JSON with no markdown fences, no extra text."
)

def _groq_call(
    prompt: str,
    max_tokens: int = 1024,
    temperature: float = 0.4,
    model: str = _ANALYSIS_MODEL,
    system: str = _SYS_CAREER,
) -> str:
    messages = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})
    completion = _groq.chat.completions.create(
        model=model,
        messages=messages,
        max_tokens=max_tokens,
        temperature=temperature,
    )
    return completion.choices[0].message.content or ""


class SkillGap(BaseModel):
    present_skills: List[str]
    missing_skills: List[str]
    recommendations: List[str]

class RoleMatch(BaseModel):
    role:          str
    match_percent: int
    reasons:       List[str]

# ── Enhanced skill analysis models ───────────────────────
class SkillItem(BaseModel):
    name:     str
    category: str   # Technical / Tools & Frameworks / Soft Skills / Domain Knowledge
    level:    str   # Beginner / Intermediate / Advanced / Expert

class GapItem(BaseModel):
    skill:         str
    priority:      str   # Critical / High / Medium / Low
    why_needed:    str   # Why this skill matters for the target role
    action:        str   # Specific actionable step
    time_estimate: str   # e.g. "2–3 weeks"

class SkillAnalysis(BaseModel):
    categorized_skills: List[SkillItem]
    gap_items:          List[GapItem]
    readiness_score:    int            # 0-100
    assessment:         str            # 2-3 sentence overall assessment

class CareerResponse(BaseModel):
    filename: str
    skill_summary: str
    predicted_role: str
    message: str
    skill_gaps:     Optional[SkillGap]       = None
    role_matches:   Optional[List[RoleMatch]] = None
    skill_analysis: Optional[SkillAnalysis]  = None

class InterviewQuestion(BaseModel):
    id: int
    question: str
    category: str
    difficulty: str
    hint: str

class InterviewQuestionsResponse(BaseModel):
    role: str
    questions: List[InterviewQuestion]

class InterviewRequest(BaseModel):
    role: str
    present_skills: List[str] = []
    missing_skills: List[str] = []

class FeedbackRequest(BaseModel):
    question: str
    answer: str
    role: str

class FeedbackResponse(BaseModel):
    score: int
    grade: str
    strengths: List[str]
    improvements: List[str]
    sample_answer: str
    overall: str

active_cv_session: Optional[CareerResponse] = None


@router.post("/train_model")
async def train_model_endpoint():
    success = train_and_save_model()
    if success:
        return {"message": "Model trained and saved successfully based on resume.csv."}
    return {"message": "Training failed. Make sure resume.csv exists in ml_engine folder."}

@router.get("/metrics")
async def get_metrics():
    metrics = load_metrics()
    if metrics is None:
        metrics = compute_metrics_from_existing()
    if metrics is None:
        raise HTTPException(status_code=404, detail="No metrics found. Train the model first.")
    return metrics

@router.post("/metrics/refresh")
async def refresh_metrics():
    metrics = compute_metrics_from_existing()
    if metrics is None:
        raise HTTPException(status_code=404, detail="Model not trained yet. Call /train_model first.")
    return metrics

@router.get("/session", response_model=CareerResponse)
async def get_active_session():
    if active_cv_session is None:
        raise HTTPException(status_code=404, detail="No active CV found.")
    return active_cv_session

@router.delete("/session")
async def delete_active_session():
    global active_cv_session
    active_cv_session = None
    return {"message": "Session cleared successfully."}


@router.post("/upload", response_model=CareerResponse)
async def upload_cv(
    file: UploadFile = File(...),
    career_goal: str = Form(""),
    modules_json: str = Form("[]"),
    interests_json: str = Form("[]"),
):
    global active_cv_session
    if not file.filename.endswith(('.txt', '.pdf')):
        raise HTTPException(status_code=400, detail="Only TXT or PDF files are supported.")

    try:
        content = await file.read()
        if file.filename.endswith('.pdf'):
            import PyPDF2, io
            reader = PyPDF2.PdfReader(io.BytesIO(content))
            text_content = "".join(page.extract_text() or "" for page in reader.pages)
        else:
            text_content = content.decode('utf-8', errors='ignore')

        if len(text_content.strip()) < 10:
            return CareerResponse(
                filename=file.filename,
                skill_summary="Not enough text to analyze.",
                predicted_role="Unknown",
                message="Not enough text to analyze.",
            )

        # Parse profile data
        try:
            modules: list = json.loads(modules_json) if modules_json else []
        except Exception:
            modules = []
        try:
            interests: list = json.loads(interests_json) if interests_json else []
        except Exception:
            interests = []

        # Build profile context block for prompts
        profile_ctx = ""
        if career_goal:
            profile_ctx += f"\nStudent's target career goal: {career_goal}"
        if interests:
            profile_ctx += f"\nStudent's interests: {', '.join(interests)}"
        if modules:
            mod_lines = ", ".join(
                f"{m.get('name','')} ({m.get('grade','')})"
                for m in modules if m.get('name')
            )
            if mod_lines:
                profile_ctx += f"\nStudent's enrolled modules with grades: {mod_lines}"

        # 1. ML career prediction & target role
        predicted_role = predict_career_path(text_content)
        msg = ""

        # 2. Multi-role match analysis (LLM) — percentages reflect genuine CV alignment
        role_matches: Optional[List[RoleMatch]] = None
        try:
            ml_hint = f"\nNote: An independent ML classifier has predicted '{predicted_role}' as the primary role — use this as a signal but base your own analysis strictly on the CV text." if predicted_role not in ("Unknown", "Model not trained yet.") else ""
            match_prompt = f"""You are an expert career advisor and technical recruiter. Analyse ONLY the CV text below and identify the top 5 best-fit career roles for this candidate.

IMPORTANT: Your match_percent values MUST reflect the candidate's ACTUAL qualification level based on what is written in the CV — do NOT inflate scores. A candidate who clearly excels in a role may score 85-95%; a partial match should be 50-70%; a weak match 30-50%. Be honest and calibrated.{ml_hint}

Return ONLY a valid JSON object, no markdown:
{{
  "roles": [
    {{
      "role": "exact industry job title",
      "match_percent": <integer 20-97 reflecting genuine CV alignment>,
      "reasons": [
        "specific evidence from the CV: quote a skill/technology/achievement",
        "another specific piece of evidence from the CV"
      ]
    }}
  ]
}}

Rules:
- Exactly 5 roles, ordered highest to lowest match_percent.
- match_percent must be calibrated: reflect what the CV actually demonstrates, not what the candidate hopes for.
- Each reason must quote or directly reference a concrete skill, technology, project, job title, or achievement from the CV. No generic statements.
- Role titles must be real industry job titles.
- Do NOT repeat the same role twice.
- Do NOT invent skills that are not in the CV.

CV Text:
{text_content[:6000]}"""

            raw_match = _groq.chat.completions.create(
                model=_ANALYSIS_MODEL,
                messages=[
                    {"role": "system", "content": _SYS_CAREER},
                    {"role": "user", "content": match_prompt},
                ],
                response_format={"type": "json_object"},
                max_tokens=1000,
                temperature=0.2,
            ).choices[0].message.content or "{}"
            match_data = json.loads(raw_match)
            parsed_roles = []
            for r in match_data.get("roles", [])[:5]:
                if r.get("role") and r.get("match_percent") is not None:
                    parsed_roles.append(RoleMatch(
                        role=r["role"],
                        match_percent=max(0, min(100, int(r["match_percent"]))),
                        reasons=[s.strip() for s in r.get("reasons", []) if s.strip()],
                    ))
            if parsed_roles:
                role_matches = parsed_roles
        except Exception as e:
            print(f"[career] role_match error: {e}")

        # Resolve the best predicted role:
        # If ML model matches the LLM's top role → use ML label (more specific)
        # If ML returned Unknown → fall back to LLM top role
        if predicted_role not in ("Unknown", "Model not trained yet.") and role_matches:
            ml_role_lower = predicted_role.lower()
            # Boost match_percent of the role that matches the ML prediction
            for rm in role_matches:
                if ml_role_lower in rm.role.lower() or rm.role.lower() in ml_role_lower:
                    rm.match_percent = min(100, rm.match_percent + 5)
                    break
            msg = f"CV processed. ML predicted: {predicted_role}"
        elif predicted_role == "Unknown" and role_matches and len(role_matches) > 0:
            predicted_role = role_matches[0].role
            msg = f"CV processed. Role matched via AI: {predicted_role}"
        elif predicted_role == "Unknown":
            predicted_role = "Model not trained yet."
        else:
            msg = f"CV processed. Identified match via ML: {predicted_role}"

        # If user has a career goal, prefer it when no valid role was found
        if predicted_role == "Model not trained yet." and career_goal:
            predicted_role = career_goal
            msg = f"Career goal set to: {career_goal}"
        elif predicted_role == "Model not trained yet.":
            msg = "Keywords extracted, but unable to predict a strong role match."

        # Use career_goal as target role for gap analysis if provided
        target_role = career_goal if career_goal else predicted_role

        # 2. Skill extraction
        prompt = f"""Perform a deep, comprehensive, and professional analysis of the CV below in English.
{profile_ctx}

Produce a high-impact, detailed Markdown report. It should be significantly long (approx. 400-600 words) and follow this exact structure:

# 🏆 Professional Profile & Executive Summary
Provide a deep dive into the candidate's professional identity. What is their unique value proposition? Summarise their trajectory and key achievements in a way that stands out to a top-tier recruiter.

# 🛠️ Skills Roadmap & Technical Depth
Categorise and list their standout technical, soft, and domain skills. For each category, provide a brief sentence on how these skills combine to form a strong toolkit. Be specific about technologies and methodologies.

# 🚀 Career Alignment & Strategic Match
Analyse how well the candidate matches the target/predicted role of "{target_role}". Discuss the synergy between their background and the requirements of this career path.

# 💡 Growth & Upskilling Opportunities
Identify specific areas where the candidate can level up. Suggest strategic directions for their next 6-12 months of development to become a top 1% candidate for this role.

# 🎯 Recruiter's Perspective
Write a final section as if you are a recruiter recommending this candidate. Highlight the 'non-obvious' strengths found in the document.

Important: Use a sophisticated, professional English vocabulary. Use Markdown headings (#), bold text (**), and lists (-) for maximum visual impact.
        
CV Text:
{text_content[:4000]}"""

        try:
            skill_summary = _groq_call(prompt, max_tokens=1200, model=_ANALYSIS_MODEL).strip()
        except Exception as e:
            skill_summary = f"Error during skill analysis: {str(e)}"

        # 3. Skill gap analysis
        skill_gaps = None
        try:
            gap_prompt = f"""You are a career advisor. Analyse the CV below against the target role: "{target_role}" based STRICTLY on the skills and experience demonstrated in the CV. Do NOT invent or assume skills.

Return EXACTLY this format (no extra text, no markdown):

PRESENT_SKILLS: skill1, skill2, skill3, skill4, skill5
MISSING_SKILLS: skill1, skill2, skill3, skill4, skill5, skill6
RECOMMENDATIONS: action1 | action2 | action3 | action4 | action5 | action6

Rules:
- PRESENT_SKILLS: 4-6 key skills clearly found in the CV
- MISSING_SKILLS: 5-8 skills required for "{target_role}" but absent from this CV
- RECOMMENDATIONS: one specific action per missing skill, same order, separated by " | "

CV Text:
{text_content[:4000]}"""

            gap_text = _groq_call(gap_prompt, max_tokens=700, model=_ANALYSIS_MODEL).strip()
            present_skills, missing_skills, recommendations = [], [], []
            for line in gap_text.splitlines():
                line = line.strip()
                if line.startswith("PRESENT_SKILLS:"):
                    present_skills = [s.strip() for s in line.split(":", 1)[1].split(",") if s.strip()]
                elif line.startswith("MISSING_SKILLS:"):
                    missing_skills = [s.strip() for s in line.split(":", 1)[1].split(",") if s.strip()]
                elif line.startswith("RECOMMENDATIONS:"):
                    recommendations = [r.strip() for r in line.split(":", 1)[1].split("|") if r.strip()]
            if missing_skills:
                skill_gaps = SkillGap(
                    present_skills=present_skills,
                    missing_skills=missing_skills,
                    recommendations=recommendations,
                )
        except Exception as e:
            print(f"[career] skill_gap error: {e}")


        # 5. Enhanced skill extraction + gap analysis (structured JSON)
        skill_analysis: Optional[SkillAnalysis] = None
        try:
            analysis_prompt = f"""You are a senior technical recruiter and career coach. Perform a deep, professional skill analysis of the CV below for the target role: "{target_role}" based STRICTLY on the skills and experience demonstrated in the CV. Do NOT invent or assume skills.

Return ONLY a valid JSON object, no markdown:
{{
  "categorized_skills": [
    {{
      "name": "exact skill name",
      "category": "Technical" | "Tools & Frameworks" | "Soft Skills" | "Domain Knowledge",
      "level": "Beginner" | "Intermediate" | "Advanced" | "Expert"
    }}
  ],
  "gap_items": [
    {{
      "skill": "missing skill name",
      "priority": "Critical" | "High" | "Medium" | "Low",
      "why_needed": "One sentence: why this skill is essential for {target_role}",
      "action": "One specific, concrete action to acquire this skill (mention course, project, or practice)",
      "time_estimate": "e.g. 2–3 weeks"
    }}
  ],
  "readiness_score": <integer 0-100>,
  "assessment": "A professional 3-4 sentence assessment. Use bold text for key insights. Summarise the candidate's overall readiness for {target_role}, highlighting their strongest assets and most critical development areas."
}}

Rules for categorized_skills:
- Extract ALL identifiable skills strictly from the CV text — aim for 10-20 skills minimum. Do not infer skills that are not explicitly or strongly implicitly demonstrated.
- Be precise with levels: only mark Expert if explicitly demonstrated with years/achievements.
- Categories: "Technical" = programming, algorithms, CS concepts; "Tools & Frameworks" = specific libraries, platforms, software; "Soft Skills" = communication, leadership; "Domain Knowledge" = industry-specific knowledge.

Rules for gap_items:
- List 6-10 skills required for "{target_role}" that are absent or insufficient in this CV.
- Priority "Critical" = role is nearly impossible without it; "High" = strongly expected; "Medium" = commonly expected; "Low" = nice-to-have.
- action must be specific: name a real course, platform, or project type (e.g. "Complete the FastAPI official tutorial and build a REST API project").
- Order by priority: Critical first, then High, Medium, Low.

Rules for readiness_score:
- 80-100: Highly qualified, minor gaps only.
- 60-79: Solid foundation, some important gaps.
- 40-59: Partial match, several critical gaps.
- 0-39: Significant gaps, major upskilling needed.

CV Text:
{text_content[:5000]}"""

            raw_analysis = _groq.chat.completions.create(
                model=_ANALYSIS_MODEL,
                messages=[
                    {"role": "system", "content": _SYS_CAREER},
                    {"role": "user", "content": analysis_prompt},
                ],
                response_format={"type": "json_object"},
                max_tokens=2048,
                temperature=0.25,
            ).choices[0].message.content or "{}"
            ad = json.loads(raw_analysis)

            parsed_skills = [
                SkillItem(
                    name=sk.get("name", ""),
                    category=sk.get("category", "Technical"),
                    level=sk.get("level", "Intermediate"),
                )
                for sk in ad.get("categorized_skills", [])
                if sk.get("name")
            ]
            parsed_gaps = [
                GapItem(
                    skill=g.get("skill", ""),
                    priority=g.get("priority", "Medium"),
                    why_needed=g.get("why_needed", ""),
                    action=g.get("action", ""),
                    time_estimate=g.get("time_estimate", ""),
                )
                for g in ad.get("gap_items", [])
                if g.get("skill")
            ]
            if parsed_skills or parsed_gaps:
                skill_analysis = SkillAnalysis(
                    categorized_skills=parsed_skills,
                    gap_items=parsed_gaps,
                    readiness_score=max(0, min(100, int(ad.get("readiness_score", 50)))),
                    assessment=ad.get("assessment", ""),
                )
        except Exception as e:
            print(f"[career] skill_analysis error: {e}")

        # Final response with structured summary
        summary_header = (
            f"# 📄 CV Analysis Report: {file.filename}\n\n"
            f"## 📊 Career Overview\n"
            f"- **Target Role:** {target_role}\n"
            f"- **Predicted Match:** {predicted_role}\n"
            f"- **Readiness Score:** {skill_analysis.readiness_score if skill_analysis else '—'}/100\n\n"
            f"--- \n\n"
        )
        final_summary = summary_header + skill_summary + "\n\n---\n*Analysis powered by Vision Career Engine (LLaMA 3.3 70B)*"

        response_data = CareerResponse(
            filename=file.filename,
            skill_summary=final_summary,
            predicted_role=predicted_role,
            message=msg,
            skill_gaps=skill_gaps,
            role_matches=role_matches,
            skill_analysis=skill_analysis,
        )
        active_cv_session = response_data
        return response_data

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing CV: {str(e)}")


@router.post("/interview/questions", response_model=InterviewQuestionsResponse)
async def get_interview_questions(req: InterviewRequest):
    role = req.role or "Software Engineer"
    present = req.present_skills
    missing = req.missing_skills

    prompt = f"""You are an expert technical interviewer. Generate exactly 7 interview questions for a candidate targeting the role: "{role}".

Their present skills: {', '.join(present) if present else 'general'}
Their skill gaps: {', '.join(missing) if missing else 'none identified'}

Return ONLY this exact format, no extra text, no markdown, no numbering:

Q1_QUESTION: <question text>
Q1_CATEGORY: technical
Q1_DIFFICULTY: medium
Q1_HINT: <one sentence hint>

Q2_QUESTION: <question text>
Q2_CATEGORY: behavioral
Q2_DIFFICULTY: easy
Q2_HINT: <one sentence hint>

Q3_QUESTION: <question text>
Q3_CATEGORY: technical
Q3_DIFFICULTY: hard
Q3_HINT: <one sentence hint>

Q4_QUESTION: <question text>
Q4_CATEGORY: situational
Q4_DIFFICULTY: medium
Q4_HINT: <one sentence hint>

Q5_QUESTION: <question text>
Q5_CATEGORY: technical
Q5_DIFFICULTY: medium
Q5_HINT: <one sentence hint>

Q6_QUESTION: <question text>
Q6_CATEGORY: behavioral
Q6_DIFFICULTY: medium
Q6_HINT: <one sentence hint>

Q7_QUESTION: <question text>
Q7_CATEGORY: technical
Q7_DIFFICULTY: hard
Q7_HINT: <one sentence hint>

Rules:
- Base the questions STRICTLY on the candidate's "present skills" (which come directly from their CV). The interview should feel personalized to their actual experience.
- You may ask 1-2 questions related to their "skill gaps" to test their potential for the "{role}", but the majority MUST be about what they already know.
- Make questions specific, practical, and relevant to the role of "{role}".
- Behavioral questions should use the STAR format.
- Hints should be subtle and point them in the right direction without giving away the answer."""

    try:
        text = _groq_call(prompt, max_tokens=1500, temperature=0.5).strip()
        questions = []
        current: dict = {}
        for line in text.splitlines():
            line = line.strip()
            if not line:
                continue
            for i in range(1, 8):
                prefix = f"Q{i}_"
                if line.startswith(f"{prefix}QUESTION:"):
                    if current:
                        questions.append(current)
                    current = {"id": i, "question": line.split(":", 1)[1].strip(), "category": "technical", "difficulty": "medium", "hint": ""}
                elif line.startswith(f"{prefix}CATEGORY:") and current.get("id") == i:
                    current["category"] = line.split(":", 1)[1].strip().lower()
                elif line.startswith(f"{prefix}DIFFICULTY:") and current.get("id") == i:
                    current["difficulty"] = line.split(":", 1)[1].strip().lower()
                elif line.startswith(f"{prefix}HINT:") and current.get("id") == i:
                    current["hint"] = line.split(":", 1)[1].strip()
        if current:
            questions.append(current)

        parsed = [InterviewQuestion(**q) for q in questions if "question" in q and q["question"]]
        difficulty_order = {"easy": 0, "medium": 1, "hard": 2}
        parsed.sort(key=lambda q: difficulty_order.get(q.difficulty, 1))
        for idx, q in enumerate(parsed, start=1):
            q.id = idx
        return InterviewQuestionsResponse(role=role, questions=parsed)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate questions: {str(e)}")


@router.post("/interview/feedback", response_model=FeedbackResponse)
async def get_interview_feedback(req: FeedbackRequest):
    prompt = f"""You are a senior technical interviewer and career coach at a top tech company, evaluating a candidate for the role of "{req.role}".

Interview Question:
{req.question}

Candidate's Answer:
{req.answer}

Return your evaluation using EXACTLY these labels on separate lines (no markdown, no bold, no asterisks):

SCORE: [integer 0-100]
GRADE: [S or A or B or C or D]
STRENGTHS: [strength 1] | [strength 2] | [strength 3]
IMPROVEMENTS: [specific improvement 1] | [specific improvement 2] | [specific improvement 3]
SAMPLE_ANSWER: [A 2-3 sentence model answer that directly answers the question]
OVERALL: [One warm, specific, encouraging sentence]

Grading:
S = 90-100: Exceptional depth, concrete examples, covers all key aspects
A = 75-89: Strong answer, mostly complete, minor gaps
B = 55-74: Adequate but lacks depth or specific examples
C = 35-54: Partial understanding, significant gaps
D = 0-34: Off-topic, incorrect, or too vague to evaluate

Rules:
- STRENGTHS and IMPROVEMENTS must each have exactly 3 items separated by " | "
- Each item must be a specific sentence, not a single word
- Be honest: don't inflate scores for weak answers"""

    try:
        raw = _groq_call(prompt, max_tokens=800, temperature=0.3).strip()

        def clean(line: str) -> str:
            return line.replace("**", "").replace("__", "").strip()

        score, grade = 50, "B"
        strengths: List[str] = []
        improvements: List[str] = []
        sample_answer = ""
        overall = ""

        for raw_line in raw.splitlines():
            line = clean(raw_line)
            if not line:
                continue
            upper = line.upper()
            if upper.startswith("SCORE:"):
                try:
                    score = int(re.search(r'\d+', line.split(":", 1)[1]).group())  # type: ignore
                except Exception:
                    pass
            elif upper.startswith("GRADE:"):
                g = line.split(":", 1)[1].strip().upper()
                if g and g[0] in "SABCD":
                    grade = g[0]
            elif upper.startswith("STRENGTHS:"):
                strengths = [s.strip() for s in line.split(":", 1)[1].split("|") if s.strip()]
            elif upper.startswith("IMPROVEMENTS:"):
                improvements = [s.strip() for s in line.split(":", 1)[1].split("|") if s.strip()]
            elif upper.startswith("SAMPLE_ANSWER:"):
                sample_answer = line.split(":", 1)[1].strip()
            elif upper.startswith("OVERALL:"):
                overall = line.split(":", 1)[1].strip()

        if not overall and not strengths:
            overall = raw[:300]

        return FeedbackResponse(
            score=max(0, min(100, score)),
            grade=grade,
            strengths=strengths,
            improvements=improvements,
            sample_answer=sample_answer,
            overall=overall,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate feedback: {str(e)}")
