import { useState, useEffect, useRef } from 'react';
import { User, BookOpen, Sparkles, Target, Plus, Trash2, Check, Pencil } from 'lucide-react';
import {
  UserProfile, Module, loadProfile, saveProfile,
  getInitials, GRADE_OPTIONS, YEAR_OPTIONS, INTEREST_SUGGESTIONS
} from './types';
import { useAuth } from '../../context/AuthContext';

const API = 'http://localhost:8000';
function randomId() { return Math.random().toString(36).slice(2, 9); }

export default function Profile() {
  const { user: authUser, token } = useAuth();

  const [profile, setProfile] = useState<UserProfile>(() => {
    const saved = loadProfile(authUser?.id);
    return {
      ...saved,
      name:  saved.name  || authUser?.name  || '',
      email: saved.email || authUser?.email || '',
    };
  });
  const [saved, setSaved] = useState(false);
  const [newInterest, setNewInterest] = useState('');
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialLoad = useRef(false);

  // On login: fetch profile from backend and merge
  useEffect(() => {
    if (!token || !authUser?.id) {
      const local = loadProfile(authUser?.id);
      setProfile({ ...local, name: local.name || authUser?.name || '', email: local.email || authUser?.email || '' });
      initialLoad.current = false;
      return;
    }
    initialLoad.current = false;
    fetch(`${API}/api/auth/profile`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        const local = loadProfile(authUser.id);
        const merged: UserProfile = {
          name:       local.name       || authUser.name  || '',
          email:      local.email      || authUser.email || '',
          university: data?.university || local.university || '',
          year:       data?.year       || local.year       || '2nd Year',
          modules:    data?.modules?.length ? data.modules : local.modules,
          interests:  data?.interests?.length ? data.interests : local.interests,
          careerGoal: data?.careerGoal || local.careerGoal || '',
        };
        setProfile(merged);
        saveProfile(merged, authUser.id);
        initialLoad.current = true;
      })
      .catch(() => { initialLoad.current = true; });
  }, [authUser?.id, token]);

  // Debounced auto-save (localStorage + backend)
  useEffect(() => {
    if (!initialLoad.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveProfile(profile, authUser?.id);
      if (token) {
        fetch(`${API}/api/auth/profile`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            university: profile.university,
            year:       profile.year,
            modules:    profile.modules,
            interests:  profile.interests,
            careerGoal: profile.careerGoal,
          }),
        }).catch(() => {});
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    }, 800);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [profile]);

  function update(patch: Partial<UserProfile>) {
    setProfile(prev => ({ ...prev, ...patch }));
  }

  // Modules
  function addModule() {
    update({ modules: [...profile.modules, { id: randomId(), name: '', code: '', grade: 'In Progress', status: 'active' }] });
  }
  function removeModule(id: string) {
    update({ modules: profile.modules.filter(m => m.id !== id) });
  }
  function patchModule(id: string, patch: Partial<Module>) {
    update({ modules: profile.modules.map(m => m.id === id ? { ...m, ...patch } : m) });
  }

  // Interests
  function toggleInterest(tag: string) {
    const has = profile.interests.includes(tag);
    update({ interests: has ? profile.interests.filter(i => i !== tag) : [...profile.interests, tag] });
  }
  function addCustomInterest() {
    const t = newInterest.trim();
    if (t && !profile.interests.includes(t)) {
      update({ interests: [...profile.interests, t] });
    }
    setNewInterest('');
  }

  const initials = getInitials(profile.name);
  const activeModules = profile.modules.filter(m => m.status === 'active');
  const completedModules = profile.modules.filter(m => m.status === 'completed');

  return (
    <div className="profile-page">

      {/* ── Page header ── */}
      <div className="profile-page-header">
        <h2 className="profile-page-title">My Profile</h2>
        <div className={`profile-save-badge ${saved ? 'visible' : ''}`}>
          <Check size={12} /> Saved
        </div>
      </div>

      <div className="profile-grid">

        {/* ── Left column ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Avatar + basic info */}
          <div className="profile-card">
            <div className="profile-avatar-wrap">
              <div className="profile-avatar">{initials}</div>
              {profile.name && <span className="profile-avatar-name">{profile.name}</span>}
              <span className="profile-avatar-year">{profile.year}</span>
            </div>

            <div className="profile-fields">
              <div className="profile-field">
                <label>Full Name</label>
                <input
                  className="profile-input"
                  value={profile.name}
                  onChange={e => update({ name: e.target.value })}
                  placeholder="Your name"
                />
              </div>
              <div className="profile-field">
                <label>University / Institution</label>
                <input
                  className="profile-input"
                  value={profile.university}
                  onChange={e => update({ university: e.target.value })}
                  placeholder="e.g. Anadolu University"
                />
              </div>
              <div className="profile-field">
                <label>Email</label>
                <input
                  className="profile-input"
                  type="email"
                  value={profile.email}
                  onChange={e => update({ email: e.target.value })}
                  placeholder="your@email.com"
                />
              </div>
              <div className="profile-field">
                <label>Year of Study</label>
                <select
                  className="profile-input profile-select"
                  value={profile.year}
                  onChange={e => update({ year: e.target.value })}
                >
                  {YEAR_OPTIONS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Career goal */}
          <div className="profile-card">
            <div className="profile-section-header">
              <div className="profile-section-icon" style={{ background: 'rgba(168,85,247,0.12)' }}>
                <Target size={16} color="#a855f7" />
              </div>
              <h3 className="profile-section-title">Career Goal</h3>
            </div>
            <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: 1.5 }}>
              Set a target role — used by Career Engine to personalise recommendations.
            </p>
            <input
              className="profile-input"
              value={profile.careerGoal}
              onChange={e => update({ careerGoal: e.target.value })}
              placeholder="e.g. Full-Stack Developer, Data Scientist..."
            />
          </div>

        </div>

        {/* ── Right column ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Enrolled modules */}
          <div className="profile-card">
            <div className="profile-section-header">
              <div className="profile-section-icon" style={{ background: 'rgba(59,130,246,0.12)' }}>
                <BookOpen size={16} color="#3b82f6" />
              </div>
              <h3 className="profile-section-title">Enrolled Modules</h3>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px', alignItems: 'center' }}>
                {profile.modules.length > 0 && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {activeModules.length} active · {completedModules.length} done
                  </span>
                )}
                <button className="profile-add-btn" onClick={addModule}>
                  <Plus size={13} /> Add
                </button>
              </div>
            </div>

            {profile.modules.length === 0 ? (
              <div className="profile-empty">
                <BookOpen size={28} style={{ opacity: 0.2 }} />
                <p>No modules added yet. Click "Add" to get started.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                {/* Active modules */}
                {activeModules.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span className="profile-module-group-label" style={{ color: '#3b82f6' }}>Active</span>
                    {activeModules.map(m => (
                      <ModuleRow key={m.id} module={m} onPatch={patchModule} onRemove={removeModule} />
                    ))}
                  </div>
                )}
                {/* Completed modules */}
                {completedModules.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: activeModules.length ? '8px' : 0 }}>
                    <span className="profile-module-group-label" style={{ color: '#22c55e' }}>Completed</span>
                    {completedModules.map(m => (
                      <ModuleRow key={m.id} module={m} onPatch={patchModule} onRemove={removeModule} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Interests */}
          <div className="profile-card">
            <div className="profile-section-header">
              <div className="profile-section-icon" style={{ background: 'rgba(99,102,241,0.12)' }}>
                <Sparkles size={16} color="#6366f1" />
              </div>
              <h3 className="profile-section-title">Interests</h3>
            </div>

            {/* Suggestions */}
            <div className="profile-tags-wrap" style={{ marginBottom: '12px' }}>
              {INTEREST_SUGGESTIONS.map(tag => {
                const active = profile.interests.includes(tag);
                return (
                  <button
                    key={tag}
                    onClick={() => toggleInterest(tag)}
                    className={`profile-interest-tag ${active ? 'active' : ''}`}
                  >
                    {active && <Check size={11} style={{ flexShrink: 0 }} />}
                    {tag}
                  </button>
                );
              })}
            </div>

            {/* Custom interests (user-added, not in suggestions) */}
            {profile.interests.filter(i => !INTEREST_SUGGESTIONS.includes(i)).length > 0 && (
              <div className="profile-tags-wrap" style={{ marginBottom: '12px' }}>
                {profile.interests.filter(i => !INTEREST_SUGGESTIONS.includes(i)).map(tag => (
                  <button key={tag} onClick={() => toggleInterest(tag)} className="profile-interest-tag active">
                    <Check size={11} style={{ flexShrink: 0 }} /> {tag}
                  </button>
                ))}
              </div>
            )}

            {/* Add custom */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                className="profile-input"
                style={{ flex: 1 }}
                value={newInterest}
                onChange={e => setNewInterest(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addCustomInterest()}
                placeholder="Add custom interest..."
              />
              <button className="profile-add-btn" onClick={addCustomInterest} style={{ flexShrink: 0 }}>
                <Plus size={13} /> Add
              </button>
            </div>
          </div>

          {/* Stats summary */}
          {profile.modules.length > 0 && (
            <div className="profile-card" style={{ background: 'rgba(59,130,246,0.04)', borderColor: 'rgba(59,130,246,0.12)' }}>
              <div className="profile-section-header" style={{ marginBottom: '14px' }}>
                <div className="profile-section-icon" style={{ background: 'rgba(59,130,246,0.12)' }}>
                  <User size={16} color="#3b82f6" />
                </div>
                <h3 className="profile-section-title">Academic Summary</h3>
              </div>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                {[
                  { label: 'Total Modules', value: profile.modules.length, color: '#3b82f6' },
                  { label: 'Active', value: activeModules.length, color: '#f59e0b' },
                  { label: 'Completed', value: completedModules.length, color: '#22c55e' },
                  { label: 'Interests', value: profile.interests.length, color: '#a855f7' },
                ].map(s => (
                  <div key={s.label} style={{ flex: 1, minWidth: '80px', padding: '12px', background: 'rgba(255,255,255,0.03)', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: s.color, fontFamily: "'Space Grotesk', sans-serif" }}>{s.value}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

// ── Module row sub-component ──
interface ModuleRowProps {
  module: Module;
  onPatch: (id: string, p: Partial<Module>) => void;
  onRemove: (id: string) => void;
}

function ModuleRow({ module: m, onPatch, onRemove }: ModuleRowProps) {
  const gradeColor: Record<string, string> = {
    'A+': '#22c55e', 'A': '#22c55e', 'A-': '#4ade80',
    'B+': '#3b82f6', 'B': '#3b82f6', 'B-': '#60a5fa',
    'C+': '#f59e0b', 'C': '#f59e0b', 'C-': '#fbbf24',
    'D': '#6366f1', 'F': '#ef4444', 'In Progress': '#64748b',
  };

  return (
    <div className="profile-module-row">
      <div style={{ display: 'flex', gap: '8px', flex: 1, minWidth: 0, flexWrap: 'wrap' }}>
        <input
          className="profile-input profile-module-input"
          value={m.name}
          onChange={e => onPatch(m.id, { name: e.target.value })}
          placeholder="Module name"
          style={{ flex: 2, minWidth: '120px' }}
        />
        <input
          className="profile-input profile-module-input"
          value={m.code}
          onChange={e => onPatch(m.id, { code: e.target.value })}
          placeholder="Code"
          style={{ flex: 0.7, minWidth: '70px' }}
        />
        <select
          className="profile-input profile-select profile-module-input"
          value={m.grade}
          onChange={e => onPatch(m.id, { grade: e.target.value })}
          style={{ flex: 0.8, minWidth: '90px', color: gradeColor[m.grade] ?? 'var(--text-main)' }}
        >
          {GRADE_OPTIONS.map(g => (
            <option key={g} value={g} style={{ color: gradeColor[g] ?? 'inherit' }}>{g}</option>
          ))}
        </select>
      </div>
      <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
        <button
          onClick={() => onPatch(m.id, { status: m.status === 'active' ? 'completed' : 'active' })}
          title={m.status === 'active' ? 'Mark as completed' : 'Mark as active'}
          className={`profile-status-btn ${m.status === 'completed' ? 'completed' : ''}`}
        >
          <Pencil size={11} />
          {m.status === 'active' ? 'Active' : 'Done'}
        </button>
        <button onClick={() => onRemove(m.id)} className="profile-remove-btn" title="Remove">
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

