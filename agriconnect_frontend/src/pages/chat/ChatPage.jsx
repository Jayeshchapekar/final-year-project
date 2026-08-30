import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { chatApi } from '../../api/chatApi';
import { useWebSocketChat } from '../../hooks/useWebSocketChat';
import { useAuthStore } from '../../context/useAuthStore';
import { formatDate } from '../../utils/formatters';
import {
  MessageSquare, Send, Search, RefreshCw, User, Check, CheckCheck,
  Circle, ChevronLeft, Loader2, Sparkles, Shield, Tag, Tractor,
  ArrowLeft, Clock
} from 'lucide-react';

// ── Role Pill Component ────────────────────────────────────────────────────────
function RolePill({ roleCode }) {
  if (!roleCode) return null;
  const cfg = {
    EQUIPMENT_OWNER: { label: 'Owner', cls: 'bg-violet-50 text-violet-700 border-violet-200' },
    SELLER:          { label: 'Seller', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
    FARMER:          { label: 'Farmer', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    ADMIN:           { label: 'Admin', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  }[roleCode] || { label: roleCode, cls: 'bg-slate-50 text-slate-600 border-slate-200' };

  return (
    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

// ── Helper to extract the other participant from a conversation ───────────────
function getOtherParticipant(conv, currentUserId) {
  if (!conv?.participants || conv.participants.length === 0) return null;
  const other = conv.participants.find((p) => p.user_id !== currentUserId);
  return other?.user || null;
}

// ── Conversation Card in Sidebar ──────────────────────────────────────────────
function ConversationCard({ conv, currentUserId, isActive, onSelect }) {
  const otherUser = getOtherParticipant(conv, currentUserId);
  const initials = otherUser?.first_name ? otherUser.first_name[0].toUpperCase() : 'U';
  const name = otherUser ? `${otherUser.first_name} ${otherUser.last_name || ''}` : conv.title || 'Conversation';
  const lastMsg = conv.last_message;

  return (
    <button
      onClick={() => onSelect(conv.conversation_id)}
      className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center gap-3 ${
        isActive
          ? 'bg-emerald-50/80 border-emerald-300 shadow-sm'
          : 'bg-white border-slate-100 hover:border-slate-200 hover:bg-slate-50/60'
      }`}
    >
      {/* Avatar */}
      <div className="relative shrink-0">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-extrabold text-sm flex items-center justify-center shadow-sm">
          {initials}
        </div>
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1 mb-0.5">
          <p className="text-xs font-extrabold text-slate-900 truncate">{name}</p>
          {lastMsg?.sent_at && (
            <span className="text-[10px] text-slate-400 shrink-0 font-medium">
              {new Date(lastMsg.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] text-slate-500 truncate">
            {lastMsg?.message_text || 'No messages yet'}
          </p>
          {conv.unread_count > 0 && (
            <span className="shrink-0 min-w-[18px] h-[18px] bg-emerald-600 text-white text-[10px] font-black rounded-full flex items-center justify-center px-1">
              {conv.unread_count}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

// ── Main Chat Page ─────────────────────────────────────────────────────────────
export default function ChatPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuthStore();

  const [conversations, setConversations] = useState([]);
  const [selectedConvId, setSelectedConvId] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [inputMessage, setInputMessage] = useState('');
  const [mobileShowChat, setMobileShowChat] = useState(false);

  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);

  const activeConv = conversations.find((c) => c.conversation_id === selectedConvId) || null;
  const otherUser = activeConv ? getOtherParticipant(activeConv, user?.id) : null;

  // Real-time WebSocket hook for active room
  const {
    messages,
    isConnected,
    isOtherUserTyping,
    isLoadingHistory,
    sendMessage,
    sendTyping,
    sendReadAck,
  } = useWebSocketChat(selectedConvId);

  // ── 1. Fetch conversations ──────────────────────────────────────────────────
  const fetchConversations = useCallback(async () => {
    try {
      const res = await chatApi.getConversations({ limit: 100 });
      const list = res?.items || (Array.isArray(res) ? res : []);
      setConversations(list);
      return list;
    } catch {
      return [];
    } finally {
      setLoadingList(false);
    }
  }, []);

  // ── 2. Handle URL parameters on initial mount ────────────────────────────────
  useEffect(() => {
    const init = async () => {
      const list = await fetchConversations();
      const paramConvId = searchParams.get('conversationId');
      const paramTargetUserId = searchParams.get('targetUserId');

      if (paramConvId) {
        const id = Number(paramConvId);
        setSelectedConvId(id);
        setMobileShowChat(true);
      } else if (paramTargetUserId) {
        try {
          const directConv = await chatApi.startDirectConversation({
            target_user_id: paramTargetUserId,
          });
          if (directConv?.conversation_id) {
            setSelectedConvId(directConv.conversation_id);
            setMobileShowChat(true);
            fetchConversations();
          }
        } catch {
          // handled
        }
      } else if (list.length > 0) {
        setSelectedConvId(list[0].conversation_id);
      }
    };
    init();
  }, [fetchConversations, searchParams]);

  // ── 3. Auto-scroll to bottom on new messages ────────────────────────────────
  useEffect(() => {
    if (typeof messagesEndRef.current?.scrollIntoView === 'function') {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOtherUserTyping]);

  // ── 4. Acknowledge unread messages when opening a conversation ──────────────
  useEffect(() => {
    if (selectedConvId && messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg && lastMsg.sender_id !== user?.id) {
        sendReadAck(lastMsg.message_id);
        // Clear local unread badge
        setConversations((prev) =>
          prev.map((c) =>
            c.conversation_id === selectedConvId ? { ...c, unread_count: 0 } : c
          )
        );
      }
    }
  }, [selectedConvId, messages, sendReadAck, user?.id]);

  // ── 5. Send message handler ─────────────────────────────────────────────────
  const handleSend = (e) => {
    if (e) e.preventDefault();
    if (!inputMessage.trim() || !selectedConvId) return;

    sendMessage(inputMessage.trim());
    sendTyping(false);
    setInputMessage('');

    // Update conversation card preview locally
    setConversations((prev) =>
      prev.map((c) =>
        c.conversation_id === selectedConvId
          ? {
              ...c,
              last_message: {
                message_text: inputMessage.trim(),
                sent_at: new Date().toISOString(),
              },
            }
          : c
      )
    );
  };

  // ── 6. Typing debounce handler ──────────────────────────────────────────────
  const handleInputChange = (e) => {
    setInputMessage(e.target.value);
    sendTyping(true);

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      sendTyping(false);
    }, 2000);
  };

  // ── 7. Filtered conversations ───────────────────────────────────────────────
  const filteredConversations = conversations.filter((c) => {
    if (!searchQuery) return true;
    const other = getOtherParticipant(c, user?.id);
    const fullName = `${other?.first_name || ''} ${other?.last_name || ''}`.toLowerCase();
    return fullName.includes(searchQuery.toLowerCase());
  });

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] flex flex-col">
      {/* Header bar */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white py-4 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center border border-white/10 text-emerald-400">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold">Direct Messages</h1>
              <p className="text-[11px] text-slate-400">Real-time chats with equipment owners &amp; sellers</p>
            </div>
          </div>

          <button
            onClick={fetchConversations}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all"
            title="Refresh chats"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Split Chat Workspace */}
      <div className="max-w-7xl w-full mx-auto p-3 sm:p-6 flex-1 flex">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm w-full flex overflow-hidden min-h-[600px] h-[calc(100vh-12rem)]">

          {/* ── LEFT PANE: Conversations List ────────────────────────────────── */}
          <div
            className={`w-full md:w-80 lg:w-96 border-r border-slate-100 flex flex-col bg-slate-50/40 ${
              mobileShowChat ? 'hidden md:flex' : 'flex'
            }`}
          >
            {/* Search Box */}
            <div className="p-4 border-b border-slate-100 bg-white">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-100/80 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            {/* Conversation Cards List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {loadingList ? (
                <div className="space-y-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="h-16 rounded-2xl bg-white border border-slate-100 animate-pulse" />
                  ))}
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="text-center py-16 px-4">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-300 flex items-center justify-center mx-auto mb-3">
                    <MessageSquare className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-bold text-slate-600">No conversations yet</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Click "Message Owner" on an equipment listing or "Chat with Seller" on a product to start!
                  </p>
                </div>
              ) : (
                filteredConversations.map((conv) => (
                  <ConversationCard
                    key={conv.conversation_id}
                    conv={conv}
                    currentUserId={user?.id}
                    isActive={conv.conversation_id === selectedConvId}
                    onSelect={(id) => {
                      setSelectedConvId(id);
                      setMobileShowChat(true);
                      setSearchParams({ conversationId: String(id) });
                    }}
                  />
                ))
              )}
            </div>
          </div>

          {/* ── RIGHT PANE: Active Chat Room ─────────────────────────────────── */}
          <div
            className={`flex-1 flex flex-col bg-white ${
              !mobileShowChat ? 'hidden md:flex' : 'flex'
            }`}
          >
            {selectedConvId && otherUser ? (
              <>
                {/* Chat Header */}
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setMobileShowChat(false)}
                      className="md:hidden p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>

                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-extrabold text-xs flex items-center justify-center shadow-sm">
                      {otherUser.first_name ? otherUser.first_name[0].toUpperCase() : 'U'}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-extrabold text-slate-900">
                          {otherUser.first_name} {otherUser.last_name || ''}
                        </p>
                        <RolePill roleCode={otherUser.role_code} />
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                        <Circle
                          className={`w-2 h-2 fill-current ${
                            isConnected ? 'text-emerald-500' : 'text-amber-400'
                          }`}
                        />
                        <span>{isConnected ? 'Real-time connected' : 'Connecting...'}</span>
                      </div>
                    </div>
                  </div>

                  {isOtherUserTyping && (
                    <span className="text-xs text-emerald-600 font-semibold italic animate-pulse flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> typing...
                    </span>
                  )}
                </div>

                {/* Message Feed */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5 bg-slate-50/50">
                  {isLoadingHistory ? (
                    <div className="flex items-center justify-center h-full">
                      <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center py-12">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                        <MessageSquare className="w-7 h-7" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">
                        Say hello to {otherUser.first_name}!
                      </p>
                      <p className="text-xs text-slate-400 mt-1 max-w-xs">
                        Discuss rental terms, delivery schedules, price discounts, or product inquiries.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMe = msg.sender_id === user?.id;
                      const timeStr = msg.sent_at
                        ? new Date(msg.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : '';

                      return (
                        <div
                          key={msg.message_id}
                          className={`flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}
                        >
                          {!isMe && (
                            <div className="w-7 h-7 rounded-xl bg-slate-200 text-slate-600 font-bold text-[10px] flex items-center justify-center shrink-0 mb-1">
                              {otherUser.first_name ? otherUser.first_name[0].toUpperCase() : 'U'}
                            </div>
                          )}

                          <div className={`max-w-[78%] sm:max-w-md ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                            <div
                              className={`px-4 py-2.5 rounded-2xl text-xs leading-relaxed shadow-sm break-words ${
                                isMe
                                  ? 'bg-gradient-to-tr from-emerald-600 to-teal-600 text-white rounded-br-none'
                                  : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-none'
                              }`}
                            >
                              <p className="whitespace-pre-wrap">{msg.message_text}</p>
                            </div>

                            <div className="flex items-center gap-1 text-[9px] text-slate-400 mt-1 px-1">
                              <span>{timeStr}</span>
                              {isMe && (
                                msg.read_at ? (
                                  <CheckCheck className="w-3 h-3 text-emerald-600" title="Read" />
                                ) : (
                                  <Check className="w-3 h-3 text-slate-400" title="Sent" />
                                )
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Bar */}
                <form
                  onSubmit={handleSend}
                  className="p-3 sm:p-4 bg-white border-t border-slate-100 flex items-center gap-2 shrink-0"
                >
                  <input
                    type="text"
                    placeholder="Type your message... (Enter to send)"
                    value={inputMessage}
                    onChange={handleInputChange}
                    className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                  />
                  <button
                    type="submit"
                    disabled={!inputMessage.trim()}
                    className="p-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center"
                    title="Send"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-slate-50/30">
                <div className="w-16 h-16 rounded-3xl bg-slate-100 text-slate-300 flex items-center justify-center mb-4">
                  <MessageSquare className="w-8 h-8" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-700">Select a conversation</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm">
                  Choose a contact from the list on the left to start real-time messaging.
                </p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
