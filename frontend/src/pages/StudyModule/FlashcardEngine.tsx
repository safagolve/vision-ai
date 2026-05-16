import { useState, useEffect, useCallback } from 'react';
import {
  Brain, Sparkles, RotateCcw, Trash2, ChevronRight,
  CheckCircle2, Loader2, BookOpen, Zap, Trophy,
} from 'lucide-react';
import { useStudy } from '../../StudyContext';
import { useAuth } from '../../context/AuthContext';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Flashcard {
  id: number | string;
  front: string;
  back: string;
  source_filename: string;
  repetitions: number;
  easiness: number;
  interval: number;
  next_review: string;
  mastery?: string;
  is_due?: boolean;
}

type View = 'empty' | 'library' | 'review';

// ── SM-2 (TypeScript) — mirrors the Python implementation exactly ─────────────
// Used for localStorage-only cards (when user is not logged in).

function sm2Apply(card: Flashcard, quality: number): Partial<Flashcard> {
  let { repetitions, easiness, interval } = card;

  if (quality < 3) {
    repetitions = 0;
    interval    = 1;
  } else {
    if (repetitions === 0)      interval = 1;
    else if (repetitions === 1) interval = 6;
    else                        interval = Math.round(interval * easiness);
    repetitions += 1;
  }

  easiness = Math.max(1.3, easiness + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  easiness = Math.round(easiness * 10_000) / 10_000;

  const d = new Date();
  d.setDate(d.getDate() + interval);

  return {
    repetitions,
    easiness,
    interval,
    next_review:      d.toISOString().split('T')[0],
    last_reviewed_at: new Date().toISOString().split('T')[0],
  } as Partial<Flashcard>;
}

function masteryLabel(card: Flashcard): string {
  if (card.mastery) return card.mastery;
  if (card.repetitions === 0 && card.interval === 1) return 'new';
  if (card.interval < 7)  return 'learning';
  if (card.interval < 21) return 'reviewing';
  return 'mastered';
}

function isDue(card: Flashcard): boolean {
  const today = new Date().toISOString().split('T')[0];
  return card.next_review <= today;
}

// ── LocalStorage helpers ──────────────────────────────────────────────────────

const LS_KEY = 'vision_flashcards';

function lsLoad(): Flashcard[] {
  try { return JSON.parse(localStorage.getItem(LS_KEY) ?? '[]'); } catch { return []; }
}
function lsSave(cards: Flashcard[]) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(cards)); } catch {}
}
function getToken() {
  try { return localStorage.getItem('vision_auth_token'); } catch { return null; }
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function FlashcardEngine() {
  const { results } = useStudy();
  const { user }    = useAuth();

  const [view, setView]           = useState<View>('empty');
  const [cards, setCards]         = useState<Flashcard[]>([]);
  const [dueQueue, setDueQueue]   = useState<Flashcard[]>([]);
  const [idx, setIdx]             = useState(0);
  const [flipped, setFlipped]     = useState(false);
  const [generating, setGenerating] = useState(false);
  const [ratingCard, setRatingCard] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  // ── Load cards on mount / auth change ──────────────────────────────────────

  const loadCards = useCallback(async () => {
    const token = getToken();
    if (user && token) {
      try {
        const res = await fetch('http://localhost:8000/api/flashcards/', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setCards(data.cards);
          setView(data.cards.length > 0 ? 'library' : 'empty');
          return;
        }
      } catch {}
    }
    // Fallback: localStorage (covers no-auth, expired token, network errors)
    const local = lsLoad();
    setCards(local);
    setView(local.length > 0 ? 'library' : 'empty');
  }, [user]);

  useEffect(() => { loadCards(); }, [loadCards]);

  // ── Generate flashcards from all uploaded PDFs ────────────────────────────

  async function handleGenerate() {
    if (!results.length) return;
    setGenerating(true);

    const token      = getToken();
    const localCards: Flashcard[] = [];  // cards not saved to DB

    for (const result of results) {
      try {
        const res = await fetch('http://localhost:8000/api/flashcards/generate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            filename: result.filename,
            text:     result.text_preview,
            count:    12,
          }),
        });
        if (!res.ok) continue;

        const data = await res.json();

        if (!data.saved_to_db) {
          // Backend didn't save — assign local IDs and queue for localStorage
          const localised = (data.cards as any[]).map(c => ({
            ...c,
            id:          `ls_${Math.random().toString(36).slice(2)}`,
            repetitions: 0,
            easiness:    2.5,
            interval:    1,
            next_review: today,
          } as Flashcard));
          localCards.push(...localised);
        }
        // saved_to_db: true → backend already persisted them, loadCards() will fetch
      } catch {}
    }

    // Always save localStorage cards when backend didn't persist them,
    // regardless of React auth state (token may be expired while user object exists)
    if (localCards.length > 0) {
      const existing    = lsLoad();
      const existingSet = new Set(existing.map(c => c.front));
      const merged      = [...existing, ...localCards.filter(c => !existingSet.has(c.front))];
      lsSave(merged);
    }

    await loadCards();
    setGenerating(false);
  }

  // ── Start review session (only due cards) ────────────────────────────────

  function startReview() {
    const due = cards.filter(isDue);
    if (!due.length) return;
    setDueQueue(due);
    setIdx(0);
    setFlipped(false);
    setView('review');
  }

  // ── Rate current card ─────────────────────────────────────────────────────

  async function rateCard(quality: number) {
    const card = dueQueue[idx];
    if (!card || ratingCard) return;
    setRatingCard(true);

    if (user && typeof card.id === 'number') {
      const token = getToken();
      try {
        await fetch(`http://localhost:8000/api/flashcards/${card.id}/review`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token ?? ''}`,
          },
          body: JSON.stringify({ quality }),
        });
      } catch {}
    } else {
      // SM-2 in TypeScript for localStorage cards
      const updated = sm2Apply(card, quality);
      const all     = lsLoad();
      lsSave(all.map(c => (c.id === card.id ? { ...c, ...updated } : c)));
    }

    // Advance queue
    if (idx < dueQueue.length - 1) {
      setIdx(i => i + 1);
      setFlipped(false);
    } else {
      await loadCards();
      setView('library');
    }
    setRatingCard(false);
  }

  // ── Delete card ───────────────────────────────────────────────────────────

  async function deleteCard(id: number | string) {
    if (user && typeof id === 'number') {
      const token = getToken();
      try {
        await fetch(`http://localhost:8000/api/flashcards/${id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token ?? ''}` },
        });
      } catch {}
    } else {
      lsSave(lsLoad().filter(c => c.id !== id));
    }
    await loadCards();
  }

  // ── Derived values ────────────────────────────────────────────────────────

  const dueCount     = cards.filter(isDue).length;
  const masteredCount = cards.filter(c => masteryLabel(c) === 'mastered').length;
  const currentCard  = dueQueue[idx];
  const progress     = dueQueue.length > 0 ? ((idx) / dueQueue.length) * 100 : 0;

  const RATINGS = [
    { q: 1, label: 'Forgot',  color: '#f87171' },
    { q: 2, label: 'Hard',    color: '#fb923c' },
    { q: 3, label: 'OK',      color: '#fbbf24' },
    { q: 4, label: 'Good',    color: '#4ade80' },
    { q: 5, label: 'Easy',    color: '#818cf8' },
  ];

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="study-row-card">

      {/* ── Empty state ── */}
      {view === 'empty' && (
        <div className="fc-empty">
          <div className="fc-empty-icon"><Brain size={30} /></div>
          <h3 className="fc-empty-title">No Flashcards Yet</h3>
          <p className="fc-empty-sub">
            {results.length > 0
              ? 'Generate flashcards from your uploaded PDFs — no AI API needed, runs locally.'
              : 'Upload PDFs in Zone 01 first, then come back to generate flashcards.'}
          </p>
          {results.length > 0 && (
            <button
              className="btn"
              onClick={handleGenerate}
              disabled={generating}
              style={{ marginTop: '8px' }}
            >
              {generating
                ? <><Loader2 size={14} className="animate-spin" /> Generating…</>
                : <><Sparkles size={14} /> Generate Flashcards</>}
            </button>
          )}
          {!user && (
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '12px' }}>
              Sign in to sync cards across devices
            </p>
          )}
        </div>
      )}

      {/* ── Library view ── */}
      {view === 'library' && (
        <div style={{ padding: '20px 24px 28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Stats row */}
          <div className="fc-stats-row">
            <div className="fc-stat">
              <span className="fc-stat-num" style={{ color: '#818cf8' }}>{cards.length}</span>
              <span className="fc-stat-label">Total</span>
            </div>
            <div className="fc-stat-divider" />
            <div className="fc-stat">
              <span className="fc-stat-num" style={{ color: '#f59e0b' }}>{dueCount}</span>
              <span className="fc-stat-label">Due Today</span>
            </div>
            <div className="fc-stat-divider" />
            <div className="fc-stat">
              <span className="fc-stat-num" style={{ color: '#4ade80' }}>{masteredCount}</span>
              <span className="fc-stat-label">Mastered</span>
            </div>

            {/* Action buttons */}
            <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px' }}>
              {dueCount > 0 && (
                <button className="btn" onClick={startReview}>
                  <Zap size={14} /> Review {dueCount} Due
                </button>
              )}
              {results.length > 0 && (
                <button className="btn btn-secondary" onClick={handleGenerate} disabled={generating}>
                  {generating
                    ? <><Loader2 size={13} className="animate-spin" /> Generating…</>
                    : <><RotateCcw size={13} /> Regenerate</>}
                </button>
              )}
            </div>
          </div>

          {/* Card grid */}
          <div className="fc-card-grid">
            {cards.map(card => {
              const ml     = masteryLabel(card);
              const due    = isDue(card);
              const mlColor = ml === 'mastered' ? '#4ade80'
                            : ml === 'reviewing' ? '#818cf8'
                            : ml === 'learning'  ? '#f59e0b'
                            : 'var(--text-muted)';
              return (
                <div key={String(card.id)} className={`fc-lib-card ${due ? 'fc-lib-card--due' : ''}`}>
                  <div className="fc-lib-card-top">
                    <span className="fc-lib-badge" style={{ color: mlColor, borderColor: `${mlColor}40`, background: `${mlColor}10` }}>
                      {ml}
                    </span>
                    <button className="doc-card-delete" onClick={() => deleteCard(card.id)}>
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <p className="fc-lib-front">{card.front}</p>
                  <div className="fc-lib-footer">
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                      {due ? '📅 Due today' : `Next: ${card.next_review}`}
                    </span>
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                      {card.interval}d interval
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {dueCount === 0 && cards.length > 0 && (
            <div className="fc-all-done">
              <CheckCircle2 size={20} color="#4ade80" />
              <span>All caught up! Come back tomorrow for your next review.</span>
            </div>
          )}

          {!user && (
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              Saved locally · Sign in to sync across devices
            </p>
          )}
        </div>
      )}

      {/* ── Review mode ── */}
      {view === 'review' && currentCard && (
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              className="btn btn-secondary"
              style={{ padding: '5px 12px', fontSize: '0.78rem' }}
              onClick={() => { loadCards(); setView('library'); }}
            >
              ← Back
            </button>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Card {idx + 1} of {dueQueue.length}
            </span>
            <div className="fc-progress-bar">
              <div className="fc-progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <Trophy size={15} color="#f59e0b" />
          </div>

          {/* Flip card */}
          <div className="fc-scene" onClick={() => setFlipped(f => !f)}>
            <div className={`fc-card ${flipped ? 'fc-card--flipped' : ''}`}>
              {/* Front */}
              <div className="fc-face fc-front">
                <div className="fc-face-label">Question</div>
                <p className="fc-face-text">{currentCard.front}</p>
                <div className="fc-face-hint">
                  <ChevronRight size={12} /> Click to reveal answer
                </div>
              </div>
              {/* Back */}
              <div className="fc-face fc-back">
                <div className="fc-face-label" style={{ color: '#818cf8' }}>Answer</div>
                <p className="fc-face-text" style={{ fontSize: '0.88rem', color: 'var(--text-main)' }}>
                  {currentCard.back}
                </p>
                <div className="fc-face-source">
                  <BookOpen size={10} /> {currentCard.source_filename}
                </div>
              </div>
            </div>
          </div>

          {/* Rating buttons — only shown after flip */}
          {flipped && (
            <div>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'center', marginBottom: '10px' }}>
                How well did you remember?
              </p>
              <div className="fc-ratings">
                {RATINGS.map(r => (
                  <button
                    key={r.q}
                    className="fc-rating-btn"
                    style={{ '--rating-color': r.color } as React.CSSProperties}
                    onClick={() => rateCard(r.q)}
                    disabled={ratingCard}
                  >
                    <span className="fc-rating-q">{r.q}</span>
                    <span className="fc-rating-label">{r.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
