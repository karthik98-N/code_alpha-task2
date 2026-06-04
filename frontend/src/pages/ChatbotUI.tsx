import { useState, useRef, useEffect } from 'react';
import { useStore, type Message } from '../store/useStore';
import { Send, Bot, User, Sparkles, Loader2, RefreshCcw, Mic, Copy, Check, ThumbsUp, ThumbsDown } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

export default function ChatbotUI() {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [faqs, setFaqs] = useState<{ id: string; question: string; answer: string; category: string }[]>([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { messages, addMessage, updateMessage, clearMessages, sessionId, theme } = useStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Derived theme colors — single source of truth for light/dark
  const isDark = theme === 'dark';
  const clr = {
    bg:         isDark ? 'rgba(14,13,20,0.6)'          : 'rgba(255,255,255,0.85)',
    border:     isDark ? 'rgba(255,255,255,0.05)'       : 'rgba(0,0,0,0.09)',
    headerText: isDark ? '#f1f0ff'                      : '#0a0a0a',
    subText:    isDark ? '#4b4b6a'                      : '#0a0a0a',
    scrollBg:   isDark ? 'transparent'                  : 'transparent',
    botBubBg:   isDark ? 'rgba(255,255,255,0.04)'       : 'rgba(255,255,255,0.95)',
    botBubBor:  isDark ? 'rgba(255,255,255,0.07)'       : 'rgba(0,0,0,0.1)',
    botBubText: isDark ? '#d4d0f0'                      : '#0a0a0a',
    botBubSh:   isDark ? '0 2px 12px rgba(0,0,0,0.3)'  : '0 2px 16px rgba(0,0,0,0.06)',
    userAvBg:   isDark ? 'rgba(255,255,255,0.06)'       : 'rgba(0,0,0,0.07)',
    userIcon:   isDark ? '#94a3b8'                      : '#0a0a0a',
    badgeBg:    isDark ? 'rgba(255,255,255,0.03)'       : 'rgba(0,0,0,0.05)',
    badgeBor:   isDark ? 'rgba(255,255,255,0.05)'       : 'rgba(0,0,0,0.1)',
    badgeText:  isDark ? '#4b4b6a'                      : '#0a0a0a',
    suggBg:     isDark ? 'rgba(124,58,237,0.06)'        : 'rgba(124,58,237,0.05)',
    suggBor:    isDark ? 'rgba(124,58,237,0.15)'        : 'rgba(124,58,237,0.2)',
    inputBg:    isDark ? 'rgba(14,13,20,0.75)'          : 'rgba(248,248,255,0.95)',
    inputBor:   isDark ? 'rgba(255,255,255,0.05)'       : 'rgba(0,0,0,0.09)',
    inputFldBg: isDark ? 'rgba(255,255,255,0.04)'       : '#ffffff',
    inputFldBor:isDark ? 'rgba(255,255,255,0.07)'       : 'rgba(0,0,0,0.13)',
    inputText:  isDark ? '#e2e0ff'                      : '#0a0a0a',
    chipBg:     isDark ? 'rgba(255,255,255,0.04)'       : 'rgba(0,0,0,0.05)',
    chipBor:    isDark ? 'rgba(255,255,255,0.07)'       : 'rgba(0,0,0,0.12)',
    chipText:   isDark ? '#6b7280'                      : '#0a0a0a',
    toolbarBg:  isDark ? 'rgba(14,13,20,0.9)'           : 'rgba(255,255,255,0.97)',
    toolbarBor: isDark ? 'rgba(255,255,255,0.07)'       : 'rgba(0,0,0,0.12)',
  };

  useEffect(() => {
    fetch('http://localhost:8000/faq')
      .then(res => res.ok ? res.json() : [])
      .then(data => setFaqs(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const categories = ['All', ...Array.from(new Set(faqs.map(f => f.category)))];
  const filteredFaqs = activeCategory === 'All' ? faqs : faqs.filter(f => f.category === activeCategory);

  const submitQuery = async (queryText: string) => {
    if (isLoading || !queryText.trim()) return;
    const userMsgId = Date.now().toString();
    addMessage({ id: userMsgId, sender: 'user', text: queryText });
    setInput('');
    setIsLoading(true);
    try {
      const res = await fetch('http://localhost:8000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: queryText, session_id: sessionId }),
      });
      if (!res.ok) throw new Error('Server error');
      const data = await res.json();
      addMessage({
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: data.answer,
        confidence: data.confidence,
        isFallback: data.fallback,
        suggestions: data.suggestions,
        chatLogId: data.chat_log_id,
      });
    } catch {
      addMessage({
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: 'Sorry, I could not connect to the server. Please try again.',
        isFallback: true,
        suggestions: [],
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); submitQuery(input); };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleFeedback = async (msgId: string, logId: string | undefined, rating: number) => {
    if (!logId) return;
    try {
      const res = await fetch(`http://localhost:8000/chat/log/${logId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating }),
      });
      if (res.ok) updateMessage(msgId, { feedbackRating: rating });
    } catch {}
  };

  const startListening = () => {
    if (!SpeechRecognition) return alert('Speech recognition not supported');
    const rec = new SpeechRecognition();
    rec.continuous = false; rec.interimResults = false; rec.lang = 'en-US';
    rec.onstart = () => setIsListening(true);
    rec.onresult = (e: any) => setInput(e.results[0][0].transcript);
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    rec.start();
  };

  return (
    /* OUTER: fills the parent flex slot, never overflows */
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', overflow: 'hidden', minHeight: 0 }}>

      {/* ── HEADER ── */}
      <div style={{
        flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 24px', height: 64,
        background: clr.bg, backdropFilter: 'blur(20px)',
        borderBottom: `1px solid ${clr.border}`,
        zIndex: 10,
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 15, color: clr.headerText }}>
            <Sparkles style={{ width: 16, height: 16, color: '#a78bfa', filter: 'drop-shadow(0 0 8px rgba(167,139,250,0.95)) drop-shadow(0 0 3px rgba(167,139,250,0.6))' }} />
            AI Support Agent
          </div>
          <div style={{ fontSize: 11, color: clr.subText, fontWeight: 500, marginTop: 2 }}>
            Powered by SentenceTransformers · SQLite
          </div>
        </div>
        <button
          onClick={clearMessages}
          title="Clear chat"
          style={{ padding: 8, borderRadius: 10, background: 'transparent', border: 'none', color: clr.subText, cursor: 'pointer', transition: 'all .2s' }}
          onMouseOver={e => { e.currentTarget.style.color = '#a78bfa'; (e.currentTarget.querySelector('svg') as HTMLElement).style.filter = 'drop-shadow(0 0 6px rgba(167,139,250,0.8))'; }}
          onMouseOut={e => { e.currentTarget.style.color = clr.subText; (e.currentTarget.querySelector('svg') as HTMLElement).style.filter = 'none'; }}
        >
          <RefreshCcw style={{ width: 18, height: 18, transition: 'filter .2s' }} />
        </button>
      </div>

      {/* ── MESSAGES (scrollable) ── */}
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0, padding: '24px 24px 8px' }}>
        <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {messages.map(msg => (
            <div key={msg.id} style={{ display: 'flex', gap: 12, flexDirection: msg.sender === 'user' ? 'row-reverse' : 'row', alignItems: 'flex-start' }}>

              {/* Avatar */}
              <div style={{
                flexShrink: 0, width: 36, height: 36, borderRadius: 10,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: msg.sender === 'user'
                  ? 'linear-gradient(135deg,#7c3aed,#4f46e5)'
                  : clr.userAvBg,
                boxShadow: msg.sender === 'bot'
                  ? '0 4px 20px rgba(124,58,237,0.5), 0 0 30px rgba(124,58,237,0.2)'
                  : '0 2px 10px rgba(255,255,255,0.04)',
              }}>
                {msg.sender === 'user'
                  ? <User style={{ width: 18, height: 18, color: '#fff', filter: 'drop-shadow(0 0 4px rgba(255,255,255,0.7))' }} />
                  : <Bot style={{ width: 18, height: 18, color: '#fff', filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.9))' }} />}
              </div>

              {/* Bubble + extras */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: msg.sender === 'user' ? 'flex-end' : 'flex-start', maxWidth: '78%' }}>

                {/* Bubble */}
                <div
                  className="group"
                  style={{
                    padding: '12px 16px',
                    borderRadius: msg.sender === 'user' ? '18px 4px 18px 18px' : '4px 18px 18px 18px',
                    fontSize: 13.5, lineHeight: 1.65, position: 'relative',
                    background: msg.sender === 'user'
                      ? 'linear-gradient(135deg,#7c3aed,#4f46e5)'
                      : clr.botBubBg,
                    border: msg.sender === 'user' ? 'none' : `1px solid ${clr.botBubBor}`,
                    color: msg.sender === 'user' ? '#fff' : clr.botBubText,
                    boxShadow: msg.sender === 'user'
                      ? '0 4px 20px rgba(124,58,237,0.25)'
                      : clr.botBubSh,
                  }}
                >
                  {msg.sender === 'user' ? (
                    <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{msg.text}</p>
                  ) : (
                    <div className="prose-sm">
                      <ReactMarkdown
                        components={{
                          a: ({ node, ...p }) => <a {...p} style={{ color: '#7c3aed', fontWeight: 600, textDecoration: 'underline' }} target="_blank" rel="noopener noreferrer" />,
                          p: ({ node, ...p }) => <p {...p} style={{ margin: '0 0 8px', color: clr.botBubText }} />,
                          ul: ({ node, ...p }) => <ul {...p} style={{ paddingLeft: 20, margin: '4px 0 8px', color: clr.botBubText }} />,
                          ol: ({ node, ...p }) => <ol {...p} style={{ paddingLeft: 20, margin: '4px 0 8px', color: clr.botBubText }} />,
                          li: ({ node, ...p }) => <li {...p} style={{ marginBottom: 3, color: clr.botBubText }} />,
                          strong: ({ node, ...p }) => <strong {...p} style={{ color: clr.botBubText, fontWeight: 800 }} />,
                          em: ({ node, ...p }) => <em {...p} style={{ color: clr.botBubText, fontStyle: 'italic' }} />,
                          code: ({ node, ...p }) => <code {...p} style={{ color: isDark ? '#c4b5fd' : '#6d28d9', background: isDark ? 'rgba(124,58,237,0.12)' : 'rgba(109,40,217,0.08)', padding: '1px 5px', borderRadius: 4, fontSize: 12 }} />,
                        }}
                      >{msg.text}</ReactMarkdown>
                    </div>
                  )}

                  {/* Copy + feedback (hover) */}
                  {msg.sender === 'bot' && (
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{
                        position: 'absolute', right: 8, bottom: -28, display: 'flex', alignItems: 'center', gap: 4,
                        background: clr.toolbarBg, border: `1px solid ${clr.toolbarBor}`,
                        borderRadius: 8, padding: '3px 6px', backdropFilter: 'blur(12px)',
                        zIndex: 10,
                      }}>
                      <button onClick={() => handleCopy(msg.text, msg.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: copiedId === msg.id ? '#10b981' : '#6b7280', padding: 3, transition: 'filter .2s' }} title="Copy"
                        onMouseOver={e => (e.currentTarget.querySelector('svg') as HTMLElement).style.filter = 'drop-shadow(0 0 5px rgba(100,220,160,0.8))'}
                        onMouseOut={e => (e.currentTarget.querySelector('svg') as HTMLElement).style.filter = 'none'}>
                        {copiedId === msg.id
                          ? <Check style={{ width: 13, height: 13, filter: 'drop-shadow(0 0 5px rgba(16,185,129,0.9))' }} />
                          : <Copy style={{ width: 13, height: 13, transition: 'filter .2s' }} />}
                      </button>
                      {msg.chatLogId && (<>
                        <div style={{ width: 1, height: 12, background: 'rgba(255,255,255,0.08)' }} />
                        <button onClick={() => handleFeedback(msg.id, msg.chatLogId, 1)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: msg.feedbackRating === 1 ? '#10b981' : '#6b7280', padding: 3 }} title="Helpful"
                          onMouseOver={e => (e.currentTarget.querySelector('svg') as HTMLElement).style.filter = 'drop-shadow(0 0 5px rgba(16,185,129,0.8))'}
                          onMouseOut={e => (e.currentTarget.querySelector('svg') as HTMLElement).style.filter = msg.feedbackRating === 1 ? 'drop-shadow(0 0 5px rgba(16,185,129,0.9))' : 'none'}>
                          <ThumbsUp style={{ width: 13, height: 13, filter: msg.feedbackRating === 1 ? 'drop-shadow(0 0 5px rgba(16,185,129,0.9))' : 'none', transition: 'filter .2s' }} />
                        </button>
                        <button onClick={() => handleFeedback(msg.id, msg.chatLogId, -1)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: msg.feedbackRating === -1 ? '#ef4444' : '#6b7280', padding: 3 }} title="Unhelpful"
                          onMouseOver={e => (e.currentTarget.querySelector('svg') as HTMLElement).style.filter = 'drop-shadow(0 0 5px rgba(239,68,68,0.8))'}
                          onMouseOut={e => (e.currentTarget.querySelector('svg') as HTMLElement).style.filter = msg.feedbackRating === -1 ? 'drop-shadow(0 0 5px rgba(239,68,68,0.9))' : 'none'}>
                          <ThumbsDown style={{ width: 13, height: 13, filter: msg.feedbackRating === -1 ? 'drop-shadow(0 0 5px rgba(239,68,68,0.9))' : 'none', transition: 'filter .2s' }} />
                        </button>
                      </>)}
                    </div>
                  )}
                </div>

                {/* Confidence badge */}
                {msg.sender === 'bot' && msg.confidence !== undefined && !msg.isFallback && (
                  <div style={{ marginTop: 8, fontSize: 10, color: clr.badgeText, fontWeight: 600, background: clr.badgeBg, border: `1px solid ${clr.badgeBor}`, borderRadius: 99, padding: '2px 10px' }}>
                    {(msg.confidence * 100).toFixed(1)}% confidence
                  </div>
                )}

                {/* Fallback suggestions */}
                {msg.sender === 'bot' && msg.isFallback && msg.suggestions && msg.suggestions.length > 0 && (
                  <div style={{ marginTop: 10, padding: '12px 14px', background: clr.suggBg, border: `1px solid ${clr.suggBor}`, borderRadius: 12 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: clr.badgeText, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Did you mean:</div>
                    {msg.suggestions.map((s, i) => (
                      <button key={i} onClick={() => submitQuery(s)}
                        style={{ display: 'block', background: 'none', border: 'none', cursor: 'pointer', color: '#a78bfa', fontSize: 12, fontWeight: 600, padding: '3px 0', textAlign: 'left' }}>
                        → {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Typing dots */}
          {isLoading && (
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <div style={{ flexShrink: 0, width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#7c3aed,#4f46e5)', boxShadow: '0 4px 20px rgba(124,58,237,0.5), 0 0 30px rgba(124,58,237,0.2)' }}>
                <Bot style={{ width: 18, height: 18, color: '#fff', filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.9))' }} />
              </div>
              <div style={{ padding: '14px 18px', borderRadius: '4px 18px 18px 18px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', display: 'flex', gap: 5, alignItems: 'center' }}>
                {[0, 150, 300].map(d => (
                  <div key={d} style={{ width: 7, height: 7, borderRadius: '50%', background: '#7c3aed', animation: 'bounce 1.2s ease-in-out infinite', animationDelay: `${d}ms` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={messagesEndRef} style={{ height: 32 }} />
        </div>
      </div>

      {/* ── BOTTOM INPUT AREA (always pinned) ── */}
      <div style={{
        flexShrink: 0,
        background: clr.inputBg, backdropFilter: 'blur(20px)',
        borderTop: `1px solid ${clr.inputBor}`,
        padding: '14px 24px 18px',
        zIndex: 10,
      }}>
        <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 10 }}>

          {/* Category chips */}
          {faqs.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
                {categories.map(cat => (
                  <button key={cat} onClick={() => setActiveCategory(cat)}
                    style={{
                      flexShrink: 0, padding: '4px 12px', borderRadius: 99, fontSize: 10, fontWeight: 700,
                      letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', border: 'none',
                      background: activeCategory === cat
                        ? 'linear-gradient(135deg,#7c3aed,#4f46e5)'
                        : clr.chipBg,
                      color: activeCategory === cat ? '#fff' : clr.chipText,
                      boxShadow: activeCategory === cat ? '0 2px 12px rgba(124,58,237,0.3)' : 'none',
                      transition: 'all .2s',
                    }}>
                    {cat}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {filteredFaqs.slice(0, 4).map(faq => (
                  <button key={faq.id} onClick={() => submitQuery(faq.question)}
                    style={{
                      padding: '6px 14px', borderRadius: 99, fontSize: 11.5, fontWeight: 600, cursor: 'pointer',
                      background: clr.chipBg, border: `1px solid ${clr.chipBor}`,
                      color: clr.chipText, transition: 'all .2s',
                    }}
                    onMouseOver={e => { e.currentTarget.style.background = 'rgba(124,58,237,0.12)'; e.currentTarget.style.color = '#a78bfa'; e.currentTarget.style.borderColor = 'rgba(124,58,237,0.3)'; }}
                    onMouseOut={e => { e.currentTarget.style.background = clr.chipBg; e.currentTarget.style.color = clr.chipText; e.currentTarget.style.borderColor = clr.chipBor; }}
                  >
                    {faq.question}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input form */}
          <form onSubmit={handleSubmit} style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask a support question…"
              style={{
                flex: 1, padding: '13px 20px', paddingRight: 100, borderRadius: 16, fontSize: 13.5,
                background: clr.inputFldBg, border: `1px solid ${clr.inputFldBor}`,
                color: clr.inputText, outline: 'none', transition: 'border .2s',
              }}
              onFocus={e => (e.target.style.border = '1px solid rgba(124,58,237,0.45)')}
              onBlur={e => (e.target.style.border = `1px solid ${clr.inputFldBor}`)}
            />

            {/* Mic */}
            <div style={{ position: 'absolute', right: 52, display: 'flex', alignItems: 'center', gap: 4 }}>
              {isListening && (
                <div className="voice-wave-container">
                  {[0,1,2,3,4].map(i => <div key={i} className="voice-wave-bar" />)}
                </div>
              )}
              <button type="button" onClick={startListening}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer', padding: 8, borderRadius: 10,
                  color: isListening ? '#ef4444' : '#4b4b6a', transition: 'all .2s',
                }}
                onMouseOver={e => (e.currentTarget.querySelector('svg') as HTMLElement).style.filter = 'drop-shadow(0 0 6px rgba(167,139,250,0.9))'}
                onMouseOut={e => (e.currentTarget.querySelector('svg') as HTMLElement).style.filter = isListening ? 'drop-shadow(0 0 8px rgba(239,68,68,0.9))' : 'none'}>
                <Mic style={{ width: 18, height: 18, filter: isListening ? 'drop-shadow(0 0 8px rgba(239,68,68,0.9))' : 'none', transition: 'filter .3s' }} />
              </button>
            </div>

            {/* Send */}
            <button type="submit" disabled={!input.trim() || isLoading}
              style={{
                position: 'absolute', right: 6, padding: 10, borderRadius: 12, border: 'none', cursor: 'pointer',
                background: 'linear-gradient(135deg,#7c3aed,#4f46e5)',
                boxShadow: (!input.trim() || isLoading)
                  ? '0 2px 8px rgba(124,58,237,0.2)'
                  : '0 4px 20px rgba(124,58,237,0.55), 0 0 30px rgba(124,58,237,0.2)',
                opacity: (!input.trim() || isLoading) ? 0.4 : 1,
                transition: 'all .2s',
              }}>
              {isLoading
                ? <Loader2 style={{ width: 18, height: 18, color: '#fff', animation: 'spin 1s linear infinite' }} />
                : <Send style={{ width: 18, height: 18, color: '#fff', filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.8))' }} />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
