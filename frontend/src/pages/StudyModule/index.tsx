import { BrainCircuit, Sparkles, Cpu, Brain, BookMarked, FolderOpen, CalendarDays, Layers } from 'lucide-react';
import AIExtractionCard from './AIExtractionCard';
import StudyPlanCard from './StudyPlanCard';
import FlashcardEngine from './FlashcardEngine';

const CHIPS = [
  { label: 'Groq LLaMA 3.3',    icon: <Sparkles size={11} />,   cls: 'purple' },
  { label: 'PDF Analysis',       icon: <Cpu size={11} />,        cls: 'indigo' },
  { label: 'Spaced Repetition',  icon: <Brain size={11} />,      cls: 'blue'   },
  { label: 'AI Study Plans',     icon: <BookMarked size={11} />, cls: 'green'  },
];

export default function StudyModule() {
  return (
    <div className="study-page">

      {/* ── Hero ── */}
      <div className="study-hero-v2">
        <div className="study-hero-badge">
          <BrainCircuit size={13} />
          <span>AI-Powered Study Assistant</span>
        </div>
        <h1 className="knowledge-engine-hero-title">Knowledge Engine</h1>
        <p className="study-hero-sub">
          Upload your materials — AI extracts insights and builds a personalised
          study plan tailored to your goals and learning style.
        </p>
        <div className="study-hero-chips">
          {CHIPS.map(c => (
            <div key={c.label} className={`study-hero-chip ${c.cls}`}>
              {c.icon}{c.label}
            </div>
          ))}
        </div>
      </div>

      {/* ── Zone 01 ── */}
      <section className="study-zone">
        <div className="study-zone-header">
          <span className="study-zone-num" style={{ color: '#a855f7' }}>01</span>
          <div className="study-zone-titles">
            <div className="study-zone-label">Upload &amp; Extract</div>
            <div className="study-zone-title">Document Library</div>
          </div>
          <div className="study-zone-badge" style={{ color: '#a855f7', background: 'rgba(168,85,247,0.08)', borderColor: 'rgba(168,85,247,0.22)' }}>
            <FolderOpen size={13} /> AI-Powered Analysis
          </div>
        </div>
        <AIExtractionCard />
      </section>

      {/* ── Zone 02 ── */}
      <section className="study-zone">
        <div className="study-zone-header">
          <span className="study-zone-num" style={{ color: '#6366f1' }}>02</span>
          <div className="study-zone-titles">
            <div className="study-zone-label">Adaptive Planning</div>
            <div className="study-zone-title">Study Plan</div>
          </div>
          <div className="study-zone-badge" style={{ color: '#818cf8', background: 'rgba(99,102,241,0.08)', borderColor: 'rgba(99,102,241,0.22)' }}>
            <CalendarDays size={13} /> Spaced Repetition
          </div>
        </div>
        <StudyPlanCard />
      </section>

      {/* ── Zone 03 ── */}
      <section className="study-zone">
        <div className="study-zone-header">
          <span className="study-zone-num" style={{ color: '#22c55e' }}>03</span>
          <div className="study-zone-titles">
            <div className="study-zone-label">Active Recall</div>
            <div className="study-zone-title">Flashcard Engine</div>
          </div>
          <div className="study-zone-badge" style={{ color: '#4ade80', background: 'rgba(34,197,94,0.08)', borderColor: 'rgba(34,197,94,0.22)' }}>
            <Layers size={13} /> SM-2 Algorithm
          </div>
        </div>
        <FlashcardEngine />
      </section>

    </div>
  );
}
