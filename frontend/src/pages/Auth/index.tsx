import { useState, FormEvent } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Flame, Mail, Lock, User, Eye, EyeOff, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

type Tab = 'login' | 'register';

export default function AuthPage() {
  const { login } = useAuth();
  const navigate   = useNavigate();
  const location   = useLocation();
  const from       = (location.state as any)?.from ?? '/';

  const [tab, setTab]         = useState<Tab>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');
  const [showPw, setShowPw]   = useState(false);

  // Form fields
  const [name, setName]       = useState('');
  const [email, setEmail]     = useState('');
  const [password, setPw]     = useState('');
  const [confirm, setConfirm] = useState('');

  function switchTab(t: Tab) {
    setTab(t);
    setError('');
    setSuccess('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (tab === 'register') {
      if (!name.trim())              return setError('Please enter your name.');
      if (password.length < 6)       return setError('Password must be at least 6 characters.');
      if (password !== confirm)      return setError('Passwords do not match.');
    }

    setLoading(true);
    try {
      const endpoint = tab === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = tab === 'login'
        ? { email, password }
        : { name: name.trim(), email, password };

      const res = await fetch(`http://localhost:8000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.detail ?? 'Something went wrong.');
        return;
      }

      login(data.access_token, data.user);

      if (tab === 'register') {
        setSuccess(`Welcome, ${data.user.name}! Redirecting...`);
        setTimeout(() => navigate(from, { replace: true }), 1000);
      } else {
        navigate(from, { replace: true });
      }
    } catch {
      setError('Could not connect to server. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  }

  const pwStrength = password.length === 0 ? 0
    : password.length < 6 ? 1
    : password.length < 10 ? 2
    : 3;
  const pwColors = ['', '#ef4444', '#f59e0b', '#22c55e'];
  const pwLabels = ['', 'Weak', 'Fair', 'Strong'];

  return (
    <div className="auth-page">
      {/* Background blobs */}
      <div className="auth-blob auth-blob-1" />
      <div className="auth-blob auth-blob-2" />

      <div className="auth-card glass-panel">

        {/* Logo */}
        <div className="auth-logo">
          <div className="logo-icon"><Flame size={22} strokeWidth={2.5} /></div>
          <span className="logo-text">VISION</span>
        </div>

        <p className="auth-tagline">Your AI-powered study & career platform</p>

        {/* Tabs */}
        <div className="auth-tabs">
          <button className={`auth-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => switchTab('login')}>
            Sign In
          </button>
          <button className={`auth-tab ${tab === 'register' ? 'active' : ''}`} onClick={() => switchTab('register')}>
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">

          {/* Name — register only */}
          {tab === 'register' && (
            <div className="auth-field">
              <label>Full Name</label>
              <div className="auth-input-wrap">
                <User size={16} className="auth-input-icon" />
                <input
                  type="text"
                  placeholder="Your name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  autoFocus
                />
              </div>
            </div>
          )}

          {/* Email */}
          <div className="auth-field">
            <label>Email</label>
            <div className="auth-input-wrap">
              <Mail size={16} className="auth-input-icon" />
              <input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoFocus={tab === 'login'}
              />
            </div>
          </div>

          {/* Password */}
          <div className="auth-field">
            <label>Password</label>
            <div className="auth-input-wrap">
              <Lock size={16} className="auth-input-icon" />
              <input
                type={showPw ? 'text' : 'password'}
                placeholder={tab === 'register' ? 'At least 6 characters' : 'Your password'}
                value={password}
                onChange={e => setPw(e.target.value)}
                required
              />
              <button type="button" className="auth-pw-toggle" onClick={() => setShowPw(!showPw)}>
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {/* Strength bar — register only */}
            {tab === 'register' && password.length > 0 && (
              <div className="auth-pw-strength">
                <div className="auth-pw-bars">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="auth-pw-bar" style={{ background: i <= pwStrength ? pwColors[pwStrength] : 'rgba(255,255,255,0.08)' }} />
                  ))}
                </div>
                <span style={{ fontSize: '0.72rem', color: pwColors[pwStrength] }}>{pwLabels[pwStrength]}</span>
              </div>
            )}
          </div>

          {/* Confirm password — register only */}
          {tab === 'register' && (
            <div className="auth-field">
              <label>Confirm Password</label>
              <div className="auth-input-wrap">
                <Lock size={16} className="auth-input-icon" />
                <input
                  type={showPw ? 'text' : 'password'}
                  placeholder="Repeat password"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          {/* Error / success */}
          {error && (
            <div className="auth-message auth-error">
              <AlertCircle size={14} /> {error}
            </div>
          )}
          {success && (
            <div className="auth-message auth-success">
              <CheckCircle2 size={14} /> {success}
            </div>
          )}

          {/* Submit */}
          <button type="submit" className="btn auth-submit-btn" disabled={loading}>
            {loading
              ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> {tab === 'login' ? 'Signing in…' : 'Creating account…'}</>
              : tab === 'login' ? 'Sign In' : 'Create Account'
            }
          </button>
        </form>

        <p className="auth-switch">
          {tab === 'login'
            ? <>Don't have an account? <button onClick={() => switchTab('register')}>Sign up free</button></>
            : <>Already have an account? <button onClick={() => switchTab('login')}>Sign in</button></>
          }
        </p>
      </div>
    </div>
  );
}
