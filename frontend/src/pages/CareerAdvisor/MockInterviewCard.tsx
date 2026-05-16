import { useState } from 'react';
import {
  Mic, ChevronDown, ChevronUp, MessageSquare, Loader2,
  Play, ChevronRight, ChevronLeft, Lightbulb, Star,
  ThumbsUp, TrendingUp, AlertCircle, BookOpen, RotateCcw
} from 'lucide-react';
import { CareerResult, InterviewQuestion, InterviewFeedback } from './types';

interface Props { result: CareerResult | null; }

type Phase = 'idle' | 'loading-questions' | 'active' | 'loading-feedback' | 'done';

const CATEGORY_COLOR: Record<string, string> = {
  technical: '#3b82f6',
  behavioral: '#a855f7',
  situational: '#f59e0b',
};

const DIFFICULTY_COLOR: Record<string, string> = {
  easy: '#22c55e',
  medium: '#f59e0b',
  hard: '#ef4444',
};

const GRADE_COLOR: Record<string, string> = {
  S: '#a855f7',
  A: '#22c55e',
  B: '#3b82f6',
  C: '#f59e0b',
  D: '#ef4444',
};

export default function MockInterviewCard({ result }: Props) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [feedbacks, setFeedbacks] = useState<(InterviewFeedback | null)[]>([]);
  const [loadingFeedbackIdx, setLoadingFeedbackIdx] = useState<number | null>(null);
  const [error, setError] = useState('');

  const hasResult = !!result;
  const currentQ = questions[currentIdx];
  const currentAnswer = answers[currentIdx] ?? '';
  const currentFeedback = feedbacks[currentIdx];
  const completedCount = feedbacks.filter(Boolean).length;
  const avgScore = completedCount > 0
    ? Math.round(feedbacks.filter(Boolean).reduce((s, f) => s + f!.score, 0) / completedCount)
    : 0;

  function updateAnswer(val: string) {
    setAnswers(prev => { const a = [...prev]; a[currentIdx] = val; return a; });
  }

  function goTo(idx: number) {
    if (idx < 0 || idx >= questions.length) return;
    setCurrentIdx(idx);
    setShowHint(false);
    setError('');
  }

  async function startInterview() {
    setPhase('loading-questions');
    setError('');
    try {
      const res = await fetch('http://localhost:8000/api/career/interview/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: result!.predicted_role,
          present_skills: result!.skill_gaps?.present_skills ?? [],
          missing_skills: result!.skill_gaps?.missing_skills ?? [],
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setQuestions(data.questions);
      setAnswers(new Array(data.questions.length).fill(''));
      setFeedbacks(new Array(data.questions.length).fill(null));
      setCurrentIdx(0);
      setShowHint(false);
      setPhase('active');
    } catch (e: any) {
      setError(`Failed to load questions: ${e.message}`);
      setPhase('idle');
    }
  }

  async function submitAnswer() {
    if (!currentAnswer.trim() || !currentQ) return;
    setLoadingFeedbackIdx(currentIdx);
    setError('');
    try {
      const res = await fetch('http://localhost:8000/api/career/interview/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: currentQ.question,
          answer: currentAnswer.trim(),
          role: result!.predicted_role,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const fb: InterviewFeedback = await res.json();
      setFeedbacks(prev => { const f = [...prev]; f[currentIdx] = fb; return f; });
    } catch (e: any) {
      setError(`Failed to get feedback: ${e.message}`);
    } finally {
      setLoadingFeedbackIdx(null);
    }
  }

  function reset() {
    setPhase('idle');
    setQuestions([]);
    setAnswers([]);
    setFeedbacks([]);
    setCurrentIdx(0);
    setShowHint(false);
    setError('');
    setLoadingFeedbackIdx(null);
  }

  // Group questions by difficulty for the overview dots
  const difficultyGroups = questions.reduce<Record<string, number[]>>((acc, q, i) => {
    (acc[q.difficulty] ??= []).push(i);
    return acc;
  }, {});

  const isLoadingThis = loadingFeedbackIdx === currentIdx;

  return (
    <div className="study-row-card">
      {/* ── Header ── */}
      <div className="row-card-header" onClick={() => setOpen(!open)} style={{ cursor: 'pointer' }}>
        <div className="feature-card-icon green-glow-icon"><Mic size={20} /></div>
        <div style={{ flex: 1 }}>
          <h3 className="feature-card-title">AI Mock Interview Simulator</h3>
          <p className="feature-card-subtitle">Role-specific questions with instant AI feedback</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {phase === 'done' && <span className="feature-badge green-badge">Completed</span>}
          {phase === 'active' && questions.length > 0 && (
            <span className="feature-badge green-badge">{completedCount}/{questions.length} done</span>
          )}
          {hasResult && phase === 'idle' && <span className="feature-badge green-badge">Ready</span>}
        </div>
      </div>

      {open && (
        <div className="row-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* ── No CV ── */}
          {!hasResult && (
            <div className="career-placeholder">
              <MessageSquare size={32} className="career-placeholder-icon" />
              <p>Upload your CV first — we'll tailor interview questions to your exact role and skill gaps.</p>
            </div>
          )}

          {/* ── Idle ── */}
          {hasResult && phase === 'idle' && (
            <div style={{ padding: '20px', background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.15)', borderRadius: '14px' }}>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.7, fontSize: '0.9rem', marginBottom: '16px' }}>
                Practice a realistic mock interview tailored for&nbsp;
                <strong style={{ color: '#22c55e' }}>{result!.predicted_role}</strong>.
                7 questions across <span style={{ color: DIFFICULTY_COLOR.easy }}>easy</span>,&nbsp;
                <span style={{ color: DIFFICULTY_COLOR.medium }}>medium</span> and&nbsp;
                <span style={{ color: DIFFICULTY_COLOR.hard }}>hard</span> difficulty — AI scores each answer instantly.
              </p>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
                {['7 Questions', 'Easy → Hard', 'AI Scoring', 'Sample Answers'].map(tag => (
                  <span key={tag} style={{ padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600, background: 'rgba(34,197,94,0.1)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.25)' }}>{tag}</span>
                ))}
              </div>
              {error && (
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#f87171', fontSize: '0.84rem', marginBottom: '12px' }}>
                  <AlertCircle size={14} /> {error}
                </div>
              )}
              <button className="btn career-interview-btn" onClick={startInterview}>
                <Play size={16} /> Start Interview <ChevronRight size={16} />
              </button>
            </div>
          )}

          {/* ── Loading questions ── */}
          {phase === 'loading-questions' && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', padding: '40px 24px' }}>
              <Loader2 size={36} style={{ color: '#22c55e', animation: 'spin 1s linear infinite' }} />
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Generating your personalised interview questions...</p>
            </div>
          )}

          {/* ── Active interview ── */}
          {phase === 'active' && currentQ && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

              {/* Difficulty legend + progress dots */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {/* Difficulty group labels */}
                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                  {(['easy', 'medium', 'hard'] as const).filter(d => difficultyGroups[d]?.length).map(d => (
                    <div key={d} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: DIFFICULTY_COLOR[d], textTransform: 'capitalize', fontFamily: "'Space Grotesk', sans-serif" }}>{d}</span>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {difficultyGroups[d].map(i => (
                          <div
                            key={i}
                            onClick={() => goTo(i)}
                            title={`Q${i + 1}`}
                            style={{
                              width: '22px', height: '22px', borderRadius: '6px',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: '0.65rem', fontWeight: 800,
                              cursor: 'pointer', transition: 'all 0.2s',
                              fontFamily: "'Space Grotesk', sans-serif",
                              background: feedbacks[i]
                                ? `${DIFFICULTY_COLOR[d]}33`
                                : i === currentIdx
                                  ? `${DIFFICULTY_COLOR[d]}22`
                                  : 'rgba(255,255,255,0.04)',
                              border: `1.5px solid ${i === currentIdx
                                ? DIFFICULTY_COLOR[d]
                                : feedbacks[i]
                                  ? `${DIFFICULTY_COLOR[d]}66`
                                  : 'rgba(255,255,255,0.08)'}`,
                              color: feedbacks[i]
                                ? DIFFICULTY_COLOR[d]
                                : i === currentIdx
                                  ? DIFFICULTY_COLOR[d]
                                  : 'var(--text-muted)',
                              boxShadow: i === currentIdx ? `0 0 8px ${DIFFICULTY_COLOR[d]}55` : 'none',
                            }}
                          >
                            {i + 1}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Progress bar */}
                <div style={{ height: '3px', borderRadius: '3px', background: 'rgba(255,255,255,0.06)' }}>
                  <div style={{ height: '100%', borderRadius: '3px', background: 'linear-gradient(90deg,#22c55e,#16a34a)', width: `${(completedCount / questions.length) * 100}%`, transition: 'width 0.4s' }} />
                </div>
              </div>

              {/* Question card */}
              <div style={{ padding: '20px', background: 'rgba(255,255,255,0.03)', border: `1px solid ${DIFFICULTY_COLOR[currentQ.difficulty]}33`, borderRadius: '14px' }}>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '14px', flexWrap: 'wrap' }}>
                  <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 700, background: `${DIFFICULTY_COLOR[currentQ.difficulty]}22`, color: DIFFICULTY_COLOR[currentQ.difficulty], border: `1px solid ${DIFFICULTY_COLOR[currentQ.difficulty]}44`, textTransform: 'capitalize' }}>
                    {currentQ.difficulty}
                  </span>
                  <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 700, background: `${CATEGORY_COLOR[currentQ.category]}22`, color: CATEGORY_COLOR[currentQ.category], border: `1px solid ${CATEGORY_COLOR[currentQ.category]}44`, textTransform: 'capitalize' }}>
                    {currentQ.category}
                  </span>
                  <span style={{ marginLeft: 'auto', fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600 }}>
                    Q{currentIdx + 1} / {questions.length}
                  </span>
                </div>
                <p style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--white)', lineHeight: 1.6, fontFamily: "'Space Grotesk', sans-serif", margin: 0 }}>
                  {currentQ.question}
                </p>

                {/* Hint */}
                <div style={{ marginTop: '14px' }}>
                  <button
                    onClick={() => setShowHint(!showHint)}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', color: '#f59e0b', fontSize: '0.78rem', fontWeight: 600, padding: 0 }}
                  >
                    <Lightbulb size={13} /> {showHint ? 'Hide hint' : 'Show hint'}
                  </button>
                  {showHint && (
                    <p style={{ marginTop: '8px', fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.6, padding: '10px 14px', background: 'rgba(245,158,11,0.06)', borderRadius: '8px', border: '1px solid rgba(245,158,11,0.15)' }}>
                      {currentQ.hint}
                    </p>
                  )}
                </div>
              </div>

              {/* Answer textarea */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>Your Answer</label>
                <textarea
                  value={currentAnswer}
                  onChange={e => updateAnswer(e.target.value)}
                  placeholder="Type your answer here..."
                  rows={5}
                  disabled={isLoadingThis}
                  style={{
                    width: '100%', padding: '14px 16px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px',
                    color: 'var(--white)', fontSize: '0.9rem', lineHeight: 1.65,
                    resize: 'vertical', fontFamily: 'inherit', outline: 'none',
                    boxSizing: 'border-box', transition: 'border-color 0.2s',
                    opacity: isLoadingThis ? 0.5 : 1,
                  }}
                  onFocus={e => e.target.style.borderColor = `${DIFFICULTY_COLOR[currentQ.difficulty]}66`}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{currentAnswer.length} characters</span>
                  <button
                    className="btn career-interview-btn"
                    onClick={submitAnswer}
                    disabled={!currentAnswer.trim() || isLoadingThis}
                    style={{ opacity: currentAnswer.trim() && !isLoadingThis ? 1 : 0.4, cursor: currentAnswer.trim() && !isLoadingThis ? 'pointer' : 'not-allowed', padding: '10px 20px' }}
                  >
                    {isLoadingThis
                      ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Analysing...</>
                      : currentFeedback
                        ? <>Re-evaluate <ChevronRight size={15} /></>
                        : <>Get AI Feedback <ChevronRight size={15} /></>}
                  </button>
                </div>
              </div>

              {/* Feedback panel */}
              {currentFeedback && !isLoadingThis && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {/* Score */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '16px 18px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '14px', flexWrap: 'wrap' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: `${GRADE_COLOR[currentFeedback.grade] ?? '#22c55e'}1a`, border: `2px solid ${GRADE_COLOR[currentFeedback.grade] ?? '#22c55e'}`, flexShrink: 0 }}>
                      <span style={{ fontSize: '1.4rem', fontWeight: 800, color: GRADE_COLOR[currentFeedback.grade] ?? '#22c55e', fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1 }}>{currentFeedback.grade}</span>
                    </div>
                    <div style={{ flex: 1, minWidth: '120px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Score</span>
                        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: GRADE_COLOR[currentFeedback.grade] ?? '#22c55e' }}>{currentFeedback.score}/100</span>
                      </div>
                      <div style={{ height: '5px', borderRadius: '5px', background: 'rgba(255,255,255,0.06)' }}>
                        <div style={{ height: '100%', borderRadius: '5px', background: GRADE_COLOR[currentFeedback.grade] ?? '#22c55e', width: `${currentFeedback.score}%`, transition: 'width 0.6s ease' }} />
                      </div>
                    </div>
                    <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)', lineHeight: 1.5, flex: 2, minWidth: '180px' }}>{currentFeedback.overall}</p>
                  </div>

                  {/* Strengths */}
                  {currentFeedback.strengths.length > 0 && (
                    <div style={{ padding: '12px 16px', background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.15)', borderRadius: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <ThumbsUp size={13} color="#22c55e" />
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#22c55e', fontFamily: "'Space Grotesk', sans-serif" }}>Strengths</span>
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        {currentFeedback.strengths.map((s, i) => <li key={i} style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{s}</li>)}
                      </ul>
                    </div>
                  )}

                  {/* Improvements */}
                  {currentFeedback.improvements.length > 0 && (
                    <div style={{ padding: '12px 16px', background: 'rgba(239,68,68,0.04)', border: '1px solid rgba(239,68,68,0.12)', borderRadius: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <TrendingUp size={13} color="#f87171" />
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#f87171', fontFamily: "'Space Grotesk', sans-serif" }}>Areas to Improve</span>
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        {currentFeedback.improvements.map((s, i) => <li key={i} style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{s}</li>)}
                      </ul>
                    </div>
                  )}

                  {/* Sample answer */}
                  {currentFeedback.sample_answer && (
                    <div style={{ padding: '12px 16px', background: 'rgba(59,130,246,0.05)', border: '1px solid rgba(59,130,246,0.15)', borderRadius: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <BookOpen size={13} color="#60a5fa" />
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#60a5fa', fontFamily: "'Space Grotesk', sans-serif" }}>Sample Answer</span>
                      </div>
                      <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)', lineHeight: 1.65, margin: 0 }}>{currentFeedback.sample_answer}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Error */}
              {error && (
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#f87171', fontSize: '0.83rem', padding: '10px 14px', background: 'rgba(239,68,68,0.06)', borderRadius: '10px', border: '1px solid rgba(239,68,68,0.15)' }}>
                  <AlertCircle size={14} style={{ flexShrink: 0 }} /> {error}
                </div>
              )}

              {/* ── Navigation arrows ── */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.06)', marginTop: '4px' }}>
                <button
                  onClick={() => goTo(currentIdx - 1)}
                  disabled={currentIdx === 0}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    background: currentIdx === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px',
                    padding: '9px 16px', color: currentIdx === 0 ? 'rgba(255,255,255,0.2)' : 'var(--text-muted)',
                    cursor: currentIdx === 0 ? 'not-allowed' : 'pointer',
                    fontSize: '0.84rem', fontWeight: 600, transition: 'all 0.2s',
                  }}
                  onMouseEnter={e => { if (currentIdx > 0) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                >
                  <ChevronLeft size={15} />
                  {currentIdx > 0 ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      Q{currentIdx}
                      <span style={{ padding: '1px 6px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 700, background: `${DIFFICULTY_COLOR[questions[currentIdx - 1]?.difficulty]}22`, color: DIFFICULTY_COLOR[questions[currentIdx - 1]?.difficulty], textTransform: 'capitalize' }}>
                        {questions[currentIdx - 1]?.difficulty}
                      </span>
                    </span>
                  ) : 'Prev'}
                </button>

                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600 }}>
                  {completedCount} / {questions.length} answered
                </span>

                {currentIdx < questions.length - 1 ? (
                  <button
                    onClick={() => goTo(currentIdx + 1)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: '10px', padding: '9px 16px', color: 'var(--text-muted)',
                      cursor: 'pointer', fontSize: '0.84rem', fontWeight: 600, transition: 'all 0.2s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      Q{currentIdx + 2}
                      <span style={{ padding: '1px 6px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 700, background: `${DIFFICULTY_COLOR[questions[currentIdx + 1]?.difficulty]}22`, color: DIFFICULTY_COLOR[questions[currentIdx + 1]?.difficulty], textTransform: 'capitalize' }}>
                        {questions[currentIdx + 1]?.difficulty}
                      </span>
                    </span>
                    <ChevronRight size={15} />
                  </button>
                ) : (
                  <button
                    onClick={() => setPhase('done')}
                    className="btn career-interview-btn"
                    style={{ padding: '9px 16px' }}
                  >
                    <Star size={14} /> Finish
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ── Done screen ── */}
          {phase === 'done' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ textAlign: 'center', padding: '28px 24px', background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.15)', borderRadius: '14px' }}>
                <div style={{ fontSize: '2.6rem', marginBottom: '8px' }}>🎉</div>
                <h4 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--white)', fontFamily: "'Space Grotesk', sans-serif", marginBottom: '6px' }}>Interview Complete!</h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  {completedCount} of {questions.length} questions answered for&nbsp;
                  <strong style={{ color: '#22c55e' }}>{result!.predicted_role}</strong>
                </p>
                {completedCount > 0 && (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', marginTop: '18px', padding: '12px 24px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <Star size={18} color="#f59e0b" fill="#f59e0b" />
                    <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f59e0b', fontFamily: "'Space Grotesk', sans-serif" }}>{avgScore}</span>
                    <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>/ 100 avg</span>
                  </div>
                )}
              </div>

              {/* Per-question summary */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {questions.map((q, i) => {
                  const fb = feedbacks[i];
                  return (
                    <div
                      key={i}
                      onClick={() => { setPhase('active'); setCurrentIdx(i); }}
                      style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '11px 14px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '10px', cursor: 'pointer', transition: 'border-color 0.2s' }}
                      onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)')}
                      onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)')}
                    >
                      <span style={{ padding: '2px 7px', borderRadius: '6px', fontSize: '0.68rem', fontWeight: 700, background: `${DIFFICULTY_COLOR[q.difficulty]}22`, color: DIFFICULTY_COLOR[q.difficulty], flexShrink: 0, textTransform: 'capitalize' }}>{q.difficulty}</span>
                      <p style={{ flex: 1, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.4, margin: 0 }}>{q.question.length > 75 ? q.question.slice(0, 75) + '…' : q.question}</p>
                      {fb ? (
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: GRADE_COLOR[fb.grade] ?? '#22c55e', whiteSpace: 'nowrap', flexShrink: 0 }}>{fb.grade} · {fb.score}</span>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.2)', whiteSpace: 'nowrap', flexShrink: 0 }}>—</span>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                onClick={reset}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.88rem', fontWeight: 600, transition: 'all 0.2s' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(34,197,94,0.3)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)')}
              >
                <RotateCcw size={15} /> Try Again
              </button>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
