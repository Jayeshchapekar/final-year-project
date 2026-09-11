import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { reviewsApi } from '../../api/reviewsApi';
import { formatDate } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  Bell, CheckCheck, X, Calendar, ShoppingBag,
  ShieldAlert, DollarSign, MessageSquare, ExternalLink,
  Loader2, Check
} from 'lucide-react';

import { useAuthStore } from '../../context/useAuthStore';

function getNotifIcon(type) {
  switch (type) {
    case 'BOOKING':
      return <Calendar className="w-4 h-4 text-emerald-600" />;
    case 'ORDER':
      return <ShoppingBag className="w-4 h-4 text-blue-600" />;
    case 'DISPUTE':
      return <ShieldAlert className="w-4 h-4 text-red-600" />;
    case 'PAYMENT':
      return <DollarSign className="w-4 h-4 text-amber-600" />;
    default:
      return <MessageSquare className="w-4 h-4 text-indigo-600" />;
  }
}

function NotificationsDrawerComponent() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const drawerRef = useRef(null);
  const navigate = useNavigate();

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await reviewsApi.getNotifications({ limit: 20 });
      setNotifications(res?.items || []);
      setUnreadCount(res?.unread_count || 0);
    } catch {
      // silently fail if not logged in or error
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // 30s polling
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Close drawer on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (drawerRef.current && !drawerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await reviewsApi.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to mark all as read');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.is_read) {
      try {
        await reviewsApi.markNotificationRead(notif.notification_id);
        setNotifications((prev) =>
          prev.map((n) =>
            n.notification_id === notif.notification_id ? { ...n, is_read: true } : n
          )
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch {
        // ignore
      }
    }
    setIsOpen(false);
    if (notif.action_url) {
      navigate(notif.action_url);
    }
  };

  return (
    <div className="relative" ref={drawerRef}>
      {/* Bell Trigger Button */}
      <button
        onClick={() => {
          setIsOpen((prev) => {
            if (!prev) fetchNotifications();
            return !prev;
          });
        }}
        className="relative flex items-center justify-center w-9 h-9 rounded-xl text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-200 hover:border-emerald-200 transition-all"
        title="Notifications"
        aria-label="Open notifications"
      >
        <Bell className="w-4.5 h-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-red-600 text-white text-[10px] font-extrabold rounded-full flex items-center justify-center px-1 shadow-md animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Drawer Panel */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-3xl border border-slate-200 shadow-2xl shadow-slate-200/80 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
          
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-600" />
              <h3 className="text-xs font-extrabold text-slate-900">Notifications</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  disabled={markingAll}
                  className="text-[10px] font-extrabold text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1"
                >
                  <CheckCheck className="w-3 h-3" />
                  {markingAll ? 'Marking...' : 'Mark all read'}
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* List Content */}
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="text-center py-12 px-4">
                <Bell className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-600">No notifications yet</p>
                <p className="text-[10px] text-slate-400 mt-0.5">You are up to date on all bookings and orders.</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.notification_id}
                  onClick={() => handleNotificationClick(n)}
                  className={`p-4 hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 ${
                    !n.is_read ? 'bg-emerald-50/30' : ''
                  }`}
                >
                  <div className="p-2 bg-slate-100 rounded-xl shrink-0 mt-0.5">
                    {getNotifIcon(n.reference_type)}
                  </div>

                  <div className="flex-1 space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h4 className="text-xs font-extrabold text-slate-900 leading-snug">
                        {n.title}
                      </h4>
                      {!n.is_read && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      )}
                    </div>

                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {n.message}
                    </p>

                    <p className="text-[10px] text-slate-400 font-medium">
                      {formatDate(n.created_at)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

        </div>
      )}
    </div>
  );
}

const NotificationsDrawer = React.memo(NotificationsDrawerComponent);
export default NotificationsDrawer;
