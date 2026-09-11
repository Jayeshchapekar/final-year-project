import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuthStore } from '../context/useAuthStore';
import { chatApi } from '../api/chatApi';

/**
 * Custom React Hook managing real-time WebSocket connection for a chat conversation.
 * @param {number|null} conversationId
 */
export function useWebSocketChat(conversationId) {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const [messages, setMessages] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isOtherUserTyping, setIsOtherUserTyping] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const socketRef = useRef(null);
  const pingIntervalRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);

  // ── 1. Fetch initial message history via REST ────────────────────────────────
  const loadHistory = useCallback(async (convId) => {
    if (!convId) return;
    setIsLoadingHistory(true);
    try {
      const res = await chatApi.getMessages(convId, { limit: 100 });
      const items = res?.items ? [...res.items].reverse() : [];
      setMessages(items);
    } catch {
      // handled
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    if (conversationId) {
      loadHistory(conversationId);
    } else {
      setMessages([]);
    }
  }, [conversationId, loadHistory]);

  // ── 2. WebSocket connection management ────────────────────────────────────────
  useEffect(() => {
    if (!conversationId || !token) {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      setIsConnected(false);
      return;
    }

    let isMounted = true;

    const connectWebSocket = () => {
      try {
        const rawBase = import.meta.env.VITE_API_BASE_URL || window.location.origin;
        const wsBase = rawBase.replace(/^http/, 'ws');
        const wsUrl = `${wsBase}/api/v1/ws/chat/${conversationId}?token=${encodeURIComponent(token)}`;

        const ws = new WebSocket(wsUrl);
        socketRef.current = ws;

        ws.onopen = () => {
          if (!isMounted) return;
          setIsConnected(true);

          // Start 25s ping heartbeat
          if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
          pingIntervalRef.current = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'ping' }));
            }
          }, 25000);
        };

        ws.onmessage = (event) => {
          if (!isMounted) return;
          try {
            const data = JSON.parse(event.data);

            if (data.type === 'chat_message' && data.message) {
              setMessages((prev) => {
                // Deduplicate if already present
                if (prev.some((m) => m.message_id === data.message.message_id)) {
                  return prev;
                }
                return [...prev, data.message];
              });
              // Reset other user typing status
              setIsOtherUserTyping(false);
            } else if (data.type === 'user_typing') {
              if (data.sender_id !== user?.id) {
                setIsOtherUserTyping(Boolean(data.is_typing));
                if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                if (data.is_typing) {
                  typingTimeoutRef.current = setTimeout(() => {
                    setIsOtherUserTyping(false);
                  }, 4000);
                }
              }
            } else if (data.type === 'message_read') {
              // Update read status for messages up to last_read_message_id
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.message_id <= data.last_read_message_id
                    ? { ...msg, read_at: msg.read_at || new Date().toISOString() }
                    : msg
                )
              );
            }
          } catch {
            // non-json or unhandled payload
          }
        };

        ws.onclose = () => {
          if (!isMounted) return;
          setIsConnected(false);
          if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);

          // Auto-reconnect after 3 seconds if still mounted
          if (isMounted) {
            reconnectTimeoutRef.current = setTimeout(() => {
              connectWebSocket();
            }, 3000);
          }
        };

        ws.onerror = () => {
          ws.close();
        };
      } catch {
        setIsConnected(false);
      }
    };

    connectWebSocket();

    return () => {
      isMounted = false;
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [conversationId, token, user?.id]);

  // ── 3. Send Message ─────────────────────────────────────────────────────────
  const sendMessage = useCallback(
    async (text, replyToId = null) => {
      if (!text || !text.trim() || !conversationId) return;

      const payload = {
        type: 'chat_message',
        message_text: text.trim(),
        reply_to_message_id: replyToId,
      };

      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify(payload));
      } else {
        // Fallback to REST API if WebSocket is not currently connected
        try {
          const sent = await chatApi.sendMessage(conversationId, {
            message_text: text.trim(),
            message_type: 'TEXT',
            reply_to_message_id: replyToId,
          });
          if (sent) {
            setMessages((prev) => [...prev, sent]);
          }
        } catch {
          // handled
        }
      }
    },
    [conversationId]
  );

  // ── 4. Send Typing Indicator ────────────────────────────────────────────────
  const sendTyping = useCallback(
    (isTyping) => {
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            type: 'typing',
            is_typing: Boolean(isTyping),
          })
        );
      }
    },
    []
  );

  // ── 5. Send Read Acknowledgment ────────────────────────────────────────────
  const sendReadAck = useCallback(
    (lastReadMessageId) => {
      if (!lastReadMessageId || !conversationId) return;

      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            type: 'read_ack',
            last_read_message_id: lastReadMessageId,
          })
        );
      } else {
        chatApi.markAsRead(conversationId, lastReadMessageId).catch(() => {});
      }
    },
    [conversationId]
  );

  const reloadHistory = useCallback(() => {
    loadHistory(conversationId);
  }, [conversationId, loadHistory]);

  return {
    messages,
    isConnected,
    isOtherUserTyping,
    isLoadingHistory,
    sendMessage,
    sendTyping,
    sendReadAck,
    reloadHistory,
  };
}
