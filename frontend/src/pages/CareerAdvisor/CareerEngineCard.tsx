import { useState, useRef } from 'react';
import {
  Upload, FileText, Sparkles, Loader2, BookOpen,
  ChevronDown, ChevronUp, Trash2, PlusCircle, CheckCircle2,
  AlertCircle, TrendingUp,
} from 'lucide-react';
import { CareerResult, saveCareer } from './types';
import MarkdownContent from '../../components/MarkdownContent';
import { loadProfile } from '../Profile/types';
import { useAuth } from '../../context/AuthContext';

interface Props {
  result: CareerResult | null;
  onResult: (r: CareerResult) => void;
  onDelete: () => void;
}

const ANALYSIS_STEPS = [
  'Extracting skills and experience from CV',
  'Predicting best-fit career roles via ML',
  'Running skill gap analysis',
  'Calculating readiness score',
];

export default function CareerEngineCard({ result, onResult, onDelete }: Props) {
  const { user } = useAuth();
  const [pendingFile, setPendingFile]   = useState<File | null>(null);
  const [isLoading, setIsLoading]       = useState(false);
  const [dragOver, setDragOver]         = useState(false);
  const [engineOpen, setEngineOpen]     = useState(true);
  const [summaryOpen, setSummaryOpen]   = useState(false);
  const [error, setError]               = useState<string | null>(null);
  const [step, setStep]                 = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const hasResult = !!result;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) { setPendingFile(e.target.files[0]); setError(null); }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f && (f.name.endsWith('.pdf') || f.name.endsWith('.txt'))) { setPendingFile(f); setError(null); }
  };

  const handleAnalyse = async () => {
    if (!pendingFile) return;
    setIsLoading(true);
    setError(null);
    setStep(0);

    // Animate through steps while waiting
    const interval = setInterval(() => setStep(s => (s < ANALYSIS_STEPS.length - 1 ? s + 1 : s)), 3500);

    const profile = loadProfile(user?.id);
    const fd = new FormData();
    fd.append('file', pendingFile);
    fd.append('career_goal', profile.careerGoal || '');
    fd.append('modules_json', JSON.stringify(profile.modules || []));
    fd.append('interests_json', JSON.stringify(profile.interests || []));

    try {
      const res = await fetch('http://localhost:8000/api/career/upload', { method: 'POST', body: fd });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'Unknown error' }));
        throw new Error(err.detail || `Server error ${res.status}`);
      }
      const data = await res.json();
      onResult(data);
      saveCareer(data);
      setPendingFile(null);
      setSummaryOpen(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      clearInterval(interval);
      setIsLoading(false);
      setStep(0);
    }
  };

  const handleDelete = async () => {
    try { await fetch('http://localhost:8000/api/career/session', { method: 'DELETE' }); } catch {}
    onDelete();
    saveCareer(null);
    setPendingFile(null);
    setError(null);
    setSummaryOpen(false);
  };

  const readiness = result?.skill_analysis?.readiness_score;
  const readinessColor = readiness === undefined ? '#3b82f6'
    : readiness >= 80 ? '#22c55e'
    : readiness >= 60 ? '#3b82f6'
    : readiness >= 40 ? '#f59e0b'
    : '#ef4444';

  return (
    <div className="study-row-card">
      {/* ── Header ── */}
      <div className="row-card-header" onClick={() => setEngineOpen(o => !o)} style={{ cursor: 'pointer' }}>
        <div className="feature-card-icon orange-glow-icon"><Sparkles size={20} /></div>
        <div style={{ flex: 1 }}>
          <h3 className="feature-card-title">Career Analysis Engine</h3>
          <p className="feature-card-subtitle">Powered by Groq LLaMA 3.3 70B + ML Role Matching</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {hasResult && <span className="feature-badge">CV Active</span>}
          {engineOpen
            ? <ChevronUp size={16} color="var(--text-muted)" />
            : <ChevronDown size={16} color="var(--text-muted)" />}
        </div>
      </div>

      {engineOpen && (
        <div className="row-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {/* ── Result banner ── */}
          {hasResult && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>

              {/* Role + readiness row */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap',
                padding: '14px 18px',
                background: 'rgba(99,102,241,0.05)',
                border: '1px solid rgba(99,102,241,0.2)',
                borderRadius: '14px',
              }}>
                <CheckCircle2 size={18} color="#22c55e" style={{ flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '3px' }}>
                    Predicted Role
                  </div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--white)', fontFamily: "'Space Grotesk', sans-serif", overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {result!.predicted_role !== 'Unknown' ? result!.predicted_role : '— See Role Targeting below —'}
                  </div>
                </div>

                {readiness !== undefined && (
                  <div style={{ textAlign: 'center', flexShrink: 0, padding: '6px 14px', background: `${readinessColor}12`, border: `1px solid ${readinessColor}30`, borderRadius: '10px' }}>
                    <div style={{ fontSize: '0.6rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '2px' }}>
                      Readiness
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '2px' }}>
                      <TrendingUp size={12} color={readinessColor} />
                      <span style={{ fontSize: '1.35rem', fontWeight: 900, color: readinessColor, fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1 }}>
                        {readiness}
                      </span>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>/100</span>
                    </div>
                  </div>
                )}

                <button className="pdf-delete-btn" title="Remove CV" onClick={e => { e.stopPropagation(); handleDelete(); }}>
                  <Trash2 size={13} />
                </button>
              </div>

              {/* Skill summary expandable */}
              <div style={{ border: '1px solid rgba(255,255,255,0.07)', borderRadius: '12px', overflow: 'hidden' }}>
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '11px 14px', cursor: 'pointer', background: 'rgba(255,255,255,0.02)', userSelect: 'none' }}
                  onClick={() => setSummaryOpen(o => !o)}
                >
                  <FileText size={14} color="var(--orange)" style={{ flexShrink: 0 }} />
                  <span style={{ flex: 1, fontSize: '0.85rem', fontWeight: 600, fontFamily: "'Space Grotesk', sans-serif", color: 'var(--white)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {result!.filename}
                  </span>
                  <span className="pdf-word-count">AI Skill Summary</span>
                  {summaryOpen ? <ChevronUp size={14} color="var(--text-muted)" /> : <ChevronDown size={14} color="var(--text-muted)" />}
                </div>
                {summaryOpen && (
                  <div style={{ padding: '14px 16px 18px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    <MarkdownContent content={result!.skill_summary} />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Inline error ── */}
          {error && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px 16px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: '12px' }}>
              <AlertCircle size={16} color="#ef4444" style={{ flexShrink: 0, marginTop: '1px' }} />
              <span style={{ fontSize: '0.84rem', color: '#f87171', lineHeight: 1.5 }}>{error}</span>
            </div>
          )}

          {/* ── Pending file ── */}
          {pendingFile && !isLoading && (
            <div className="pending-files-list">
              <div className="pending-file-item">
                <FileText size={13} style={{ color: 'var(--orange)', flexShrink: 0 }} />
                <span className="pending-file-name">{pendingFile.name}</span>
                <span className="pdf-word-count">{(pendingFile.size / 1024).toFixed(0)} KB</span>
                <button className="pdf-delete-btn" title="Remove" onClick={() => setPendingFile(null)}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          )}

          {/* ── Upload zone ── */}
          {!isLoading && (
            <div
              className={`upload-inline ${dragOver ? 'drag-active' : ''} ${hasResult || pendingFile ? 'upload-inline-compact' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".pdf,.txt" style={{ display: 'none' }} />
              <div className="upload-inline-icon">
                {hasResult || pendingFile
                  ? <PlusCircle size={20} color="var(--orange)" />
                  : <Upload size={20} color="var(--text-muted)" />}
              </div>
              <div className="upload-inline-text">
                {hasResult || pendingFile
                  ? <><strong>Upload new CV</strong><span className="text-muted">&nbsp;· click or drop — PDF or TXT</span></>
                  : <><strong>Drop your resume here</strong><span className="text-muted">&nbsp;· PDF or TXT · up to 10 MB</span></>}
              </div>
              <button className="btn btn-secondary upload-inline-btn" onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                <BookOpen size={15} />{hasResult ? 'New CV' : 'Browse'}
              </button>
            </div>
          )}

          {/* ── Analyse / Cancel buttons ── */}
          {pendingFile && !isLoading && (
            <div className="upload-action-bar">
              <button className="btn upload-inline-btn" onClick={handleAnalyse}>
                <Sparkles size={15} /> Analyse CV
              </button>
              <button className="btn btn-secondary upload-inline-btn" onClick={() => { setPendingFile(null); setError(null); }}>
                <Trash2 size={15} /> Cancel
              </button>
            </div>
          )}

          {/* ── Loading state with steps ── */}
          {isLoading && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px 22px', background: 'rgba(99,102,241,0.03)', border: '1px solid rgba(99,102,241,0.12)', borderRadius: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                <Loader2 size={18} className="animate-spin" style={{ color: 'var(--orange)', flexShrink: 0 }} />
                <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--white)', fontFamily: "'Space Grotesk', sans-serif" }}>
                  Analysing your CV…
                </span>
              </div>
              {ANALYSIS_STEPS.map((s, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', opacity: i <= step ? 1 : 0.3, transition: 'opacity 0.4s' }}>
                  {i < step
                    ? <CheckCircle2 size={13} color="#22c55e" style={{ flexShrink: 0 }} />
                    : i === step
                    ? <Loader2 size={13} className="animate-spin" style={{ color: 'var(--orange)', flexShrink: 0 }} />
                    : <div style={{ width: 13, height: 13, borderRadius: '50%', border: '1.5px solid rgba(255,255,255,0.15)', flexShrink: 0 }} />}
                  <span style={{ fontSize: '0.8rem', color: i <= step ? 'var(--text-main)' : 'var(--text-muted)' }}>{s}</span>
                </div>
              ))}
            </div>
          )}

        </div>
      )}
    </div>
  );
}

