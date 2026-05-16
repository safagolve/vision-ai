import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search, LayoutDashboard, BookOpen, Briefcase, User,
  Upload, CalendarDays, Sparkles, ArrowRight, Command,
} from 'lucide-react';

interface CmdItem {
  id: string;
  label: string;
  sub: string;
  icon: React.ReactNode;
  iconBg: string;
  action: () => void;
  keywords: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function CommandPalette({ open, onClose }: Props) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef  = useRef<HTMLDivElement>(null);

  const go = useCallback((path: string) => { navigate(path); onClose(); }, [navigate, onClose]);

  const ALL_ITEMS: CmdItem[] = [
    { id: 'dash',    label: 'Dashboard',       sub: 'Go to main overview',         icon: <LayoutDashboard size={16} />, iconBg: 'rgba(99,102,241,0.15)',  action: () => go('/'),        keywords: 'home overview hub' },
    { id: 'study',   label: 'Study Space',     sub: 'Knowledge Engine & PDF tools', icon: <BookOpen        size={16} />, iconBg: 'rgba(168,85,247,0.15)',  action: () => go('/study'),   keywords: 'learn pdf notes plans' },
    { id: 'career',  label: 'Career Engine',   sub: 'CV analysis & role matching',  icon: <Briefcase       size={16} />, iconBg: 'rgba(59,130,246,0.15)',  action: () => go('/career'),  keywords: 'cv resume job role' },
    { id: 'profile', label: 'Profile',         sub: 'Edit your academic profile',   icon: <User            size={16} />, iconBg: 'rgba(34,197,94,0.15)',   action: () => go('/profile'), keywords: 'account settings modules' },
    { id: 'upload',  label: 'Upload CV',       sub: 'Jump to Career Engine → upload', icon: <Upload         size={16} />, iconBg: 'rgba(99,102,241,0.12)',  action: () => go('/career'), keywords: 'cv resume upload file' },
    { id: 'plan',    label: 'New Study Plan',  sub: 'Create a study plan from PDF',  icon: <CalendarDays   size={16} />, iconBg: 'rgba(168,85,247,0.12)',  action: () => go('/study'),  keywords: 'plan schedule create pdf' },
    { id: 'ai',      label: 'AI Chat',         sub: 'Open the AI assistant widget', icon: <Sparkles        size={16} />, iconBg: 'rgba(245,158,11,0.12)',  action: () => { onClose(); setTimeout(() => document.getElementById('chat-widget-toggle')?.click(), 100); }, keywords: 'chat ai assistant ask' },
  ];

  const filtered = query.trim()
    ? ALL_ITEMS.filter(item =>
        (item.label + ' ' + item.sub + ' ' + item.keywords)
          .toLowerCase()
          .includes(query.toLowerCase())
      )
    : ALL_ITEMS;

  // Focus input on open
  useEffect(() => {
    if (open) { setQuery(''); setActive(0); setTimeout(() => inputRef.current?.focus(), 60); }
  }, [open]);

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, filtered.length - 1)); }
      if (e.key === 'ArrowUp')   { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
      if (e.key === 'Enter')     { e.preventDefault(); filtered[active]?.action(); }
      if (e.key === 'Escape')    { onClose(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, active, filtered, onClose]);

  // Scroll active item into view
  useEffect(() => {
    const el = listRef.current?.children[active] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  // Reset active when filter changes
  useEffect(() => { setActive(0); }, [query]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="cmd-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
        >
          <motion.div
            className="cmd-palette"
            initial={{ opacity: 0, y: -24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0,   scale: 1    }}
            exit={{    opacity: 0, y: -16, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            onClick={e => e.stopPropagation()}
          >
            {/* Search bar */}
            <div className="cmd-search-wrap">
              <Search size={16} className="cmd-search-icon" />
              <input
                ref={inputRef}
                className="cmd-input"
                placeholder="Search pages, actions…"
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
              <span className="cmd-kbd">ESC</span>
            </div>

            {/* Results */}
            <div className="cmd-list" ref={listRef}>
              {filtered.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No results for "{query}"
                </div>
              ) : (
                <>
                  {!query && <div className="cmd-section-label">Quick Navigation</div>}
                  {filtered.map((item, i) => (
                    <div
                      key={item.id}
                      className={`cmd-item ${i === active ? 'cmd-active' : ''}`}
                      onMouseEnter={() => setActive(i)}
                      onClick={item.action}
                    >
                      <div className="cmd-item-icon" style={{ background: item.iconBg, color: 'var(--white)' }}>
                        {item.icon}
                      </div>
                      <div className="cmd-item-text">
                        <div className="cmd-item-label">{item.label}</div>
                        <div className="cmd-item-sub">{item.sub}</div>
                      </div>
                      <ArrowRight size={14} style={{ color: 'var(--text-muted)', opacity: i === active ? 1 : 0, transition: 'opacity 0.15s' }} />
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* Footer hints */}
            <div className="cmd-footer">
              <span className="cmd-hint"><span className="cmd-kbd">↑↓</span> navigate</span>
              <span className="cmd-hint"><span className="cmd-kbd">↵</span> open</span>
              <span className="cmd-hint"><span className="cmd-kbd">ESC</span> close</span>
              <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Command size={11} style={{ color: 'var(--text-muted)' }} />
                <span className="cmd-hint">Vision</span>
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
