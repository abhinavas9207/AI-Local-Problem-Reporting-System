import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, Loader2, Sparkles, ArrowRight, MessageSquare } from 'lucide-react';
import '../style/ChatWidget.css';

// ---- Inline markdown renderer ----
function RenderLine({ text }) {
    const parts = [];
    const regex = /\*\*(.+?)\*\*|_(.+?)_/g;
    let last = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
        if (match.index > last) parts.push({ type: 'text', value: text.slice(last, match.index) });
        if (match[1] !== undefined) parts.push({ type: 'bold', value: match[1] });
        else if (match[2] !== undefined) parts.push({ type: 'italic', value: match[2] });
        last = regex.lastIndex;
    }
    if (last < text.length) parts.push({ type: 'text', value: text.slice(last) });
    if (parts.length === 0) return <span>{text}</span>;
    return (
        <span>
            {parts.map((p, i) => {
                if (p.type === 'bold') return <strong key={i}>{p.value}</strong>;
                if (p.type === 'italic') return <em key={i}>{p.value}</em>;
                return <span key={i}>{p.value}</span>;
            })}
        </span>
    );
}

function renderContent(content) {
    return content.split('\n').map((line, i, arr) => (
        <React.Fragment key={i}>
            <RenderLine text={line} />
            {i < arr.length - 1 && <br />}
        </React.Fragment>
    ));
}

/**
 * ChatWidget
 *
 * Props:
 *   user             — logged-in user object { id, name, email, area }
 *   onRedirectToReport(draft) — called when user clicks "Continue to Report Problem"
 *                              draft: { title, category, location, description }
 */
function ChatWidget({ user, onRedirectToReport }) {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            content: `Hi ${user?.name || 'there'}! 👋 I'm your AI civic assistant.\n\nI can help you:\n• Report a civic problem — just describe it in plain language\n• Check the status of your existing complaints\n• Answer questions about departments and resolution times\n\nWhat problem are you facing today?`,
            draft: null,
        },
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, loading]);

    useEffect(() => {
        if (open) setTimeout(() => inputRef.current?.focus(), 150);
    }, [open]);

    useEffect(() => {
        const handler = (e) => { if (e.key === 'Escape') setOpen(false); };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);

    const getToken = () =>
        localStorage.getItem('token') ||
        sessionStorage.getItem('token') ||
        (user ? `tok-${user.id}-${user.email}` : '');

    const sendMessage = async (overrideText) => {
        const text = (overrideText ?? input).trim();
        if (!text || loading) return;
        setInput('');

        const updatedMessages = [...messages, { role: 'user', content: text, draft: null }];
        setMessages(updatedMessages);
        setLoading(true);

        try {
            const token = getToken();
            const apiMessages = updatedMessages
                .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
                .map((m) => ({ role: m.role, content: m.content }));

            const res = await fetch('/api/chat/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ messages: apiMessages, token }),
            });

            const data = await res.json();

            if (!res.ok) {
                const errMsg = data.error || `Server error (${res.status}). Please try again.`;
                setMessages((prev) => [...prev, { role: 'assistant', content: errMsg, draft: null }]);
            } else {
                const reply = data.reply || 'Sorry, I could not generate a response.';
                const draft = data.draft || null;   // { title, category, location, description } | null
                setMessages((prev) => [...prev, { role: 'assistant', content: reply, draft }]);
            }
        } catch {
            setMessages((prev) => [
                ...prev,
                { role: 'assistant', content: '⚠️ Connection error. Please check your connection and try again.', draft: null },
            ]);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    // Handle "Continue to Report Problem" click
    const handleRedirectToReport = (draft) => {
        setOpen(false);
        if (onRedirectToReport) {
            onRedirectToReport(draft);
        }
        // Also append a message so the conversation keeps context
        setMessages((prev) => [
            ...prev,
            {
                role: 'assistant',
                content: '✅ Opening the Report Problem form with your details pre-filled. You can review, add a photo, and submit!',
                draft: null,
            },
        ]);
    };

    // Handle "Continue Chatting" click
    const handleContinueChatting = () => {
        const msg =
            'Sure! Feel free to ask me anything else — about other problems, complaint statuses, or how the system works. 😊';
        setMessages((prev) => [...prev, { role: 'assistant', content: msg, draft: null }]);
        setTimeout(() => inputRef.current?.focus(), 100);
    };

    return (
        <>
            {/* Floating toggle button */}
            <button
                className={`chat-float-btn ${open ? 'chat-float-btn--open' : ''}`}
                onClick={() => setOpen((o) => !o)}
                aria-label={open ? 'Close civic assistant' : 'Open civic assistant'}
                title="AI Civic Assistant"
            >
                {open ? (
                    <X size={20} />
                ) : (
                    <>
                        <MessageCircle size={20} />
                        <span className="chat-float-label">Ask AI</span>
                    </>
                )}
            </button>

            {/* Chat window */}
            {open && (
                <div className="chat-window" role="dialog" aria-label="AI Civic Assistant">
                    {/* Header */}
                    <div className="chat-header">
                        <div className="chat-header-icon">
                            <Bot size={18} />
                        </div>
                        <div className="chat-header-info">
                            <strong>Civic Assistant</strong>
                            <span>
                                <Sparkles size={10} />
                                &nbsp;Powered by AI
                            </span>
                        </div>
                        <button className="chat-close-btn" onClick={() => setOpen(false)} aria-label="Close chat">
                            <X size={16} />
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="chat-messages">
                        {messages.map((msg, i) => (
                            <div key={i}>
                                <div className={`chat-bubble chat-bubble--${msg.role}`}>
                                    {msg.role === 'assistant' && (
                                        <div className="chat-bubble-avatar">
                                            <Bot size={12} />
                                        </div>
                                    )}
                                    <div className="chat-bubble-text">
                                        {renderContent(msg.content)}
                                    </div>
                                </div>

                                {/* Redirect action buttons — shown when bot returns a draft */}
                                {msg.role === 'assistant' && msg.draft && (
                                    <div className="chat-redirect-actions">
                                        <button
                                            className="chat-redirect-btn chat-redirect-btn--primary"
                                            onClick={() => handleRedirectToReport(msg.draft)}
                                        >
                                            <ArrowRight size={15} />
                                            Continue to Report Problem
                                        </button>
                                        <button
                                            className="chat-redirect-btn chat-redirect-btn--secondary"
                                            onClick={handleContinueChatting}
                                        >
                                            <MessageSquare size={15} />
                                            Continue Chatting
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}

                        {loading && (
                            <div className="chat-bubble chat-bubble--assistant chat-bubble--loading">
                                <div className="chat-bubble-avatar">
                                    <Bot size={12} />
                                </div>
                                <div className="chat-bubble-text chat-typing">
                                    <span></span>
                                    <span></span>
                                    <span></span>
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* Quick suggestions — shown only before first user message */}
                    {messages.filter((m) => m.role === 'user').length === 0 && (
                        <div className="chat-suggestions">
                            {[
                                '📊 Check my complaint status',
                                '🛣️ Report a pothole',
                                '🗑️ Garbage not collected',
                                '💡 Streetlight is broken',
                            ].map((suggestion) => (
                                <button
                                    key={suggestion}
                                    className="chat-suggestion-chip"
                                    onClick={() => sendMessage(suggestion.replace(/^[\p{Emoji}\s]+/u, '').trim())}
                                >
                                    {suggestion}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Input row */}
                    <div className="chat-input-row">
                        <textarea
                            ref={inputRef}
                            className="chat-input"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Describe your problem or ask a question…"
                            disabled={loading}
                            rows={1}
                        />
                        <button
                            className="chat-send-btn"
                            onClick={() => sendMessage()}
                            disabled={loading || !input.trim()}
                            aria-label="Send message"
                        >
                            {loading ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}

export default ChatWidget;
