import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sparkles,
  X,
  Send,
  CalendarCheck,
  Bot
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useRestaurant } from '../context/RestaurantContext';

const DEFAULT_SUGGESTIONS = [
  'What vegetarian foods do you have?',
  'What are your opening hours and location?',
  'Can I book a table for 4 guests tomorrow at 19:30?',
  'Do you have biryani or chef specials?'
];

function getOrCreateSessionId() {
  const key = 'ss_chat_session_id';
  let existing = sessionStorage.getItem(key);
  if (!existing) {
    existing = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(key, existing);
  }
  return existing;
}

export default function AIChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [suggestions, setSuggestions] = useState(DEFAULT_SUGGESTIONS);
  const [handoffIntent, setHandoffIntent] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Namaste! I am the SAFFRON & STONE Virtual Restaurant Assistant. Ask me about our menu, vegetarian or non-vegetarian dishes, opening hours, location, or how to request a table.'
    }
  ]);

  const scrollRef = useRef(null);
  const navigate = useNavigate();
  const { setReservationDraft, integrations } = useRestaurant();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return;
    apiRequest('/chat/suggestions')
      .then((res) => {
        if (Array.isArray(res.suggestedQuestions) && res.suggestedQuestions.length) {
          setSuggestions(res.suggestedQuestions);
        }
      })
      .catch(() => {});
  }, [open]);

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    setErrorMsg('');
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setLoading(true);

    try {
      const sessionId = getOrCreateSessionId();
      const res = await apiRequest('/chat', {
        method: 'POST',
        body: { sessionId, message: trimmed }
      });

      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
      if (res.bookingHandoff?.suggested) {
        setHandoffIntent({
          guests: res.bookingHandoff.guests || 2,
          source: 'chatbot_handoff'
        });
      }
    } catch (err) {
      setErrorMsg(
        err.message ||
          'Unable to reach the AI assistant right now. You can still browse the Menu or Book a Table directly.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBookFromChat = () => {
    setReservationDraft({
      guests: handoffIntent?.guests || 2,
      source: 'chatbot_handoff'
    });
    setOpen(false);
    navigate('/reservations');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open SAFFRON & STONE Virtual Restaurant Assistant"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full border border-gold-400/40 bg-gradient-to-r from-saffron-500 to-terracotta-500 px-4 py-3 text-sm font-semibold text-charcoal-950 shadow-xl shadow-saffron-500/25 transition hover:scale-105"
      >
        {open ? <X className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
        <span className="hidden sm:inline">{open ? 'Close Concierge' : 'AI Concierge'}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            aria-label="SAFFRON & STONE Virtual Restaurant Assistant"
            className="fixed bottom-20 right-4 z-50 flex h-[540px] max-h-[78vh] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-gold-400/25 bg-charcoal-900 shadow-2xl shadow-black/70 sm:right-5"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gold-400/15 bg-charcoal-950 px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-saffron-500/20 text-saffron-400">
                  <Bot className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-semibold leading-tight text-stonecream-100">
                    SAFFRON &amp; STONE
                  </h2>
                  <p className="text-[11px] text-gold-300">
                    {integrations.openaiConfigured
                      ? 'Virtual Restaurant Assistant (OpenAI Live)'
                      : 'Free Demo Assistant • Live Menu & Hours'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-stonecream-400 hover:bg-charcoal-800 hover:text-stonecream-100"
                aria-label="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm"
            >
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-saffron-500 to-terracotta-500 text-charcoal-950 font-medium'
                        : 'border border-charcoal-700 bg-charcoal-800 text-stonecream-100'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1.5 rounded-2xl border border-charcoal-700 bg-charcoal-800 px-4 py-3 text-xs text-stonecream-300">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-saffron-400" />
                    <span
                      className="h-2 w-2 animate-bounce rounded-full bg-saffron-400"
                      style={{ animationDelay: '0.15s' }}
                    />
                    <span
                      className="h-2 w-2 animate-bounce rounded-full bg-saffron-400"
                      style={{ animationDelay: '0.3s' }}
                    />
                    <span className="ml-1">Assistant is typing...</span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200">
                  {errorMsg}
                </div>
              )}
            </div>

            {/* Suggested Questions & Book CTA */}
            <div className="border-t border-charcoal-800 bg-charcoal-950/60 px-3 py-2">
              <div className="flex gap-1.5 overflow-x-auto pb-2">
                {suggestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={loading}
                    onClick={() => sendMessage(q)}
                    className="shrink-0 rounded-full border border-gold-400/20 bg-charcoal-800 px-3 py-1 text-[11px] text-stonecream-200 transition hover:border-saffron-400 hover:text-saffron-400 disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <div className="mb-2 flex items-center justify-between rounded-xl border border-gold-400/20 bg-charcoal-850 px-3 py-2">
                <span className="text-[11px] text-stonecream-300">
                  Ready to reserve with live availability?
                </span>
                <button
                  type="button"
                  onClick={handleBookFromChat}
                  className="inline-flex items-center gap-1.5 rounded-full bg-saffron-500 px-3 py-1 text-xs font-semibold text-charcoal-950 hover:bg-saffron-400"
                >
                  <CalendarCheck className="h-3.5 w-3.5" />
                  Book a Table
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about menu, prices, hours..."
                  maxLength={1000}
                  className="flex-1 rounded-xl border border-charcoal-700 bg-charcoal-850 px-3.5 py-2.5 text-sm text-stonecream-100 placeholder-stonecream-400 focus:border-saffron-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-saffron-500 text-charcoal-950 transition hover:bg-saffron-400 disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
