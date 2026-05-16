import { BrowserRouter as Router, Routes, Route, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, BookOpen, Briefcase, Flame, LogOut, Search } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useState, useRef, useEffect } from 'react';
import Dashboard from './pages/Dashboard';
import StudyModule from './pages/StudyModule';
import CareerAdvisor from './pages/CareerAdvisor';
import Profile from './pages/Profile';
import AuthPage from './pages/Auth';
import { StudyProvider } from './StudyContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { getInitials } from './pages/Profile/types';
import ChatWidget from './components/ChatWidget';
import Aurora from './components/Aurora';
import Spotlight from './components/Spotlight';
import ScrollProgress from './components/ScrollProgress';
import CommandPalette from './components/CommandPalette';

// ── Avatar dropdown ──────────────────────────────────────────────────────────
function AvatarMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (!user) {
    return (
      <div className="user-profile-mini" style={{ cursor: 'pointer' }} title="Sign in" onClick={() => navigate('/login')}>
        <div style={{
          width: '34px', height: '34px', borderRadius: '50%',
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.08)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)',
          fontFamily: "'Space Grotesk',sans-serif",
          transition: 'all 0.2s',
        }}>?</div>
      </div>
    );
  }

  const initials = getInitials(user.name);

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <div onClick={() => setOpen(!open)} className="user-profile-mini" style={{ cursor: 'pointer' }} title={user?.name ?? 'Profile'}>
        <div style={{
          width: '34px', height: '34px', borderRadius: '50%',
          background: 'linear-gradient(135deg,#6366f1,#4f46e5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.8rem', fontWeight: 800, color: 'white',
          fontFamily: "'Space Grotesk',sans-serif", letterSpacing: '-0.5px',
          boxShadow: open ? '0 0 0 2px rgba(99,102,241,0.5)' : 'none',
          transition: 'box-shadow 0.2s',
        }}>{initials}</div>
      </div>

      {open && (
        <div style={{
          position: 'absolute', right: 0, top: 'calc(100% + 10px)',
          background: 'linear-gradient(145deg,#0a1020,#060d1e)',
          border: '1px solid rgba(255,255,255,0.09)',
          borderRadius: '16px', padding: '8px', minWidth: '200px',
          boxShadow: '0 24px 56px rgba(0,0,0,0.6), 0 1px 0 rgba(255,255,255,0.06) inset',
          zIndex: 100, backdropFilter: 'blur(24px)',
        }}>
          <div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: '8px' }}>
            <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--white)', fontFamily: "'Space Grotesk',sans-serif" }}>{user?.name}</p>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>{user?.email}</p>
          </div>
          <button onClick={() => { navigate('/profile'); setOpen(false); }}
            style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', padding: '9px 12px', background: 'none', border: 'none', borderRadius: '9px', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500, transition: 'all 0.15s', textAlign: 'left' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(99,102,241,0.1)'; e.currentTarget.style.color = 'var(--white)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-muted)'; }}>
            <LayoutDashboard size={15} /> My Profile
          </button>
          <button onClick={() => { logout(); navigate('/login', { replace: true }); setOpen(false); }}
            style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', padding: '9px 12px', background: 'none', border: 'none', borderRadius: '9px', color: '#f87171', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500, transition: 'all 0.15s', textAlign: 'left' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'none'; }}>
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      )}
    </div>
  );
}

// ── Top navbar ───────────────────────────────────────────────────────────────
function NavBar({ onCmdOpen }: { onCmdOpen: () => void }) {
  return (
    <header className="top-navbar glass-panel">
      <NavLink to="/" end style={{ textDecoration: 'none' }}>
        <div className="logo-container">
          <div className="logo-icon"><Flame size={20} strokeWidth={2.5} /></div>
          <h1 className="logo-text">VISION</h1>
        </div>
      </NavLink>

      <nav className="nav-menu">
        <NavLink to="/" end className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
          <LayoutDashboard size={18} /><span>Dashboard</span>
        </NavLink>
        <NavLink to="/study" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
          <BookOpen size={18} /><span>Study Space</span>
        </NavLink>
        <NavLink to="/career" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
          <Briefcase size={18} /><span>Career Engine</span>
        </NavLink>
      </nav>

      <div className="navbar-actions">
        {/* Search / command palette trigger */}
        <button className="icon-btn cmd-trigger" onClick={onCmdOpen} title="Command palette (Ctrl+K)" style={{ gap: '6px', padding: '7px 12px', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
          <Search size={15} />
          <span style={{ fontSize: '0.78rem', fontFamily: "'Space Grotesk',sans-serif", fontWeight: 500 }}>Search…</span>
          <span style={{
            marginLeft: '6px', padding: '2px 6px',
            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '5px', fontSize: '0.68rem', color: 'var(--text-muted)',
            fontFamily: "'Space Grotesk',sans-serif",
          }}>⌘K</span>
        </button>

        <AvatarMenu />
      </div>
    </header>
  );
}

// ── App shell ────────────────────────────────────────────────────────────────
function AppShell() {
  const { isLoading } = useAuth();
  const location = useLocation();
  const [cmdOpen, setCmdOpen] = useState(false);

  // Global Ctrl+K / Cmd+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setCmdOpen(o => !o);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  if (isLoading) return null;

  return (
    <>
      <Aurora />
      <Spotlight />
      <ScrollProgress />
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

      <Routes>
        <Route path="/login" element={
          <AnimatePresence mode="wait">
            <motion.div key="login"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.3, ease: 'easeOut' }}>
              <AuthPage />
            </motion.div>
          </AnimatePresence>
        } />

        <Route path="/*" element={
          <div className="app-container">
            <NavBar onCmdOpen={() => setCmdOpen(true)} />
            <main className="main-content">
              <div className="page-content">
                <AnimatePresence mode="wait">
                  <Routes location={location} key={location.pathname}>
                    <Route path="/"        element={<PageTransition><Dashboard /></PageTransition>} />
                    <Route path="/study"   element={<PageTransition><StudyModule /></PageTransition>} />
                    <Route path="/career"  element={<PageTransition><CareerAdvisor /></PageTransition>} />
                    <Route path="/profile" element={<PageTransition><Profile /></PageTransition>} />
                  </Routes>
                </AnimatePresence>
              </div>
            </main>
            <ChatWidget />
          </div>
        } />
      </Routes>
    </>
  );
}

// ── Page transition wrapper ──────────────────────────────────────────────────
function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0,  filter: 'blur(0px)' }}
      exit={{    opacity: 0, y: -8, filter: 'blur(2px)' }}
      transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
      style={{ height: '100%', willChange: 'transform, opacity' }}
    >
      {children}
    </motion.div>
  );
}

// ── Root ─────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <AuthProvider>
      <StudyProvider>
        <ToastProvider>
          <Router>
            <AppShell />
          </Router>
        </ToastProvider>
      </StudyProvider>
    </AuthProvider>
  );
}
