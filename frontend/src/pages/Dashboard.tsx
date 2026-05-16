import { useEffect, useState, useRef } from 'react';
import {
  BookOpen, TrendingUp, Target, ArrowRight, Zap,
  User, Sparkles, Layout, ShieldCheck, CheckCircle2,
  Circle, Brain, FileText, CalendarDays, GraduationCap,
  ChevronDown, Users,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { loadProfile } from './Profile/types';
import { loadCareer } from './CareerAdvisor/types';
import { useAuth } from '../context/AuthContext';
import { useCountUp } from '../hooks/useCountUp';
import Typewriter from '../components/Typewriter';
import '../styles/dashboard.css';

// ── FAQ data ─────────────────────────────────────────────────
const FAQ_DATA = [
  { q: 'What exactly is Vision?', a: 'Vision is an AI-powered academic and career platform for students. It combines a Knowledge Engine (PDF analysis, smart study plans, spaced repetition) with a Career Engine (CV analysis, skill extraction, role matching, mock interviews) — all in a single unified workspace.' },
  { q: 'How does the AI career analysis work?', a: 'Upload your CV as a PDF or TXT. Vision runs it through Groq LLaMA 3.3 70B, which extracts skills, evaluates experience levels and identifies gaps. A trained Random Forest ML model cross-validates the role prediction. The full analysis — skills, gaps, role matches, readiness score — completes in under 20 seconds.' },
  { q: 'Is my data secure?', a: "Your profile and CV data are stored locally in your browser and on our encrypted servers. We never sell your personal data to third parties. All AI calls are made server-side — your raw documents don't travel to external providers directly." },
  { q: 'How accurate is the career matching?', a: 'Our ML model achieves ~85% weighted F1 score on role classification. The LLaMA 3.3 70B layer then refines this with contextual reasoning. Match percentages are calibrated conservatively — a 90% match is genuinely strong, not an inflated vanity score.' },
  { q: 'What file formats are supported?', a: 'PDF and plain text (.txt) files are supported for both CV uploads and study material. For best results, use text-based PDFs (not scanned images). Maximum file size is 10 MB per upload.' },
  { q: 'Do I need a credit card to start?', a: 'No. The Starter plan is completely free, no credit card required. The Pro trial is also free for 7 days — you only pay after the trial ends if you choose to continue.' },
  { q: 'Can I use Vision on mobile?', a: 'Vision is fully responsive and works on mobile browsers. For complex tasks like CV upload and detailed analysis, a desktop or tablet experience is recommended for the best workflow.' },
];

const MOCK_GPA_TREND = [
  { semester: 'S1', gpa: 3.2 },
  { semester: 'S2', gpa: 3.5 },
  { semester: 'S3', gpa: 3.4 },
  { semester: 'S4', gpa: 3.8 },
  { semester: 'S5', gpa: 3.9 },
];

const GRADE_COLORS: Record<string, string> = {
  'A+': '#22c55e', 'A': '#22c55e', 'A-': '#4ade80',
  'B+': '#3b82f6', 'B': '#3b82f6', 'B-': '#60a5fa',
  'C+': '#f59e0b', 'C': '#f59e0b', 'C-': '#fbbf24',
  'D': '#6366f1', 'F': '#ef4444',
  'In Progress': '#a855f7',
};

const GRADE_POINTS: Record<string, number> = {
  'A+': 4.0, 'A': 4.0, 'A-': 3.7,
  'B+': 3.3, 'B': 3.0, 'B-': 2.7,
  'C+': 2.3, 'C': 2.0, 'C-': 1.7,
  'D': 1.0, 'F': 0,
};

// ── FAQ Section ───────────────────────────────────────────────
function FAQSection() {
  const [open, setOpen] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const [vis, setVis] = useState(false);

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVis(true); obs.disconnect(); } }, { threshold: 0.05 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <section ref={ref} className="faq-section">
      <div className="faq-bg-glow" />

      <div className={`faq-header ${vis ? 'faq-vis' : ''}`}>
        <div className="pricing-eyebrow" style={{ borderColor: 'rgba(168,85,247,0.3)', background: 'rgba(168,85,247,0.07)', color: '#a855f7' }}>
          <Users size={11} /> FAQ
        </div>
        <h2 className="pricing-title">
          Got <span className="faq-title-grad">questions?</span>
        </h2>
        <p className="pricing-subtitle">Everything you need to know about Vision.</p>
      </div>

      <div className="faq-list">
        {FAQ_DATA.map((item, i) => (
          <div
            key={i}
            className={`faq-item ${open === i ? 'faq-open' : ''} ${vis ? 'faq-item-vis' : ''}`}
            style={{ transitionDelay: `${i * 0.07}s` } as React.CSSProperties}
          >
            <button className="faq-question" onClick={() => setOpen(open === i ? null : i)}>
              <span className="faq-num">0{i + 1}</span>
              <span className="faq-q-text">{item.q}</span>
              <div className={`faq-chevron ${open === i ? 'faq-chevron-open' : ''}`}>
                <ChevronDown size={16} />
              </div>
            </button>
            <AnimatePresence>
              {open === i && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.32, ease: [0.23, 1, 0.32, 1] }}
                  style={{ overflow: 'hidden' }}
                >
                  <p className="faq-answer">{item.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const profile = loadProfile(authUser?.id);
  const career = loadCareer();

  const hasProfile = !!profile.name.trim();
  const firstName = profile.name.split(' ')[0];
  const activeCount = profile.modules.filter(m => m.status === 'active').length;
  const doneCount = profile.modules.filter(m => m.status === 'completed').length;
  const totalCount = profile.modules.length;

  const gradedModules = profile.modules.filter(m => GRADE_POINTS[m.grade] !== undefined);
  const gpa = gradedModules.length > 0
    ? (gradedModules.reduce((s, m) => s + GRADE_POINTS[m.grade], 0) / gradedModules.length).toFixed(2)
    : null;

  const topMatchPct = career?.role_matches?.[0]?.match_percent ?? null;
  const topRole = career?.role_matches?.[0]?.role ?? career?.predicted_role ?? null;

  // Progress circle
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const progressPct = totalCount > 0 ? doneCount / totalCount : 0;
  const strokeDashoffset = circumference - progressPct * circumference;

  // Profile completeness
  const profileFields = [
    { label: 'Name', done: !!profile.name.trim() },
    { label: 'University', done: !!profile.university?.trim() },
    { label: 'Modules', done: profile.modules.length > 0 },
    { label: 'Interests', done: profile.interests?.length > 0 },
    { label: 'Career Goal', done: !!profile.careerGoal?.trim() },
  ];
  const completeness = Math.round(profileFields.filter(f => f.done).length / profileFields.length * 100);

  // Active modules preview (top 4)
  const activeModules = profile.modules.filter(m => m.status === 'active').slice(0, 4);
  const displayModules = activeModules.length ? activeModules : profile.modules.slice(0, 4);

  // Top career role matches (top 3)
  const topRoles = career?.role_matches?.slice(0, 3) ?? [];

  // ── CountUp for hero stats ──
  const { count: cModules, ref: rModules } = useCountUp(totalCount || null);
  const { count: cMatch, ref: rMatch } = useCountUp(topMatchPct);
  const { count: cProfile, ref: rProfile } = useCountUp(completeness);

  // ── Bento card refs ──
  const bentoRef = useRef<HTMLDivElement>(null);
  const tiltedRef = useRef<HTMLElement | null>(null);

  // ── Parallax hero ──
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      if (heroRef.current) {
        heroRef.current.style.transform = `translateY(${window.scrollY * 0.22}px)`;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // ── Bento scroll reveal ──
  useEffect(() => {
    const cards = document.querySelectorAll('.bento-card');
    const observer = new IntersectionObserver(
      entries => entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('bento-visible'); observer.unobserve(e.target); }
      }),
      { threshold: 0.1 }
    );
    cards.forEach(c => observer.observe(c));
    return () => observer.disconnect();
  }, []);

  // ── Bento 3D tilt (event delegation) ──
  useEffect(() => {
    const container = bentoRef.current;
    if (!container) return;

    const onMove = (e: MouseEvent) => {
      const card = (e.target as HTMLElement).closest('.bento-card') as HTMLElement | null;
      if (tiltedRef.current && tiltedRef.current !== card) {
        tiltedRef.current.style.transform = '';
        tiltedRef.current.style.transition = 'transform 0.5s cubic-bezier(0.23,1,0.32,1)';
        tiltedRef.current = null;
      }
      if (!card || !card.classList.contains('bento-visible')) return;
      tiltedRef.current = card;
      const rect = card.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width - 0.5) * 6;
      const y = ((e.clientY - rect.top) / rect.height - 0.5) * 6;
      card.style.transform = `perspective(900px) rotateY(${x}deg) rotateX(${-y}deg) translateY(-5px) translateZ(8px)`;
      card.style.transition = 'transform 0.1s ease';
    };

    const onLeave = () => {
      if (tiltedRef.current) {
        tiltedRef.current.style.transform = '';
        tiltedRef.current.style.transition = 'transform 0.55s cubic-bezier(0.23,1,0.32,1)';
        tiltedRef.current = null;
      }
    };

    container.addEventListener('mousemove', onMove);
    container.addEventListener('mouseleave', onLeave);
    return () => {
      container.removeEventListener('mousemove', onMove);
      container.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <div className="dashboard-page">

      {/* ── Hero ── */}
      <div className="dashboard-hero" ref={heroRef} style={{ willChange: 'transform' }}>


        <h1 className="dashboard-title" style={{ fontFamily: hasProfile ? "'Caveat', cursive" : "inherit", textTransform: hasProfile ? 'none' : 'uppercase', letterSpacing: hasProfile ? '0' : '-4px' }}>
          {hasProfile ? `Hello, ${firstName}` : 'Vision Hub'}
        </h1>

        <p className="dashboard-subtitle">
          {hasProfile
            ? `Tracking your academic journey at ${profile.university || 'your university'} — everything you need, in one place.`
            : (
              <Typewriter
                words={[
                  'Your AI-powered academic companion.',
                  'Analyse your CV. Find your career path.',
                  'Upload PDFs. Generate smart study plans.',
                  'Complete your profile to unlock Vision.',
                ]}
              />
            )}
        </p>

        {/* Quick stats row */}
        <div className="hero-stats-row">
          <div className="hero-stat">
            <span ref={rModules} className="hero-stat-val">
              {totalCount ? cModules ?? totalCount : '—'}
            </span>
            <span className="hero-stat-label">Modules</span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-val" style={{ color: gpa ? '#22c55e' : undefined }}>{gpa || '—'}</span>
            <span className="hero-stat-label">Current GPA</span>
          </div>
          <div className="hero-stat">
            <span ref={rMatch} className="hero-stat-val" style={{ color: topMatchPct ? '#a855f7' : undefined }}>
              {topMatchPct ? `${cMatch ?? topMatchPct}%` : '—'}
            </span>
            <span className="hero-stat-label">Career Match</span>
          </div>
          <div className="hero-stat">
            <span ref={rProfile} className="hero-stat-val" style={{ color: '#3b82f6' }}>
              {cProfile ?? completeness}%
            </span>
            <span className="hero-stat-label">Profile Done</span>
          </div>
        </div>
      </div>

      {/* ── Bento Grid ── */}
      <div className="dashboard-bento" ref={bentoRef}>

        {/* ─ Study Portfolio (main, 8×2) ─ */}
        <div className="bento-card bento-card-main glow-border" style={{ transitionDelay: '0.05s' }} onClick={() => navigate('/profile')}>
          <div className="glow-overlay" style={{ '--glow-color': 'rgba(99,102,241,0.12)' } as any} />

          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div className="bento-icon-wrap" style={{ background: 'rgba(99,102,241,0.1)', color: 'var(--orange)', marginBottom: 0 }}>
                <BookOpen size={20} />
              </div>
              <div>
                <h3 className="bento-title" style={{ marginBottom: 0 }}>Study Portfolio</h3>
                <p className="bento-sub" style={{ fontSize: '0.75rem' }}>Academic modules & grades</p>
              </div>
            </div>
            {/* Circle progress */}
            <div className="circle-progress">
              <svg className="circle-svg" width="110" height="110">
                <circle className="circle-bg" cx="55" cy="55" r={radius} />
                <circle
                  className="circle-fill"
                  cx="55" cy="55" r={radius}
                  style={{ strokeDasharray: circumference, strokeDashoffset }}
                />
              </svg>
              <div className="circle-text">
                <span style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--white)', fontFamily: "'Space Grotesk', sans-serif" }}>
                  {Math.round(progressPct * 100)}%
                </span>
                <span style={{ fontSize: '0.58rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.08em' }}>Done</span>
              </div>
            </div>
          </div>

          {/* Stat pills */}
          <div className="bento-stat-pills">
            <div className="bento-stat-pill" style={{ background: 'rgba(99,102,241,0.1)', color: 'var(--orange)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <span style={{ fontWeight: 900, fontSize: '0.85rem', fontFamily: "'Space Grotesk', sans-serif" }}>{totalCount}</span>
              <span style={{ fontSize: '0.68rem' }}>Total</span>
            </div>
            <div className="bento-stat-pill" style={{ background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: '1px solid rgba(59,130,246,0.2)' }}>
              <span style={{ fontWeight: 900, fontSize: '0.85rem', fontFamily: "'Space Grotesk', sans-serif" }}>{activeCount}</span>
              <span style={{ fontSize: '0.68rem' }}>Active</span>
            </div>
            <div className="bento-stat-pill" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.2)' }}>
              <span style={{ fontWeight: 900, fontSize: '0.85rem', fontFamily: "'Space Grotesk', sans-serif" }}>{doneCount}</span>
              <span style={{ fontSize: '0.68rem' }}>Completed</span>
            </div>
            {gpa && (
              <div className="bento-stat-pill" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.2)', marginLeft: 'auto' }}>
                <GraduationCap size={12} />
                <span style={{ fontWeight: 900, fontSize: '0.85rem', fontFamily: "'Space Grotesk', sans-serif" }}>GPA {gpa}</span>
              </div>
            )}
          </div>

          <div className="bento-divider" />

          {/* Module list */}
          {displayModules.length > 0 ? (
            <div className="bento-module-list">
              {displayModules.map((m, i) => (
                <div key={i} className="bento-module-row">
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: GRADE_COLORS[m.grade] ?? 'var(--text-muted)', flexShrink: 0 }} />
                  <span className="bento-module-name">{m.name || m.code || 'Unnamed Module'}</span>
                  {m.grade && (
                    <span className="bento-module-grade" style={{ background: `${GRADE_COLORS[m.grade] ?? '#888'}18`, color: GRADE_COLORS[m.grade] ?? '#888' }}>
                      {m.grade}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', flex: 1, display: 'flex', alignItems: 'center' }}>
              No modules yet — add them in your profile.
            </p>
          )}

          <button className="bento-btn" style={{ '--btn-hover-bg': 'var(--orange)' } as any}>
            View Portfolio <ArrowRight size={14} />
          </button>
        </div>

        {/* ─ Career Engine (side, 4×2) ─ */}
        <div className="bento-card bento-card-side" style={{ transitionDelay: '0.15s' }} onClick={() => navigate('/career')}>
          <div className="glow-overlay" style={{ '--glow-color': 'rgba(168,85,247,0.14)' } as any} />

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <div className="bento-icon-wrap" style={{ background: 'rgba(168,85,247,0.1)', color: '#a855f7', marginBottom: 0 }}>
              <Target size={20} />
            </div>
            <div>
              <h3 className="bento-title" style={{ fontFamily: "'Montserrat', sans-serif", marginBottom: 0 }}>Career Engine</h3>
              <p className="bento-sub" style={{ fontSize: '0.72rem' }}>AI role matching</p>
            </div>
          </div>

          {career && topRole ? (
            <>
              {/* Top role highlight */}
              <div style={{ padding: '10px 13px', background: 'rgba(168,85,247,0.07)', border: '1px solid rgba(168,85,247,0.18)', borderRadius: '12px', marginBottom: '12px' }}>
                <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#a855f7', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '4px' }}>Top Match</div>
                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--white)', fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1.2 }}>{topRole}</div>
                {topMatchPct && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
                    <div style={{ flex: 1, height: '4px', borderRadius: '99px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${topMatchPct}%`, background: 'linear-gradient(90deg, #a855f7, #d946ef)', borderRadius: '99px' }} />
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#a855f7', fontFamily: "'Space Grotesk', sans-serif" }}>{topMatchPct}%</span>
                  </div>
                )}
              </div>

              {/* Other role matches */}
              {topRoles.length > 1 && (
                <div className="career-mini-roles">
                  {topRoles.slice(1).map((r, i) => (
                    <div key={i} className="career-mini-role-row">
                      <div className="career-mini-role-label">
                        <span className="career-mini-role-name">{r.role}</span>
                        <span className="career-mini-role-pct" style={{ color: '#a855f7' }}>{r.match_percent}%</span>
                      </div>
                      <div className="career-mini-bar-bg">
                        <div className="career-mini-bar-fill" style={{ width: `${r.match_percent}%`, background: `rgba(168,85,247,${0.4 + i * 0.1})` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px', justifyContent: 'center' }}>
              {['Upload your CV or resume', 'AI analyses your skills instantly', 'Get matched to 5 top career roles'].map((t, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '9px', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#a855f7', flexShrink: 0 }} />
                  {t}
                </div>
              ))}
            </div>
          )}

          <button className="bento-btn" style={{ '--btn-hover-bg': '#a855f7' } as any}>
            Open Engine <ArrowRight size={14} />
          </button>
        </div>

        {/* ─ Knowledge Engine (bottom-1, 4×1) ─ */}
        <div className="bento-card bento-card-bottom-1" style={{ transitionDelay: '0.25s' }} onClick={() => navigate('/study')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <div className="bento-icon-wrap" style={{ background: 'rgba(59,130,246,0.1)', color: '#3b82f6', marginBottom: 0, width: '36px', height: '36px' }}>
              <Brain size={17} />
            </div>
            <div>
              <h3 className="bento-title" style={{ fontSize: '1rem', marginBottom: 0, fontFamily: "'Montserrat', sans-serif" }}>Knowledge Engine</h3>
              <p className="bento-sub" style={{ fontSize: '0.7rem' }}>AI analysis & study plans</p>
            </div>
          </div>

          <div className="bento-feature-list">
            {[
              { icon: <FileText size={11} />, text: 'PDF extraction & summaries' },
              { icon: <CalendarDays size={11} />, text: 'Spaced repetition planner' },
              { icon: <Sparkles size={11} />, text: 'AI-powered key insights' },
            ].map((f, i) => (
              <div key={i} className="bento-feature-item">
                <div className="bento-feature-dot" style={{ background: '#3b82f6' }} />
                <span style={{ color: '#3b82f6', flexShrink: 0 }}>{f.icon}</span>
                {f.text}
              </div>
            ))}
          </div>

          <button className="bento-btn" style={{ fontSize: '0.72rem', padding: '7px 13px', '--btn-hover-bg': '#3b82f6' } as any}>
            Start Studying <ArrowRight size={12} />
          </button>
        </div>

        {/* ─ Academic Performance (bottom-2, 5×1) ─ */}
        <div className="bento-card bento-card-bottom-2" style={{ transitionDelay: '0.3s' }} onClick={() => navigate('/profile')}>
          <div className="glow-overlay" style={{ '--glow-color': 'rgba(34,197,94,0.06)' } as any} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <div>
              <h3 className="bento-title" style={{ fontSize: '1rem', marginBottom: '1px' }}>Academic Trend</h3>
              <p className="bento-sub" style={{ fontSize: '0.72rem' }}>
                GPA: <span style={{ color: '#22c55e', fontWeight: 800 }}>{gpa || '—'}</span>
                {gpa && <span style={{ color: 'var(--text-muted)', marginLeft: '6px' }}>· Best: {Math.max(...MOCK_GPA_TREND.map(d => d.gpa)).toFixed(2)}</span>}
              </p>
            </div>
            <div className="bento-icon-wrap" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', marginBottom: 0, width: '34px', height: '34px' }}>
              <TrendingUp size={16} />
            </div>
          </div>

          <div style={{ width: '100%', flex: 1, minHeight: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MOCK_GPA_TREND} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gpaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="semester" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b' }} dy={6} />
                <YAxis hide domain={[2.8, 4.1]} />
                <Tooltip
                  contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', fontSize: '11px' }}
                  itemStyle={{ color: '#22c55e' }}
                  cursor={{ stroke: 'rgba(255,255,255,0.05)' }}
                />
                <Area type="monotone" dataKey="gpa" stroke="#22c55e" strokeWidth={2} fillOpacity={1} fill="url(#gpaGrad)" dot={{ r: 3, fill: '#22c55e', strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ─ Profile Center (bottom-3, 3×1) ─ */}
        <div className="bento-card bento-card-bottom-3" style={{ transitionDelay: '0.35s' }} onClick={() => navigate('/profile')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <div className="bento-icon-wrap" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--white)', marginBottom: 0, width: '34px', height: '34px' }}>
              <User size={16} />
            </div>
            <div>
              <h3 className="bento-title" style={{ fontSize: '0.95rem', marginBottom: 0 }}>Profile Center</h3>
              <p className="bento-sub" style={{ fontSize: '0.68rem' }}>{completeness}% complete</p>
            </div>
          </div>

          {/* Completeness bar */}
          <div style={{ height: '4px', borderRadius: '99px', background: 'rgba(255,255,255,0.07)', overflow: 'hidden', marginBottom: '10px' }}>
            <div style={{ height: '100%', width: `${completeness}%`, background: `linear-gradient(90deg, #6366f1, #a855f7)`, borderRadius: '99px', transition: 'width 1s ease' }} />
          </div>

          <div className="profile-completeness">
            {profileFields.map((f, i) => (
              <div key={i} className="profile-check-row">
                {f.done
                  ? <CheckCircle2 size={11} color="#22c55e" style={{ flexShrink: 0 }} />
                  : <Circle size={11} color="#475569" style={{ flexShrink: 0 }} />}
                <span style={{ color: f.done ? 'var(--text-main)' : '#475569' }}>{f.label}</span>
              </div>
            ))}
          </div>

          <button className="bento-btn" style={{ fontSize: '0.7rem', padding: '6px 12px' }}>
            Edit Profile <ArrowRight size={11} />
          </button>
        </div>

      </div>

      {/* ── Trust Banner ── */}
      <div className="trust-banner">
        <div className="trust-item"><ShieldCheck size={16} color="#22c55e" /> Privacy Protected</div>
        <div className="trust-divider" />
        <div className="trust-item"><Zap size={16} color="var(--orange)" /> Real-time AI</div>
        <div className="trust-divider" />
        <div className="trust-item"><Layout size={16} color="#3b82f6" /> Unified Experience</div>
        <div className="trust-divider" />
        <div className="trust-item"><Brain size={16} color="#a855f7" /> Groq LLaMA 3.3</div>
      </div>

      <FAQSection />

    </div>
  );
}

