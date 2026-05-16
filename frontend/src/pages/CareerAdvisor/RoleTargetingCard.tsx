import { useState } from 'react';
import { Crosshair, Briefcase, ChevronDown, ChevronUp } from 'lucide-react';
import { CareerResult, RoleMatch } from './types';

interface Props { result: CareerResult | null; }

const ROLE_COLORS = ['#a855f7', '#3b82f6', '#22c55e', '#f59e0b', '#6366f1'];

function RoleMatchRow({ match, color, rank }: { match: RoleMatch; color: string; rank: number }) {
  const [open, setOpen] = useState(rank === 0);

  return (
    <div style={{
      border: `1px solid ${color}${rank === 0 ? '45' : '25'}`,
      borderRadius: '12px',
      background: rank === 0 ? `${color}08` : 'rgba(255,255,255,0.01)',
      overflow: 'hidden',
      transition: 'border-color 0.2s',
    }}>
      {/* Header row */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '13px 16px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
      >
        {/* Rank badge */}
        <div style={{
          width: '26px', height: '26px', borderRadius: '8px',
          background: `${color}22`, border: `1.5px solid ${color}55`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <span style={{ fontSize: '0.68rem', fontWeight: 900, color, fontFamily: "'Space Grotesk', sans-serif" }}>
            #{rank + 1}
          </span>
        </div>

        {/* Role name + bar */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '5px' }}>
            <span style={{
              fontSize: '0.88rem', fontWeight: 700, color: 'var(--white)',
              fontFamily: "'Space Grotesk', sans-serif",
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {match.role}
            </span>
            <span style={{
              fontSize: '0.82rem', fontWeight: 800, color,
              fontFamily: "'Space Grotesk', sans-serif", flexShrink: 0, marginLeft: '10px',
            }}>
              {match.match_percent}%
            </span>
          </div>
          {/* Progress bar */}
          <div style={{ height: '5px', borderRadius: '99px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
            <div style={{
              height: '100%', borderRadius: '99px',
              width: `${match.match_percent}%`,
              background: `linear-gradient(90deg, ${color}cc, ${color})`,
              boxShadow: `0 0 8px ${color}66`,
              transition: 'width 0.8s cubic-bezier(0.4,0,0.2,1)',
            }} />
          </div>
        </div>

        {open
          ? <ChevronUp size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
          : <ChevronDown size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />}
      </button>

      {/* Reasons */}
      {open && match.reasons.length > 0 && (
        <div style={{ padding: '0 16px 14px', display: 'flex', flexDirection: 'column', gap: '6px', borderTop: `1px solid ${color}15` }}>
          <div style={{ fontSize: '0.66rem', fontWeight: 800, color, textTransform: 'uppercase', letterSpacing: '0.1em', margin: '10px 0 4px' }}>
            Why you match
          </div>
          {match.reasons.map((reason, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '9px', padding: '8px 11px', background: `${color}0a`, border: `1px solid ${color}18`, borderRadius: '8px' }}>
              <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: color, flexShrink: 0, marginTop: '6px' }} />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>{reason}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function RoleTargetingCard({ result }: Props) {
  const [open, setOpen] = useState(false);
  const hasResult = !!result;
  const matches = result?.role_matches ?? [];

  return (
    <div className="study-row-card">
      <div className="row-card-header" onClick={() => setOpen(!open)} style={{ cursor: 'pointer' }}>
        <div className="feature-card-icon purple-glow-icon"><Crosshair size={20} /></div>
        <div style={{ flex: 1 }}>
          <h3 className="feature-card-title">Role Targeting &amp; Match</h3>
          <p className="feature-card-subtitle">ML-powered career path prediction</p>
        </div>
        {hasResult && matches.length > 0 && (
          <span className="feature-badge purple-badge">{matches.length} Roles Found</span>
        )}
      </div>

      {open && (
        <div className="row-card-body">
          {!hasResult || matches.length === 0 ? (
            <div className="career-placeholder">
              <Briefcase size={32} className="career-placeholder-icon" />
              <p>Upload your CV to calculate your best-fit role matches.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {matches.map((m, i) => (
                <RoleMatchRow key={i} match={m} color={ROLE_COLORS[i] ?? '#a855f7'} rank={i} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

