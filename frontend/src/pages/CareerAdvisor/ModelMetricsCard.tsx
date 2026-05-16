import { useState, useEffect } from 'react';
import { BarChart2, ChevronDown, ChevronUp, RefreshCw, Loader2, AlertCircle, Trophy, Target, TrendingUp, Layers } from 'lucide-react';

interface ClassMetric {
  label: string;
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

interface Metrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  num_classes: number;
  train_size: number;
  test_size: number;
  total_size: number;
  top_classes: ClassMetric[];
  trained_at: string;
}

function MetricBar({ value, color }: { value: number; color: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      <div style={{ flex: 1, height: '6px', borderRadius: '6px', background: 'rgba(255,255,255,0.06)' }}>
        <div style={{ height: '100%', borderRadius: '6px', width: `${value}%`, background: color, transition: 'width 0.8s ease', boxShadow: `0 0 8px ${color}66` }} />
      </div>
      <span style={{ fontSize: '0.82rem', fontWeight: 700, color, minWidth: '44px', textAlign: 'right', fontFamily: "'Space Grotesk', sans-serif" }}>
        {value}%
      </span>
    </div>
  );
}

export default function ModelMetricsCard() {
  const [open, setOpen]         = useState(false);
  const [metrics, setMetrics]   = useState<Metrics | null>(null);
  const [loading, setLoading]   = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]       = useState('');

  useEffect(() => {
    if (open && !metrics) fetchMetrics();
  }, [open]);

  async function fetchMetrics() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('http://localhost:8000/api/career/metrics');
      if (!res.ok) throw new Error('not_found');
      setMetrics(await res.json());
    } catch {
      setError('not_found');
    } finally {
      setLoading(false);
    }
  }

  async function refresh() {
    setRefreshing(true);
    setError('');
    try {
      const res = await fetch('http://localhost:8000/api/career/metrics/refresh', { method: 'POST' });
      if (!res.ok) throw new Error('failed');
      setMetrics(await res.json());
    } catch {
      setError('Could not compute metrics. Make sure the model is trained.');
    } finally {
      setRefreshing(false);
    }
  }

  const trainedDate = metrics?.trained_at
    ? new Date(metrics.trained_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

  const scoreColor = (v: number) =>
    v >= 85 ? '#22c55e' : v >= 70 ? '#f59e0b' : '#ef4444';

  return (
    <div className="study-row-card">
      {/* ── Header ── */}
      <div className="row-card-header" onClick={() => setOpen(!open)} style={{ cursor: 'pointer' }}>
        <div className="feature-card-icon" style={{ background: 'rgba(168,85,247,0.12)', color: '#a855f7' }}>
          <BarChart2 size={20} />
        </div>
        <div style={{ flex: 1 }}>
          <h3 className="feature-card-title">ML Model Evaluation Metrics</h3>
          <p className="feature-card-subtitle">Accuracy · Precision · Recall · F1 Score</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {metrics && (
            <span className="feature-badge" style={{ background: 'rgba(168,85,247,0.12)', color: '#a855f7', border: '1px solid rgba(168,85,247,0.25)' }}>
              {metrics.accuracy}% acc
            </span>
          )}
        </div>
      </div>

      {open && (
        <div className="row-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Loading */}
          {loading && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '20px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              <Loader2 size={18} style={{ animation: 'spin 1s linear infinite', color: '#a855f7' }} />
              Computing evaluation metrics...
            </div>
          )}

          {/* Not found */}
          {!loading && error === 'not_found' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#f87171', fontSize: '0.84rem' }}>
                <AlertCircle size={14} /> No metrics file found. Click below to compute from the existing model.
              </div>
              <button
                onClick={refresh}
                disabled={refreshing}
                className="btn career-interview-btn"
                style={{ alignSelf: 'flex-start', padding: '10px 20px' }}
              >
                {refreshing
                  ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Computing...</>
                  : <><RefreshCw size={14} /> Compute Metrics</>}
              </button>
            </div>
          )}

          {/* Other error */}
          {!loading && error && error !== 'not_found' && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#f87171', fontSize: '0.84rem', padding: '10px 14px', background: 'rgba(239,68,68,0.06)', borderRadius: '10px', border: '1px solid rgba(239,68,68,0.15)' }}>
              <AlertCircle size={14} style={{ flexShrink: 0 }} /> {error}
            </div>
          )}

          {/* Metrics loaded */}
          {!loading && metrics && (
            <>
              {/* Top row — big accuracy + 3 stats */}
              <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>

                {/* Accuracy circle */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '120px', height: '120px', borderRadius: '50%', background: `${scoreColor(metrics.accuracy)}18`, border: `3px solid ${scoreColor(metrics.accuracy)}55`, flexShrink: 0 }}>
                  <span style={{ fontSize: '1.8rem', fontWeight: 800, color: scoreColor(metrics.accuracy), fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1 }}>{metrics.accuracy}%</span>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '4px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Accuracy</span>
                </div>

                {/* Training info chips */}
                <div style={{ display: 'flex', flex: 1, flexDirection: 'column', justifyContent: 'center', gap: '10px', minWidth: '160px' }}>
                  {[
                    { icon: <Layers size={14} />,    label: 'Job Categories',  value: metrics.num_classes, color: '#a855f7' },
                    { icon: <Target size={14} />,    label: 'Training Samples', value: metrics.train_size.toLocaleString(), color: '#3b82f6' },
                    { icon: <TrendingUp size={14} />, label: 'Test Samples',    value: metrics.test_size.toLocaleString(), color: '#22c55e' },
                  ].map(s => (
                    <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 14px', background: `${s.color}0d`, border: `1px solid ${s.color}22`, borderRadius: '10px' }}>
                      <span style={{ color: s.color }}>{s.icon}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', flex: 1 }}>{s.label}</span>
                      <span style={{ fontSize: '0.88rem', fontWeight: 700, color: s.color, fontFamily: "'Space Grotesk', sans-serif" }}>{s.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Precision / Recall / F1 bars */}
              <div style={{ padding: '18px 20px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: "'Space Grotesk', sans-serif" }}>
                  Weighted Averages
                </span>
                {[
                  { label: 'Precision', value: metrics.precision, color: '#3b82f6' },
                  { label: 'Recall',    value: metrics.recall,    color: '#22c55e' },
                  { label: 'F1 Score',  value: metrics.f1,        color: '#a855f7' },
                ].map(m => (
                  <div key={m.label} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', width: '70px', flexShrink: 0 }}>{m.label}</span>
                    <div style={{ flex: 1 }}><MetricBar value={m.value} color={m.color} /></div>
                  </div>
                ))}
              </div>

              {/* Top performing categories */}
              {metrics.top_classes.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Trophy size={14} color="#f59e0b" />
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: "'Space Grotesk', sans-serif" }}>
                      Top Predicted Categories
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {metrics.top_classes.slice(0, 6).map((c, i) => (
                      <div key={c.label} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '10px' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: i < 3 ? '#f59e0b' : 'var(--text-muted)', width: '16px', fontFamily: "'Space Grotesk', sans-serif" }}>#{i + 1}</span>
                        <span style={{ flex: 1, fontSize: '0.84rem', color: 'var(--white)', fontWeight: 500 }}>{c.label}</span>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          {[
                            { key: 'P', val: c.precision, color: '#3b82f6' },
                            { key: 'R', val: c.recall,    color: '#22c55e' },
                            { key: 'F1', val: c.f1,       color: '#a855f7' },
                          ].map(s => (
                            <span key={s.key} style={{ fontSize: '0.72rem', padding: '2px 7px', borderRadius: '6px', background: `${s.color}18`, color: s.color, fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif" }}>
                              {s.key} {s.val}%
                            </span>
                          ))}
                        </div>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{c.support} samples</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {trainedDate ? `Last evaluated: ${trainedDate}` : ''}
                </span>
                <button
                  onClick={refresh}
                  disabled={refreshing}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '6px 12px', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, transition: 'all 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(168,85,247,0.35)'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'}
                >
                  {refreshing
                    ? <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
                    : <RefreshCw size={12} />}
                  Refresh
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
