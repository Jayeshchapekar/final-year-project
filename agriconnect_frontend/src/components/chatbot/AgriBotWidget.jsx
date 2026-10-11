import React, { useState, useEffect, useRef } from 'react';
import { Bot, MessageSquare, Send, X, RotateCcw, Sparkles, Tractor, CheckCircle2, Calendar, Loader2 } from 'lucide-react';
import { chatbotApi } from '../../api/chatbotApi';
import { useAuthStore } from '../../context/useAuthStore';

const DEFAULT_SUGGESTIONS = [
  'Tractor available hai kya?',
  'Rotavator ka price kya hai?',
  'Mujhe kal tractor chahiye ploughing ke liye',
  'Mera booking status batao',
  'Booking cancel karni hai',
];

function AgriBotWidgetComponent() {
  const user = useAuthStore((s) => s.user);
  const [isOpen, setIsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [slots, setSlots] = useState({ equipment: null, service: null, date: null });
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: 'Namaste! 🙏 Main aapka AgriBot sahāyak hoon. Aap equipment availability, rates, ya booking ke baare mein pooch sakte hain.',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Session user identifier
  const getUserId = () => {
    if (user?.id) return user.id;
    let guestId = localStorage.getItem('agribot_guest_id');
    if (!guestId) {
      guestId = 'guest_' + Math.random().toString(36).substring(2, 9);
      localStorage.setItem('agribot_guest_id', guestId);
    }
    return guestId;
  };

  const handleSendMessage = async (textToSend) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || loading) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setLoading(true);

    try {
      const response = await chatbotApi.sendMessage(text, getUserId());
      const botMsg = {
        id: Date.now() + 1,
        sender: 'bot',
        text: response.reply,
        intent: response.intent,
        confidence: response.confidence,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      if (response.slots) {
        setSlots(response.slots);
      }

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const errorMsg = {
        id: Date.now() + 1,
        sender: 'bot',
        text: 'Maaf kijiye, server se connect karne mein samasya aayi. Kripya thodi der baad prayas karein.',
        isError: true,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    try {
      await chatbotApi.resetSession(getUserId());
      setSlots({ equipment: null, service: null, date: null });
      setMessages([
        {
          id: Date.now(),
          sender: 'bot',
          text: 'Session reset kar diya gaya hai. Main aapki nayi booking ya jaankari mein kaise madad kar sakta hoon?',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      // fallback local reset
      setSlots({ equipment: null, service: null, date: null });
    }
  };

  return (
    <>
      {/* Floating Action Trigger Button */}
      <div className="fixed bottom-6 right-6 z-40">
        {!isOpen && (
          <button
            id="agribot-launcher-btn"
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-2.5 bg-gradient-to-r from-forest-800 to-forest-800 text-white px-4 py-3 rounded-full shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-200 border-2 border-white cursor-pointer group"
            aria-label="Open AgriBot Assistant"
          >
            <div className="relative">
              <Bot className="w-6 h-6 text-white group-hover:rotate-12 transition-transform" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-400 rounded-full animate-ping" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-400 rounded-full" />
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-xs font-bold leading-none tracking-wide">AgriBot AI</div>
              <div className="text-[10px] text-forest-100 opacity-90">कृषी मित्र सहाय्यक</div>
            </div>
          </button>
        )}
      </div>

      {/* Slide-Up Chat Window */}
      {isOpen && (
        <div
          id="agribot-chat-window"
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[94vw] sm:w-[410px] h-[580px] max-h-[88vh] bg-white rounded-card shadow-2xl border border-sand flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-200"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-forest-900 via-emerald-600 to-teal-700 text-white px-4 py-3 flex items-center justify-between shadow">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30 text-white">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sm tracking-wide">AgriBot</span>
                  <span className="text-[10px] bg-forest-500/50 text-forest-100 px-1.5 py-0.2 rounded font-semibold">
                    ML Intent AI
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-forest-100">
                  <span className="w-2 h-2 rounded-full bg-forest-200 animate-pulse" />
                  Online • Smart Farm Assistant
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleReset}
                title="Reset conversation"
                className="p-1.5 text-forest-100 hover:text-white hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                title="Close chat"
                className="p-1.5 text-forest-100 hover:text-white hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Active Slot Tracking Pill Bar (if any slot is detected) */}
          {(slots.equipment || slots.service || slots.date) && (
            <div className="bg-forest-50 border-b border-forest-100 px-3 py-1.5 flex items-center gap-2 overflow-x-auto text-[11px] text-forest-800">
              <span className="font-semibold flex items-center gap-1 text-forest-900 shrink-0">
                <Sparkles className="w-3 h-3 text-forest-700" /> Slots:
              </span>
              {slots.equipment && (
                <span className="bg-white border border-forest-200 px-2 py-0.5 rounded-full font-medium shrink-0">
                  🚜 {slots.equipment}
                </span>
              )}
              {slots.service && (
                <span className="bg-white border border-forest-200 px-2 py-0.5 rounded-full font-medium shrink-0">
                  ⚙️ {slots.service}
                </span>
              )}
              {slots.date && (
                <span className="bg-white border border-forest-200 px-2 py-0.5 rounded-full font-medium shrink-0">
                  📅 {slots.date}
                </span>
              )}
            </div>
          )}

          {/* Messages Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-ivory-50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'bot' && (
                  <div className="w-7 h-7 rounded-full bg-forest-800 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm text-xs">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] px-3.5 py-2.5 rounded-card text-xs sm:text-sm whitespace-pre-wrap leading-relaxed shadow-sm ${
                    msg.sender === 'user'
                      ? 'bg-forest-800 text-white rounded-br-none'
                      : msg.isError
                      ? 'bg-rose-50 text-rose-800 border border-rose-200 rounded-bl-none'
                      : 'bg-white text-charcoal-800 border border-sand rounded-bl-none'
                  }`}
                >
                  {msg.text}
                  <div
                    className={`text-[10px] mt-1 text-right ${
                      msg.sender === 'user' ? 'text-forest-200' : 'text-charcoal-400'
                    }`}
                  >
                    {msg.time}
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-charcoal-500 text-xs py-1">
                <div className="w-7 h-7 rounded-full bg-forest-100 text-forest-800 flex items-center justify-center shrink-0">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                </div>
                <div className="bg-white px-3 py-2 rounded-xl border border-sand shadow-sm flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-forest-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 bg-forest-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 bg-forest-500 rounded-full animate-bounce" />
                  <span className="text-[11px] text-charcoal-400 ml-1">Thinking...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions Horizontal Scroll */}
          <div className="bg-white px-3 py-2 border-t border-sand-light flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {DEFAULT_SUGGESTIONS.map((sug, idx) => (
              <button
                key={idx}
                disabled={loading}
                onClick={() => handleSendMessage(sug)}
                className="shrink-0 text-[11px] font-medium bg-ivory-100 hover:bg-forest-50 hover:text-forest-800 text-charcoal-600 px-2.5 py-1 rounded-full border border-sand transition-colors cursor-pointer disabled:opacity-50"
              >
                {sug}
              </button>
            ))}
          </div>

          {/* Input Footer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 bg-white border-t border-sand flex items-center gap-2"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Poochhein (e.g. Tractor available hai kya?)..."
              disabled={loading}
              className="flex-1 text-xs sm:text-sm bg-ivory-100 border border-sand rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-forest-600 focus:bg-white text-charcoal-800 placeholder-slate-400"
            />
            <button
              type="submit"
              disabled={!inputMessage.trim() || loading}
              className="bg-forest-800 hover:bg-forest-700 disabled:bg-slate-300 text-white p-2.5 rounded-xl shadow transition-all cursor-pointer disabled:cursor-not-allowed"
              title="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}

const AgriBotWidget = React.memo(AgriBotWidgetComponent);
export default AgriBotWidget;
