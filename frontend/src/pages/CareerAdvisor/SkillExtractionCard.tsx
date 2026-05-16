import { useState } from 'react';
import {
  FileSearch, Award, CheckCircle2, AlertTriangle,
  Clock, Zap, ChevronDown, ChevronUp, Target, TrendingUp,
} from 'lucide-react';
import { CareerResult, SkillItem, GapItem } from './types';
import MarkdownContent from '../../components/MarkdownContent';

interface Props { result: CareerResult | null; }

// ── Config ────────────────────────────────────────────────
const CATEGORY_CONFIG: Record<string, { color: string; bg: string }> = {
  'Technical':           { color: '#3b82f6', bg: 'rgba(59,130,246,0.10)' },
  'Tools & Frameworks':  { color: '#a855f7', bg: 'rgba(168,85,247,0.10)' },
  'Soft Skills':         { color: '#22c55e', bg: 'rgba(34,197,94,0.10)'  },
  'Domain Knowledge':    { color: '#f59e0b', bg: 'rgba(245,158,11,0.10)' },
};
const LEVEL_CONFIG: Record<string, { color: string; dots: number }> = {
  'Beginner':     { color: '#94a3b8', dots: 1 },
  'Intermediate': { color: '#3b82f6', dots: 2 },
  'Advanced':     { color: '#a855f7', dots: 3 },
  'Expert':       { color: '#6366f1', dots: 4 },
};
const PRIORITY_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  'Critical': { color: '#ef4444', bg: 'rgba(239,68,68,0.10)',   label: 'Critical'  },
  'High':     { color: '#6366f1', bg: 'rgba(99,102,241,0.10)',  label: 'High'      },
  'Medium':   { color: '#f59e0b', bg: 'rgba(245,158,11,0.10)', label: 'Medium'    },
  'Low':      { color: '#22c55e', bg: 'rgba(34,197,94,0.10)',   label: 'Low'       },
};
const CATEGORY_ORDER = ['Technical', 'Tools & Frameworks', 'Soft Skills', 'Domain Knowledge'];

// ── Skill dots (level indicator) ─────────────────────────
function LevelDots({ level }: { level: string }) {
  const cfg = LEVEL_CONFIG[level] ?? LEVEL_CONFIG['Intermediate'];
  return (
    <span style={{ display: 'inline-flex', gap: '2px', alignItems: 'center', marginLeft: '4px' }}>
      {[1, 2, 3, 4].map(i => (
        <span key={i} style={{
          width: '5px', height: '5px', borderRadius: '50%',
          background: i <= cfg.dots ? cfg.color : 'rgba(255,255,255,0.12)',
        }} />
      ))}
    </span>
  );
}

// ── Single skill tag ──────────────────────────────────────
function SkillTag({ skill }: { skill: SkillItem }) {
  const [hover, setHover] = useState(false);
  const cat = CATEGORY_CONFIG[skill.category] ?? CATEGORY_CONFIG['Technical'];
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      title={`${skill.category} · ${skill.level}`}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '5px',
        padding: '5px 10px', borderRadius: '20px',
        background: hover ? cat.bg : `${cat.bg.replace('0.10', '0.07')}`,
        border: `1px solid ${cat.color}${hover ? '50' : '28'}`,
        transition: 'all 0.18s', cursor: 'default',
      }}
    >
      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: cat.color }}>{skill.name}</span>
      <LevelDots level={skill.level} />
    </div>
  );
}

// ── Gap item row ──────────────────────────────────────────
function GapRow({ gap }: { gap: GapItem }) {
  const [open, setOpen] = useState(false);
  const p = PRIORITY_CONFIG[gap.priority] ?? PRIORITY_CONFIG['Medium'];
  return (
    <div style={{
      border: `1px solid ${p.color}30`,
      borderRadius: '11px', overflow: 'hidden',
      background: 'rgba(255,255,255,0.015)',
    }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '11px 14px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
      >
        {/* Priority badge */}
        <span style={{
          fontSize: '0.62rem', fontWeight: 800, color: p.color,
          background: p.bg, border: `1px solid ${p.color}40`,
          padding: '2px 7px', borderRadius: '10px', flexShrink: 0,
          textTransform: 'uppercase', letterSpacing: '0.06em',
        }}>
          {p.label}
        </span>
        <span style={{ flex: 1, fontSize: '0.84rem', fontWeight: 700, color: 'var(--white)', fontFamily: "'Space Grotesk', sans-serif" }}>
          {gap.skill}
        </span>
        {gap.time_estimate && (
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', color: 'var(--text-muted)', flexShrink: 0 }}>
            <Clock size={11} /> {gap.time_estimate}
          </span>
        )}
        {open ? <ChevronUp size={13} color="var(--text-muted)" style={{ flexShrink: 0 }} /> : <ChevronDown size={13} color="var(--text-muted)" style={{ flexShrink: 0 }} />}
      </button>

      {open && (
        <div style={{ padding: '0 14px 13px', display: 'flex', flexDirection: 'column', gap: '8px', borderTop: `1px solid ${p.color}18` }}>
          {gap.why_needed && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', padding: '8px 11px', background: `${p.color}08`, borderRadius: '8px', marginTop: '8px' }}>
              <Target size={13} color={p.color} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.63rem', fontWeight: 800, color: p.color, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '3px' }}>Why it matters</div>
                <span style={{ fontSize: '0.79rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>{gap.why_needed}</span>
              </div>
            </div>
          )}
          {gap.action && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', padding: '8px 11px', background: 'rgba(34,197,94,0.06)', borderRadius: '8px', border: '1px solid rgba(34,197,94,0.15)' }}>
              <Zap size={13} color="#22c55e" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.63rem', fontWeight: 800, color: '#22c55e', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '3px' }}>Action plan</div>
                <span style={{ fontSize: '0.79rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>{gap.action}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Readiness gauge ───────────────────────────────────────
function ReadinessGauge({ score }: { score: number }) {
  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#3b82f6' : score >= 40 ? '#f59e0b' : '#ef4444';
  const label = score >= 80 ? 'Highly Ready' : score >= 60 ? 'Good Foundation' : score >= 40 ? 'Partial Match' : 'Needs Upskilling';
  return (
    <div style={{ padding: '14px 16px', background: `${color}08`, border: `1px solid ${color}25`, borderRadius: '12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <TrendingUp size={14} color={color} />
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Role Readiness Score</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px' }}>
          <span style={{ fontSize: '1.5rem', fontWeight: 900, color, fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1 }}>{score}</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>/100</span>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, color, marginLeft: '4px', background: `${color}18`, padding: '2px 7px', borderRadius: '8px' }}>{label}</span>
        </div>
      </div>
      <div style={{ height: '7px', borderRadius: '99px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
        <div style={{
          height: '100%', borderRadius: '99px', width: `${score}%`,
          background: `linear-gradient(90deg, ${color}aa, ${color})`,
          boxShadow: `0 0 10px ${color}55`,
          transition: 'width 1s cubic-bezier(0.4,0,0.2,1)',
        }} />
      </div>
    </div>
  );
}

// ── Main card ─────────────────────────────────────────────
export default function SkillExtractionCard({ result }: Props) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'skills' | 'gaps'>('skills');
  const sa = result?.skill_analysis;
  const hasResult = !!result;
  const skillCount = sa?.categorized_skills?.length ?? 0;
  const gapCount   = sa?.gap_items?.length ?? 0;

  // Group skills by category
  const grouped: Record<string, SkillItem[]> = {};
  for (const sk of sa?.categorized_skills ?? []) {
    if (!grouped[sk.category]) grouped[sk.category] = [];
    grouped[sk.category].push(sk);
  }

  // Sort gaps: Critical → High → Medium → Low
  const PRIORITY_ORDER: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  const sortedGaps = [...(sa?.gap_items ?? [])].sort((a, b) =>
    (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9)
  );

  return (
    <div className="study-row-card">
      <div className="row-card-header" onClick={() => setOpen(!open)} style={{ cursor: 'pointer' }}>
        <div className="feature-card-icon blue-glow-icon"><FileSearch size={20} /></div>
        <div style={{ flex: 1 }}>
          <h3 className="feature-card-title">Skill Extraction &amp; Gap Analysis</h3>
          <p className="feature-card-subtitle">Deep AI-powered skill analysis</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {skillCount > 0 && <span className="feature-badge blue-badge">{skillCount} Skills</span>}
          {gapCount > 0 && <span className="feature-badge" style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.25)' }}>{gapCount} Gaps</span>}
        </div>
      </div>

      {open && (
        <div className="row-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {!hasResult || !sa ? (
            <div className="career-placeholder">
              <Award size={32} className="career-placeholder-icon" />
              <p>Upload your CV to extract and evaluate your skills.</p>
            </div>
          ) : (
            <>
              {/* Readiness score */}
              <ReadinessGauge score={sa.readiness_score} />

              {/* Assessment paragraph */}
              {sa.assessment && (
                <div style={{ padding: '11px 14px', background: 'rgba(59,130,246,0.06)', borderLeft: '3px solid #3b82f6', borderRadius: '0 8px 8px 0', margin: 0 }}>
                  <MarkdownContent content={sa.assessment} />
                </div>
              )}

              {/* Tab switcher */}
              <div style={{ display: 'flex', gap: '6px', padding: '4px', background: 'rgba(255,255,255,0.04)', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.07)' }}>
                {(['skills', 'gaps'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    style={{
                      flex: 1, padding: '7px 0', borderRadius: '7px', border: 'none', cursor: 'pointer',
                      fontSize: '0.78rem', fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif",
                      background: activeTab === tab ? (tab === 'skills' ? '#3b82f6' : '#ef4444') : 'transparent',
                      color: activeTab === tab ? '#fff' : 'var(--text-muted)',
                      transition: 'all 0.2s',
                    }}
                  >
                    {tab === 'skills'
                      ? <><CheckCircle2 size={12} style={{ marginRight: 5, verticalAlign: 'middle' }} />Skills ({skillCount})</>
                      : <><AlertTriangle size={12} style={{ marginRight: 5, verticalAlign: 'middle' }} />Gaps ({gapCount})</>}
                  </button>
                ))}
              </div>

              {/* Skills tab */}
              {activeTab === 'skills' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {/* Legend */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {Object.entries(CATEGORY_CONFIG).map(([cat, cfg]) => (
                      <span key={cat} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.68rem', color: cfg.color, background: cfg.bg, padding: '3px 9px', borderRadius: '12px', border: `1px solid ${cfg.color}30` }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: cfg.color, flexShrink: 0 }} />{cat}
                      </span>
                    ))}
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.68rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                      {['Beginner','Intermediate','Advanced','Expert'].map(l => {
                        const lc = LEVEL_CONFIG[l];
                        return <span key={l} style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                          <LevelDots level={l} />
                          <span style={{ color: lc.color, marginRight: '6px', fontSize: '0.65rem' }}>{l}</span>
                        </span>;
                      })}
                    </span>
                  </div>

                  {/* Grouped skill tags */}
                  {CATEGORY_ORDER.filter(cat => grouped[cat]?.length).map(cat => (
                    <div key={cat}>
                      <div style={{ fontSize: '0.67rem', fontWeight: 800, color: CATEGORY_CONFIG[cat].color, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '8px' }}>
                        {cat}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                        {grouped[cat].map((sk, i) => <SkillTag key={i} skill={sk} />)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Gaps tab */}
              {activeTab === 'gaps' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {sortedGaps.length === 0 ? (
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0' }}>No significant gaps identified.</p>
                  ) : (
                    sortedGaps.map((g, i) => <GapRow key={i} gap={g} />)
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

