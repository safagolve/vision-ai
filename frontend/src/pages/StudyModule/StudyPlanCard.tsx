import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Calendar, Sparkles, ChevronRight, ArrowLeft, CalendarDays, Timer,
  CheckCircle2, LayoutList, Wand2, ExternalLink, CalendarPlus,
  StickyNote, ListTodo, Lightbulb, Trash2, Check, X,
  ChevronDown, ChevronUp, Printer, FileText, Loader2,
} from 'lucide-react';
import { useStudy } from '../../StudyContext';
import { useAuth } from '../../context/AuthContext';
import { loadProfile } from '../Profile/types';
import { ALL_STYLES, DURATION_PRESETS, SCHEDULE, StudyStyleId } from './constants';

// ── Plan types ───────────────────────────────────────────
interface PlanSession {
  session: number;
  day_label: string;
  day_number: number;
  color: string;
  topic: string;
  focus: string;
  learning_objectives: string[];
  activities: string[];
  duration_hint: string;
}
interface GeneratedPlan {
  overview: string;
  sessions: PlanSession[];
  doc_count: number;
  total_days?: number;
}

// ── Types ────────────────────────────────────────────────
interface Todo {
  id: string;
  text: string;
  done: boolean;
  priority: 'high' | 'medium' | 'low';
  section: 'general' | 'crucials';
}

// ── Constants ────────────────────────────────────────────
const API_BASE = 'http://localhost:8000';
const DAY_OFFSETS = [0, 2, 6, 13, 29];

const STUDY_TIPS = [
  { tip: 'Active recall: test yourself instead of re-reading notes.', cat: 'Memory', color: '#f59e0b' },
  { tip: 'Pomodoro: 25 min focus → 5 min break → repeat.', cat: 'Focus', color: '#3b82f6' },
  { tip: 'Spaced repetition beats cramming — review at 1, 3, 7, 14, 30 days.', cat: 'Scheduling', color: '#22c55e' },
  { tip: 'Feynman technique: explain the concept as if teaching a child.', cat: 'Understanding', color: '#a855f7' },
  { tip: 'Review notes within 24 hours to lock them into long-term memory.', cat: 'Memory', color: '#6366f1' },
  { tip: 'Eliminate distractions: phone face-down, notifications off.', cat: 'Focus', color: '#ec4899' },
  { tip: 'Interleaving: alternate subjects for stronger retention.', cat: 'Scheduling', color: '#06b6d4' },
  { tip: 'Sleep is not optional — memory consolidation happens while you sleep.', cat: 'Wellbeing', color: '#8b5cf6' },
];

// ── Storage helpers ───────────────────────────────────────
function loadNotepadLocal(): string {
  try { return localStorage.getItem('vision_notepad') ?? ''; } catch { return ''; }
}
function saveNotepadLocal(v: string) {
  try { localStorage.setItem('vision_notepad', v); } catch { }
}
function loadTodosLocal(): Todo[] {
  try {
    const raw = JSON.parse(localStorage.getItem('vision_todos') ?? '[]') as any[];
    return raw.map(t => ({ ...t, section: t.section ?? 'general', priority: t.priority ?? 'medium' }));
  } catch { return []; }
}
function saveTodosLocal(list: Todo[]) {
  try { localStorage.setItem('vision_todos', JSON.stringify(list)); } catch { }
}
function getToken(): string | null {
  try { return localStorage.getItem('vision_auth_token'); } catch { return null; }
}
function buildCalendarUrl(label: string, date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  const next = new Date(date); next.setDate(next.getDate() + 1);
  const fmt = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  return `https://calendar.google.com/calendar/render?action=TEMPLATE`
    + `&text=${encodeURIComponent('Study Session: ' + label)}`
    + `&dates=${fmt(date)}/${fmt(next)}`
    + `&details=${encodeURIComponent('Spaced repetition study session — Vision Study Assistant')}`;
}
function wordCount(t: string) { return t.trim() ? t.trim().split(/\s+/).length : 0; }

// ── Todo Section ─────────────────────────────────────────
interface SectionProps {
  label: string;
  color: string;
  items: Todo[];
  inputVal: string;
  setInput: (s: string) => void;
  inputRef?: React.RefObject<HTMLInputElement>;
  section: 'general' | 'crucials';
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onAdd: (text: string, section: 'general' | 'crucials') => void;
}

function Section({ label, color, items, inputVal, setInput, inputRef, section, onToggle, onRemove, onAdd }: SectionProps) {
  const done = items.filter(i => i.done).length;

  function submit() {
    const v = inputVal.trim(); if (!v) return;
    onAdd(v, section); setInput('');
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
      {/* Section header */}
      <div style={{
        padding: '14px 16px 10px', textAlign: 'center',
        borderBottom: `1px solid ${color}25`,
        background: `${color}08`,
        flexShrink: 0,
      }}>
        <div style={{
          fontSize: '0.75rem', fontWeight: 800, color,
          fontFamily: "'Space Grotesk', sans-serif",
          letterSpacing: '0.12em', textTransform: 'uppercase',
        }}>{label}</div>
        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '3px' }}>
          {done}/{items.length} done
        </div>
      </div>

      {/* Items list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 14px 8px', display: 'flex', flexDirection: 'column', gap: '1px' }}>
        {items.map(item => (
          <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '9px', padding: '5px 3px', minHeight: '30px' }}>
            <button
              onClick={() => onToggle(item.id)}
              style={{
                width: '17px', height: '17px', borderRadius: '50%', flexShrink: 0,
                border: `2px solid ${item.done ? color : 'rgba(255,255,255,0.2)'}`,
                background: item.done ? color : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', transition: 'all 0.18s', padding: 0,
              }}
            >
              {item.done && <Check size={9} color="#fff" strokeWidth={3.5} />}
            </button>
            <span style={{
              flex: 1, fontSize: '0.85rem',
              color: item.done ? 'var(--text-muted)' : 'var(--text-main)',
              textDecoration: item.done ? 'line-through' : 'none',
              lineHeight: 1.4,
            }}>{item.text}</span>
            <button
              onClick={() => onRemove(item.id)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.2)', padding: '2px', display: 'flex', borderRadius: '4px', flexShrink: 0, transition: 'all 0.15s' }}
              onMouseEnter={e => { e.currentTarget.style.color = '#f87171'; }}
              onMouseLeave={e => { e.currentTarget.style.color = 'rgba(255,255,255,0.2)'; }}
            ><Trash2 size={11} /></button>
          </div>
        ))}

        {/* Inline input row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '9px', padding: '5px 3px', minHeight: '30px' }}>
          <div style={{
            width: '17px', height: '17px', borderRadius: '50%', flexShrink: 0,
            border: `2px dashed ${color}40`, background: 'transparent',
          }} />
          <input
            ref={inputRef}
            value={inputVal}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
            placeholder="Add task, press Enter…"
            style={{
              flex: 1, border: 'none', background: 'transparent', outline: 'none',
              fontSize: '0.85rem', color: 'var(--text-main)',
              caretColor: color, minWidth: 0,
            }}
          />
        </div>
      </div>
    </div>
  );
}

// ── Todo Modal (dark theme) ───────────────────────────────
interface TodoModalProps {
  todos: Todo[];
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onAdd: (text: string, section: 'general' | 'crucials') => void;
  onClose: () => void;
}

function TodoModal({ todos, onToggle, onRemove, onAdd, onClose }: TodoModalProps) {
  const [genInput, setGenInput] = useState('');
  const [cruInput, setCruInput] = useState('');
  const genRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setTimeout(() => genRef.current?.focus(), 100); }, []);

  const general = todos.filter(t => t.section === 'general');
  const crucials = todos.filter(t => t.section === 'crucials');

  return (
    <>
      <style>{`
        @keyframes todoSlideIn {
          from { opacity: 0; transform: translateY(-50%) translateX(-28px) scale(0.97); }
          to   { opacity: 1; transform: translateY(-50%) translateX(0)     scale(1);    }
        }
      `}</style>
      <div style={{
        position: 'fixed',
        left: '3vw', top: '50%', transform: 'translateY(-50%)',
        width: 'min(540px, 42vw)', height: 'min(52vh, 480px)',
        background: 'linear-gradient(145deg, rgba(10,16,32,0.98) 0%, rgba(6,10,24,0.98) 100%)',
        borderRadius: '16px',
        border: '1px solid rgba(255,255,255,0.09)',
        boxShadow: '0 24px 64px rgba(0,0,0,0.7), 0 1px 0 rgba(255,255,255,0.06) inset',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        zIndex: 9998,
        backdropFilter: 'blur(24px)',
        animation: 'todoSlideIn 0.32s cubic-bezier(0.23,1,0.32,1) forwards',
      }}>
        {/* Toolbar */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          padding: '12px 16px',
          background: 'rgba(255,255,255,0.04)',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          flexShrink: 0,
        }}>
          <ListTodo size={14} color="#a855f7" />
          <span style={{ flex: 1, fontSize: '0.82rem', fontWeight: 700, color: 'var(--white)', fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '0.05em' }}>
            TO DO LIST
          </span>
          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
            {todos.filter(t => t.done).length}/{todos.length} done
          </span>
          <button
            onClick={onClose}
            style={{
              width: '28px', height: '28px',
              background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.25)',
              borderRadius: '6px', cursor: 'pointer',
              color: '#f87171',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.15s', flexShrink: 0,
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.18)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; }}
            title="Close"
          ><X size={14} /></button>
        </div>

        {/* Two-column body */}
        <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
          <Section
            label="General" color="#a855f7"
            items={general} inputVal={genInput} setInput={setGenInput}
            inputRef={genRef} section="general"
            onToggle={onToggle} onRemove={onRemove} onAdd={onAdd}
          />
          <div style={{ width: '1px', background: 'rgba(255,255,255,0.07)', flexShrink: 0 }} />
          <Section
            label="Crucials" color="#6366f1"
            items={crucials} inputVal={cruInput} setInput={setCruInput}
            section="crucials"
            onToggle={onToggle} onRemove={onRemove} onAdd={onAdd}
          />
        </div>
      </div>
    </>
  );
}

// ── AI Session Card ───────────────────────────────────────
function AiSessionCard({ session: s, startDate }: { session: PlanSession; startDate: string }) {
  const [open, setOpen] = useState(false);

  const date = new Date(startDate);
  date.setDate(date.getDate() + (s.day_number - 1));
  const dateLabel = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div style={{ border: `1px solid ${s.color}30`, borderRadius: '12px', overflow: 'hidden', background: 'rgba(255,255,255,0.02)', transition: 'border-color 0.2s' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '13px 16px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
      >
        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: s.color, boxShadow: `0 0 8px ${s.color}99`, flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 700, color: s.color, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{s.day_label}</span>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>· {dateLabel} · {s.duration_hint}</span>
          </div>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--white)', fontFamily: "'Space Grotesk', sans-serif", overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {s.topic}
          </div>
        </div>
        <a
          href={buildCalendarUrl(s.topic, date)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={e => e.stopPropagation()}
          style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.68rem', fontWeight: 700, padding: '4px 9px', borderRadius: '7px', background: 'rgba(66,133,244,0.1)', border: '1px solid rgba(66,133,244,0.25)', color: '#4285f4', textDecoration: 'none', whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          <CalendarPlus size={10} /> Add
        </a>
        {open
          ? <ChevronUp size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
          : <ChevronDown size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />}
      </button>

      {open && (
        <div style={{ padding: '0 16px 16px', borderTop: `1px solid ${s.color}20` }}>
          {s.focus && (
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.65, margin: '12px 0 12px', padding: '10px 14px', background: `${s.color}0c`, borderLeft: `3px solid ${s.color}`, borderRadius: '0 8px 8px 0' }}>
              {s.focus}
            </p>
          )}

          {s.learning_objectives && s.learning_objectives.length > 0 && (
            <div style={{ marginBottom: '14px' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 800, color: s.color, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '7px' }}>
                Learning Objectives
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                {s.learning_objectives.map((obj, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '9px', padding: '7px 11px', background: 'rgba(255,255,255,0.03)', border: `1px solid ${s.color}20`, borderRadius: '8px' }}>
                    <div style={{ width: '18px', height: '18px', borderRadius: '50%', background: `${s.color}22`, border: `1.5px solid ${s.color}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '1px' }}>
                      <span style={{ fontSize: '0.6rem', fontWeight: 900, color: s.color }}>{i + 1}</span>
                    </div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>{obj}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {s.activities && s.activities.length > 0 && (
            <div>
              <div style={{ fontSize: '0.68rem', fontWeight: 800, color: s.color, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '7px' }}>
                Study Activities
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {s.activities.map((act, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '9px 12px', background: `${s.color}08`, border: `1px solid ${s.color}18`, borderRadius: '9px' }}>
                    <div style={{ width: '22px', height: '22px', borderRadius: '6px', background: `${s.color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '1px' }}>
                      <span style={{ fontSize: '0.65rem', fontWeight: 900, color: s.color, fontFamily: "'Space Grotesk', sans-serif" }}>{String(i + 1).padStart(2, '0')}</span>
                    </div>
                    <span style={{ fontSize: '0.81rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>{act}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────
export default function StudyPlanCard() {
  const { results, planMode, setPlanMode,
    studyStyle, setStudyStyle, studyDuration, setStudyDuration,
    studyHours, setStudyHours, setupDone, setSetupDone,
    customDuration, setCustomDuration, customDurationVal, setCustomDurationVal } = useStudy();
  const { user: authUser } = useAuth();

  const [hoveredStyle, setHoveredStyle] = useState<StudyStyleId>(null);
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [generatedPlan, setGeneratedPlan] = useState<GeneratedPlan | null>(null);
  const [planLoading, setPlanLoading] = useState(false);

  const [notepad, setNotepad] = useState<string>(loadNotepadLocal);
  const [todos, setTodos] = useState<Todo[]>(loadTodosLocal);
  const [notepadOpen, setNotepadOpen] = useState(false);
  const [todoOpen, setTodoOpen] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [manualVisible, setManualVisible] = useState(false);

  useEffect(() => {
    if (planMode === 'manual') {
      setManualVisible(false);
      const t1 = setTimeout(() => setManualVisible(true), 20);
      return () => { clearTimeout(t1); };
    } else {
      setManualVisible(false);
      setTodoOpen(false);
      setNotepadOpen(false);
    }
  }, [planMode]);

  useEffect(() => {
    const token = getToken();
    if (!token || planMode !== 'manual') return;
    (async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [nRes, tRes] = await Promise.all([
          fetch(`${API_BASE}/api/tools/notepad`, { headers }),
          fetch(`${API_BASE}/api/tools/todos`, { headers }),
        ]);
        if (nRes.ok) { const d = await nRes.json(); setNotepad(d.content ?? ''); }
        if (tRes.ok) {
          const d = await tRes.json();
          if (Array.isArray(d)) setTodos(d.map((t: any) => ({ ...t, section: t.section ?? 'general' })));
        }
      } catch { }
    })();
  }, [planMode, authUser?.id]);

  const notepadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const todosTimer   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardRefs     = useRef<Record<string, HTMLDivElement | null>>({});

  const persistNotepad = useCallback((val: string) => {
    saveNotepadLocal(val);
    if (notepadTimer.current) clearTimeout(notepadTimer.current);
    notepadTimer.current = setTimeout(async () => {
      const token = getToken(); if (!token) return;
      try {
        await fetch(`${API_BASE}/api/tools/notepad`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ content: val }),
        });
      } catch { }
    }, 800);
  }, []);

  const persistTodos = useCallback((list: Todo[]) => {
    saveTodosLocal(list);
    if (todosTimer.current) clearTimeout(todosTimer.current);
    todosTimer.current = setTimeout(async () => {
      const token = getToken(); if (!token) return;
      try {
        await fetch(`${API_BASE}/api/tools/todos`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ todos: list }),
        });
      } catch { }
    }, 800);
  }, []);

  function addTodo(text: string, section: 'general' | 'crucials') {
    const list = [...todos, { id: Math.random().toString(36).slice(2), text, done: false, priority: 'medium' as const, section }];
    setTodos(list); persistTodos(list);
  }
  function toggleTodo(id: string) {
    const list = todos.map(t => t.id === id ? { ...t, done: !t.done } : t);
    setTodos(list); persistTodos(list);
  }
  function removeTodo(id: string) {
    const list = todos.filter(t => t.id !== id);
    setTodos(list); persistTodos(list);
  }

  function handleNotepadChange(val: string) { setNotepad(val); persistNotepad(val); }

  function printNotepad() {
    const html = `<!DOCTYPE html><html><head><title>Notepad</title><style>body{font-family:Georgia,serif;font-size:14px;line-height:1.8;padding:40px 60px;color:#111;max-width:700px;margin:0 auto;}pre{white-space:pre-wrap;word-break:break-word;}</style></head><body><pre>${notepad.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre></body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const w = window.open(url, '_blank');
    if (w) w.addEventListener('load', () => { w.print(); URL.revokeObjectURL(url); });
  }
  function downloadNotepad() {
    const blob = new Blob([notepad], { type: 'text/plain' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'vision-notepad.txt'; a.click(); URL.revokeObjectURL(a.href);
  }

  function toggleExpand(key: string) {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(key)) { next.delete(key); } else {
        next.add(key);
        setTimeout(() => cardRefs.current[key]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
      }
      return next;
    });
  }

  const effectiveDuration = customDuration ? (customDurationVal ? `${customDurationVal} days` : null) : studyDuration;
  const canConfirm = !!effectiveDuration && studyHours.trim() !== '';
  const activeStyle = ALL_STYLES.find(s => s.id === studyStyle);
  const hasResults = results.length > 0;

  function handleSelectStyle(id: StudyStyleId) {
    setStudyStyle(id as string); setStudyDuration(null); setStudyHours('');
    setSetupDone(false); setCustomDuration(false); setCustomDurationVal('');
  }
  function getSessionDate(i: number): Date {
    const d = new Date(startDate); d.setDate(d.getDate() + DAY_OFFSETS[i]); return d;
  }

  const doneCnt = todos.filter(t => t.done).length;
  const toolCards = [
    { key: 'calendar', label: 'Google Calendar', icon: <Calendar size={15} />, color: '#4285f4', subtitle: 'Open your calendar in a new tab' },
    { key: 'notepad',  label: 'Notepad',          icon: <StickyNote size={15} />, color: '#f59e0b', subtitle: notepad ? `${wordCount(notepad)} words saved` : 'Click to open notepad' },
    { key: 'todo',     label: 'To Do List',       icon: <ListTodo size={15} />,   color: '#a855f7', subtitle: `${doneCnt}/${todos.length} tasks done` },
    { key: 'tips',     label: 'Study Tips',       icon: <Lightbulb size={15} />,  color: '#22c55e', subtitle: `${STUDY_TIPS.length} evidence-based tips` },
  ];

  return (
    <>
      {/* ── Modals (fixed-position overlays) ── */}
      {todoOpen && planMode === 'manual' && (
        <TodoModal
          todos={todos}
          onToggle={toggleTodo}
          onRemove={removeTodo}
          onAdd={addTodo}
          onClose={() => setTodoOpen(false)}
        />
      )}

      {notepadOpen && planMode === 'manual' && (
        <>
          <style>{`
            @keyframes notepadSlideIn {
              from { opacity: 0; transform: translateY(-50%) translateX(28px) scale(0.97); }
              to   { opacity: 1; transform: translateY(-50%) translateX(0)    scale(1);    }
            }
          `}</style>
          <div style={{
            position: 'fixed',
            right: '2vw', top: '50%',
            width: '320px', height: '400px',
            background: 'linear-gradient(145deg, rgba(8,12,28,0.97) 0%, rgba(5,8,20,0.97) 100%)',
            borderRadius: '16px',
            border: '1px solid rgba(255,255,255,0.09)',
            boxShadow: '0 24px 64px rgba(0,0,0,0.7), 0 1px 0 rgba(255,255,255,0.06) inset',
            display: 'flex', flexDirection: 'column', overflow: 'visible',
            zIndex: 9999,
            backdropFilter: 'blur(24px)',
            animation: 'notepadSlideIn 0.32s cubic-bezier(0.23,1,0.32,1) forwards',
          }}>
            {/* Close button */}
            <button
              onClick={() => setNotepadOpen(false)}
              style={{
                position: 'absolute', top: '-12px', right: '-12px',
                width: '30px', height: '30px',
                background: 'rgba(239,68,68,0.15)',
                border: '1px solid rgba(239,68,68,0.35)',
                borderRadius: '50%', cursor: 'pointer', color: '#f87171',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
                zIndex: 10000, transition: 'all 0.2s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.3)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.15)'; }}
              title="Close Notepad"
            >
              <X size={14} strokeWidth={3} />
            </button>

            {/* Header */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '14px 18px',
              background: 'rgba(255,255,255,0.04)',
              borderBottom: '1px solid rgba(255,255,255,0.07)',
              flexShrink: 0,
              borderTopLeftRadius: '16px', borderTopRightRadius: '16px',
            }}>
              <StickyNote size={14} color="#f59e0b" />
              <span style={{
                flex: 1, fontSize: '0.82rem', fontWeight: 800, color: '#f59e0b',
                fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '0.12em',
              }}>NOTEPAD</span>
            </div>

            {/* Sub-toolbar */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '6px 14px',
              background: 'rgba(255,255,255,0.02)',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
              flexShrink: 0,
            }}>
              <FileText size={12} color="var(--text-muted)" />
              <span style={{ flex: 1, fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: "'Space Grotesk', sans-serif" }}>
                {wordCount(notepad)} words · {notepad.length} chars
              </span>
              <button
                onClick={downloadNotepad}
                style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '5px', padding: '3px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.color = 'var(--white)'; }}
                onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; }}
              ><FileText size={11} /> .txt</button>
              <button
                onClick={printNotepad}
                style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '5px', padding: '3px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.color = 'var(--white)'; }}
                onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; }}
              ><Printer size={11} /> Print</button>
            </div>

            {/* Lined textarea area */}
            <div style={{ flex: 1, position: 'relative', overflow: 'hidden', borderBottomLeftRadius: '16px', borderBottomRightRadius: '16px' }}>
              <div style={{
                position: 'absolute', inset: 0,
                backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, rgba(99,102,241,0.08) 27px, rgba(99,102,241,0.08) 28px)',
                backgroundPositionY: '16px',
                pointerEvents: 'none', zIndex: 0,
              }} />
              <textarea
                value={notepad}
                onChange={e => handleNotepadChange(e.target.value)}
                placeholder="Start writing…"
                style={{
                  position: 'relative', zIndex: 1,
                  width: '100%', height: '100%',
                  padding: '16px 16px 10px', boxSizing: 'border-box',
                  border: 'none', outline: 'none', resize: 'none',
                  background: 'transparent',
                  color: 'var(--text-main)', fontSize: '13px', lineHeight: '28px',
                  fontFamily: "'Space Grotesk', monospace",
                  overflowY: 'auto',
                }}
              />
            </div>
          </div>
        </>
      )}

      <div className="study-row-card">
        {planMode === 'pdf' && setupDone && (
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', padding: '16px 20px 0' }}>
            <button className="btn btn-secondary plan-back-btn" onClick={() => setSetupDone(false)}>
              <ArrowLeft size={14} /> Change Setup
            </button>
          </div>
        )}

        <div style={{ padding: '20px 24px 28px' }}>

        {/* Mode selection */}
        {!planMode && (
          <div className="plan-options">
            {hasResults && (
              <button className="plan-option-btn plan-option-pdf" onClick={() => setPlanMode('pdf')}>
                <div className="plan-option-icon orange-glow-icon"><Wand2 size={20} /></div>
                <div className="plan-option-text">
                  <span className="plan-option-title">Generate plan from uploaded PDF{results.length > 1 ? 's' : ''}</span>
                  <span className="plan-option-sub">AI creates a personalised schedule from your {results.length > 1 ? `${results.length} documents` : 'document'}</span>
                </div>
                <ChevronRight size={18} className="plan-option-arrow" />
              </button>
            )}
            {!hasResults && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '14px',
                padding: '14px 18px',
                background: 'rgba(99,102,241,0.04)',
                border: '1px dashed rgba(99,102,241,0.2)',
                borderRadius: '14px',
                color: 'var(--text-muted)', fontSize: '0.84rem',
              }}>
                <Wand2 size={18} color="rgba(99,102,241,0.4)" />
                <span>Upload PDFs in the AI Extraction tab to unlock AI plan generation</span>
              </div>
            )}
            <button className="plan-option-btn plan-option-manual" onClick={() => setPlanMode('manual')}>
              <div className="plan-option-icon purple-glow-icon"><LayoutList size={20} /></div>
              <div className="plan-option-text">
                <span className="plan-option-title">Set a study plan manually</span>
                <span className="plan-option-sub">Browse a classic spaced-repetition schedule with workspace tools</span>
              </div>
              <ChevronRight size={18} className="plan-option-arrow" />
            </button>
          </div>
        )}

        {/* Setup flow */}
        {planMode === 'pdf' && !setupDone && (
          <div className="setup-section">
            <div style={{ display: 'flex', marginBottom: '16px' }}>
              <button className="style-back-btn" onClick={() => setPlanMode(null)}><ArrowLeft size={15} /> Back</button>
            </div>
            <div className="setup-cards-row">
              <div className="setup-card">
                <div className="setup-card-top">
                  <div className="setup-card-icon-wrap"><CalendarDays size={36} className="setup-icon-cal" /></div>
                  <h4 className="setup-card-title">Let's set your study duration!</h4>
                </div>
                <div className="duration-grid">
                  {DURATION_PRESETS.map(d => (
                    <button key={d}
                      className={`duration-chip ${studyDuration === d && !customDuration ? 'chip-selected' : ''}`}
                      style={studyDuration === d && !customDuration ? { borderColor: '#6366f1', color: '#6366f1', background: 'rgba(99,102,241,0.06)' } : {}}
                      onClick={() => { setStudyDuration(d); setCustomDuration(false); }}
                    >{d}</button>
                  ))}
                  <button
                    className={`duration-chip duration-chip-custom ${customDuration ? 'chip-selected' : ''}`}
                    style={customDuration ? { borderColor: '#6366f1', color: '#6366f1', background: 'rgba(99,102,241,0.06)' } : {}}
                    onClick={() => { setCustomDuration(true); setStudyDuration(null); }}
                  >
                    {customDuration ? (
                      <span className="custom-dur-input" onClick={e => e.stopPropagation()}>
                        <input type="number" min="1" max="365" placeholder=" " value={customDurationVal}
                          onChange={e => setCustomDurationVal(e.target.value)} autoFocus className="dur-input" />
                        <span className="dur-unit">days</span>
                      </span>
                    ) : 'Set custom duration'}
                  </button>
                </div>
                {effectiveDuration && <div className="setup-confirmed" style={{ color: '#6366f1' }}><CheckCircle2 size={14} /> {effectiveDuration} selected</div>}
              </div>
              <div className="setup-card">
                <div className="setup-card-top">
                  <div className="setup-card-icon-wrap"><Timer size={36} className="setup-icon-clock" /></div>
                  <h4 className="setup-card-title">Let's set how much you want to study daily!</h4>
                </div>
                <div className="hours-input-row" style={{ '--focus-color': '#6366f1' } as React.CSSProperties}>
                  <input type="number" min="0.5" max="24" step="0.5" placeholder=" "
                    value={studyHours} onChange={e => setStudyHours(e.target.value)}
                    className="hours-input" style={{ '--focus-color': '#6366f1' } as React.CSSProperties} />
                  <span className="hours-unit">hours</span>
                </div>
                {studyHours && <div className="setup-confirmed" style={{ color: '#6366f1' }}><CheckCircle2 size={14} /> {studyHours} hours/day</div>}
                <p className="setup-card-hint">Enter the number of hours you plan to dedicate each day.</p>
              </div>
            </div>
            <div className="setup-confirm-row">
              <button
                className="btn setup-confirm-btn"
                disabled={!canConfirm || planLoading}
                style={canConfirm && !planLoading ? { background: `linear-gradient(135deg, #6366f1, #6366f1cc)` } : {}}
                onClick={async () => {
                  if (!canConfirm) return;
                  setPlanLoading(true);
                  try {
                    const profile = loadProfile(authUser?.id);
                    const res = await fetch('http://localhost:8000/api/study/generate-plan', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        summaries: results.map(r => r.text_preview),
                        filenames: results.map(r => r.filename),
                        study_style: 'General',
                        duration: effectiveDuration ?? '30 days',
                        hours_per_day: studyHours,
                        modules: profile.modules || [],
                        interests: profile.interests || [],
                        career_goal: profile.careerGoal || '',
                      }),
                    });
                    if (res.ok) setGeneratedPlan(await res.json());
                  } catch { }
                  finally { setPlanLoading(false); setSetupDone(true); }
                }}
              >
                {planLoading
                  ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Generating…</>
                  : <><Sparkles size={16} /> Generate My Study Plan</>
                }
              </button>
              {!canConfirm && <span className="setup-hint-text">Fill in both fields to continue</span>}
            </div>
          </div>
        )}

        {/* AI plan view */}
        {planMode === 'pdf' && studyStyle && setupDone && (
          <div className="plan-view">
            <div className="plan-view-header" style={{ marginBottom: '14px' }}>
              <span className="plan-view-label">
                {results.length} doc{results.length > 1 ? 's' : ''} ·{' '}
                <span style={{ color: activeStyle?.color }}>{activeStyle?.label}</span> ·{' '}
                {effectiveDuration} · {studyHours}h/day
              </span>
            </div>

            {generatedPlan ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ padding: '12px 16px', background: `${activeStyle?.color}0d`, border: `1px solid ${activeStyle?.color}25`, borderRadius: '11px', fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  <span style={{ color: activeStyle?.color, fontWeight: 700, marginRight: '6px' }}>Plan overview —</span>
                  {generatedPlan.overview}
                </div>
                {generatedPlan.sessions.map((s) => (
                  <AiSessionCard key={s.session} session={s} startDate={startDate} />
                ))}
              </div>
            ) : (
              <div className="plan-rows">
                {SCHEDULE.map((s, i) => (
                  <div key={i} className="plan-row">
                    <div className="plan-dot" style={{ background: s.color, boxShadow: `0 0 8px ${s.color}88` }} />
                    <span className="plan-day" style={{ color: s.color }}>{s.day}</span>
                    <span className="plan-label">{s.label}</span>
                    <ChevronRight size={13} color="var(--text-muted)" style={{ marginLeft: 'auto' }} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Manual workspace */}
        {planMode === 'manual' && (
          <div>
            <style>{`
              @keyframes dropIn {
                from { opacity: 0; transform: translateY(-18px); }
                to   { opacity: 1; transform: translateY(0); }
              }
            `}</style>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <span className="plan-view-label">Study Workspace</span>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                  {authUser ? 'Synced to your account · ' : 'Saved locally · '}schedule on the left, tools on the right
                </p>
              </div>
              <button className="btn btn-secondary plan-back-btn" onClick={() => setPlanMode(null)}>← Back</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 290px', gap: '20px', alignItems: 'start' }}>
              {/* LEFT: date picker + schedule */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '12px' }}>
                  <CalendarDays size={15} color="#a855f7" style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Start date</span>
                  <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                    style={{ flex: 1, background: 'transparent', border: 'none', color: 'var(--white)', fontSize: '0.88rem', fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, outline: 'none', cursor: 'pointer' }} />
                </div>
                <div className="plan-rows" style={{ margin: 0 }}>
                  {SCHEDULE.map((s, i) => {
                    const date = getSessionDate(i);
                    const label = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
                    return (
                      <div key={i} className="plan-row" style={{ alignItems: 'center' }}>
                        <div className="plan-dot" style={{ background: s.color, boxShadow: `0 0 8px ${s.color}88`, flexShrink: 0 }} />
                        <span className="plan-day" style={{ color: s.color }}>{s.day}</span>
                        <span className="plan-label" style={{ flex: 1 }}>{s.label}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginRight: '10px', whiteSpace: 'nowrap' }}>{label}</span>
                        <a href={buildCalendarUrl(s.label, date)} target="_blank" rel="noopener noreferrer"
                          style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.72rem', fontWeight: 700, padding: '4px 10px', borderRadius: '8px', background: 'rgba(66,133,244,0.1)', border: '1px solid rgba(66,133,244,0.25)', color: '#4285f4', textDecoration: 'none', whiteSpace: 'nowrap', flexShrink: 0 }}>
                          <CalendarPlus size={11} /> Add
                        </a>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT: tool cards */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {toolCards.map((card, i) => {
                  const isExpanded = expanded.has(card.key);
                  return (
                    <div
                      key={card.key}
                      ref={el => { cardRefs.current[card.key] = el; }}
                      style={{
                        background: 'rgba(255,255,255,0.02)',
                        border: `1px solid ${isExpanded ? card.color + '40' : 'rgba(255,255,255,0.07)'}`,
                        borderRadius: '13px', overflow: 'hidden', transition: 'border-color 0.25s',
                        opacity: manualVisible ? 1 : 0,
                        animation: manualVisible ? 'dropIn 0.55s ease forwards' : 'none',
                        animationDelay: `${i * 0.22}s`,
                      }}
                    >
                      <button
                        onClick={() => {
                          if (card.key === 'calendar') window.open('https://calendar.google.com/calendar/r', '_blank');
                          else if (card.key === 'notepad') setNotepadOpen(o => !o);
                          else if (card.key === 'todo') setTodoOpen(o => !o);
                          else toggleExpand(card.key);
                        }}
                        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 14px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                      >
                        <span style={{ width: '30px', height: '30px', borderRadius: '8px', background: `${card.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: card.color, flexShrink: 0 }}>{card.icon}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--white)', fontFamily: "'Space Grotesk', sans-serif" }}>{card.label}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.subtitle}</div>
                        </div>
                        {(card.key === 'calendar' || card.key === 'notepad' || card.key === 'todo')
                          ? <ExternalLink size={13} color={card.color} style={{ flexShrink: 0 }} />
                          : isExpanded
                            ? <ChevronUp size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                            : <ChevronDown size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                        }
                      </button>

                      {card.key === 'tips' && isExpanded && (
                        <div style={{ padding: '0 14px 14px', display: 'flex', flexDirection: 'column', gap: '7px' }}>
                          {STUDY_TIPS.map((t, j) => (
                            <div key={j} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', padding: '8px 10px', background: `${t.color}0d`, border: `1px solid ${t.color}22`, borderRadius: '9px' }}>
                              <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: t.color, flexShrink: 0, marginTop: '5px' }} />
                              <div style={{ flex: 1 }}>
                                <span style={{ fontSize: '0.64rem', color: t.color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t.cat}</span>
                                <p style={{ fontSize: '0.77rem', color: 'var(--text-muted)', lineHeight: 1.5, margin: '2px 0 0' }}>{t.tip}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
    </>
  );
}
