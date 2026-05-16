import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, Loader2, Trash2 } from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const WELCOME: Message = {
  id: 'welcome',
  role: 'assistant',
  content: "Hi! I'm Vision AI. Ask me anything about studying, your career path, interview prep, or how to use this app.",
};

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: '4px', alignItems: 'center', padding: '4px 2px' }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          width: '7px', height: '7px', borderRadius: '50%', background: '#a855f7',
          animation: 'visionBounce 1.1s ease infinite',
          animationDelay: `${i * 0.18}s`,
        }} />
      ))}
    </div>
  );
}

export default function ChatWidget() {
  const [open, setOpen]         = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput]       = useState('');
  const [loading, setLoading]   = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom whenever messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Focus input when opened
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 120);
  }, [open]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('http://localhost:8000/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: next
            .filter(m => m.id !== 'welcome')
            .map(m => ({ role: m.role, content: m.content })),
        }),
      });

      if (!res.ok) throw new Error('Request failed');
      const data = await res.json();
      setMessages(prev => [
        ...prev,
        { id: Date.now().toString() + '_r', role: 'assistant', content: data.reply },
      ]);
    } catch {
      setMessages(prev => [
        ...prev,
        { id: Date.now().toString() + '_e', role: 'assistant', content: "Sorry, I couldn't connect right now. Make sure the backend is running." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  }

  function clearChat() {
    setMessages([WELCOME]);
  }

  return (
    <>
      <style>{`
        @keyframes visionBounce {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40%            { transform: scale(1);   opacity: 1;   }
        }
        @keyframes visionSlideUp {
          from { opacity: 0; transform: translateY(16px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0)   scale(1);    }
        }
        .vision-chat-panel {
          animation: visionSlideUp 0.28s cubic-bezier(0.23,1,0.32,1) forwards;
        }
        .vision-chat-msg-enter {
          animation: visionSlideUp 0.22s ease forwards;
        }
        .vision-send-btn:hover  { background: rgba(168,85,247,0.9) !important; }
        .vision-clear-btn:hover { color: #ef4444 !important; }
      `}</style>

      {/* ── Floating toggle button ── */}
      <button
        onClick={() => setOpen(o => !o)}
        title="Vision AI"
        style={{
          position: 'fixed', bottom: '28px', right: '28px', zIndex: 1000,
          width: '54px', height: '54px', borderRadius: '50%', border: 'none',
          background: open
            ? 'rgba(168,85,247,0.15)'
            : 'linear-gradient(135deg,#a855f7,#7c3aed)',
          boxShadow: open
            ? '0 0 0 2px rgba(168,85,247,0.4)'
            : '0 6px 24px rgba(124,58,237,0.45)',
          cursor: 'pointer', display: 'flex', alignItems: 'center',
          justifyContent: 'center', transition: 'all 0.25s',
          color: open ? '#a855f7' : '#fff',
          border: open ? '1.5px solid rgba(168,85,247,0.4)' : 'none',
        } as React.CSSProperties}
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>

      {/* ── Chat panel ── */}
      {open && (
        <div
          className="vision-chat-panel"
          style={{
            position: 'fixed', bottom: '94px', right: '28px', zIndex: 999,
            width: '360px', maxHeight: '540px',
            background: 'rgba(15, 23, 42, 0.95)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '24px',
            boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
            backdropFilter: 'blur(20px)',
            display: 'flex', flexDirection: 'column', overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '10px',
            padding: '14px 16px', borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
            background: 'rgba(255, 255, 255, 0.02)',
          }}>
            <div style={{
              width: '34px', height: '34px', borderRadius: '10px', flexShrink: 0,
              background: 'linear-gradient(135deg,#8b5cf6,#7c3aed)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Bot size={18} color="#fff" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--white)', fontFamily: "'Space Grotesk',sans-serif" }}>
                Vision AI
              </div>
              <div style={{ fontSize: '0.7rem', color: '#7c3aed', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
                Online & Active
              </div>
            </div>
            <button
              onClick={clearChat}
              className="vision-clear-btn"
              title="Clear chat"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: '4px', borderRadius: '6px', transition: 'color 0.15s' }}
            >
              <Trash2 size={14} />
            </button>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '14px 14px 8px', display: 'flex', flexDirection: 'column', gap: '10px', scrollbarWidth: 'thin', scrollbarColor: 'rgba(168,85,247,0.2) transparent' }}>
            {messages.map(msg => (
              <div
                key={msg.id}
                className="vision-chat-msg-enter"
                style={{
                  display: 'flex',
                  justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                }}
              >
                {msg.role === 'assistant' && (
                  <div style={{ width: '24px', height: '24px', borderRadius: '7px', background: 'rgba(168,85,247,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginRight: '7px', marginTop: '2px' }}>
                    <Bot size={13} color="#a855f7" />
                  </div>
                )}
                <div style={{
                  maxWidth: '82%',
                  padding: '10px 14px',
                  borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  background: msg.role === 'user'
                    ? 'linear-gradient(135deg,#8b5cf6,#7c3aed)'
                    : 'rgba(255, 255, 255, 0.05)',
                  border: msg.role === 'user'
                    ? 'none'
                    : '1px solid rgba(255, 255, 255, 0.08)',
                  color: 'white',
                  fontSize: '0.85rem',
                  lineHeight: 1.5,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  boxShadow: msg.role === 'user' ? '0 4px 12px rgba(139,92,246,0.2)' : 'none',
                }}>
                  {msg.content}
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {loading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div style={{ width: '24px', height: '24px', borderRadius: '7px', background: 'rgba(168,85,247,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginRight: '7px', marginTop: '2px' }}>
                  <Bot size={13} color="#a855f7" />
                </div>
                <div style={{ padding: '8px 14px', borderRadius: '16px 16px 16px 4px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <TypingDots />
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input area */}
          <div style={{ padding: '12px 14px 14px', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '16px', padding: '10px 12px 10px 16px' }}>
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder="Ask anything..."
                rows={1}
                style={{
                  flex: 1, background: 'none', border: 'none', outline: 'none', resize: 'none',
                  color: 'var(--white)', fontSize: '0.875rem', lineHeight: 1.5,
                  fontFamily: 'inherit', maxHeight: '120px', overflowY: 'auto',
                  scrollbarWidth: 'none',
                }}
              />
              <button
                onClick={send}
                disabled={!input.trim() || loading}
                className="vision-send-btn"
                style={{
                  width: '32px', height: '32px', borderRadius: '9px', border: 'none',
                  background: input.trim() && !loading
                    ? 'var(--purple)'
                    : 'rgba(255, 255, 255, 0.04)',
                  color: input.trim() && !loading ? '#fff' : 'rgba(255, 255, 255, 0.2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: input.trim() && !loading ? 'pointer' : 'default',
                  flexShrink: 0, transition: 'all 0.2s',
                }}
              >
                {loading
                  ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} />
                  : <Send size={15} />
                }
              </button>
            </div>
            <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '6px', textAlign: 'center' }}>
              Enter to send · Shift+Enter for new line
            </p>
          </div>
        </div>
      )}
    </>
  );
}
