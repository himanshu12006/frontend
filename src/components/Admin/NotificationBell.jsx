// src/components/Admin/NotificationBell.jsx
// PURPOSE: Admin header notification bell with dropdown panel
// - Polls for notifications every 30 seconds
// - Shows unread count badge
// - Dropdown panel lists notifications with timestamps and mark-as-read actions
// - Fully integrated with the existing admin dark theme

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, X, CheckCheck, Trash2, ShoppingCart, AlertTriangle, XCircle, Package } from 'lucide-react';
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} from '../../services/notificationService';

// Icon and color map per notification type
const TYPE_CONFIG = {
  new_order: {
    icon: ShoppingCart,
    iconColor: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/20',
    dotColor: 'bg-emerald-400',
  },
  cancelled_order: {
    icon: XCircle,
    iconColor: 'text-red-400',
    bgColor: 'bg-red-500/10',
    borderColor: 'border-red-500/20',
    dotColor: 'bg-red-400',
  },
  low_stock: {
    icon: AlertTriangle,
    iconColor: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/20',
    dotColor: 'bg-amber-400',
  },
  new_user: {
    icon: Package,
    iconColor: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/20',
    dotColor: 'bg-blue-400',
  },
};

const DEFAULT_TYPE = {
  icon: Bell,
  iconColor: 'text-[#C5A880]',
  bgColor: 'bg-[#C5A880]/10',
  borderColor: 'border-[#C5A880]/20',
  dotColor: 'bg-[#C5A880]',
};

// Format relative time (e.g. "2 mins ago")
function formatRelativeTime(dateString) {
  const now = new Date();
  const then = new Date(dateString);
  const diffMs = now - then;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return 'just now';
  if (diffMin < 60) return `${diffMin} min${diffMin !== 1 ? 's' : ''} ago`;
  if (diffHour < 24) return `${diffHour} hour${diffHour !== 1 ? 's' : ''} ago`;
  if (diffDay < 7) return `${diffDay} day${diffDay !== 1 ? 's' : ''} ago`;
  return then.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const panelRef = useRef(null);
  const bellRef = useRef(null);
  const pollTimerRef = useRef(null);

  // Fetch notifications from backend
  const fetchNotifications = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const result = await getNotifications();
      if (result) {
        setNotifications(result.notifications || []);
        setUnreadCount(result.unreadCount || 0);
      }
    } catch {
      // Silently fail — notification errors should never break the admin panel
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Initial fetch + polling every 30 seconds
  useEffect(() => {
    fetchNotifications();
    pollTimerRef.current = setInterval(() => fetchNotifications(true), 30000);
    return () => clearInterval(pollTimerRef.current);
  }, [fetchNotifications]);

  // Close panel when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target) &&
        bellRef.current &&
        !bellRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Mark single notification as read
  const handleMarkRead = async (id, e) => {
    e.stopPropagation();
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // Silently fail
    }
  };

  // Delete notification
  const handleDelete = async (id, e) => {
    e.stopPropagation();
    const notif = notifications.find((n) => n._id === id);
    try {
      await deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      if (notif && !notif.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch {
      // Silently fail
    }
  };

  // Mark all as read
  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Silently fail
    }
  };

  const unread = notifications.filter((n) => !n.isRead);
  const read = notifications.filter((n) => n.isRead);

  return (
    <div className="relative">
      {/* Bell Button */}
      <button
        ref={bellRef}
        id="admin-notification-bell"
        onClick={() => setOpen((prev) => !prev)}
        className="relative w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:border-[#C5A880]/40 transition-all"
        aria-label={`Notifications (${unreadCount} unread)`}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-0.5 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center leading-none">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {open && (
        <div
          ref={panelRef}
          id="admin-notification-panel"
          className="absolute right-0 top-11 w-[360px] max-h-[480px] bg-[#0f1623] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150"
        >
          {/* Panel Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 flex-shrink-0">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#C5A880]" />
              <span className="text-white font-semibold text-sm">Notifications</span>
              {unreadCount > 0 && (
                <span className="bg-red-500/20 text-red-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full border border-red-500/30">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="flex items-center gap-1 text-[10px] text-[#C5A880] hover:text-white transition-colors font-medium px-2 py-1 rounded-lg hover:bg-white/5"
                  title="Mark all as read"
                >
                  <CheckCheck className="w-3 h-3" />
                  All read
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/5 transition-all"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Notification List */}
          <div className="overflow-y-auto flex-1 divide-y divide-white/5">
            {loading ? (
              <div className="flex items-center justify-center py-10">
                <div className="w-6 h-6 border-2 border-[#C5A880]/30 border-t-[#C5A880] rounded-full animate-spin" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                <Bell className="w-8 h-8 text-slate-600 mb-3" />
                <p className="text-slate-400 text-sm font-medium">All caught up!</p>
                <p className="text-slate-600 text-xs mt-1">No notifications yet. New orders & alerts will appear here.</p>
              </div>
            ) : (
              <>
                {/* Unread section */}
                {unread.length > 0 && (
                  <div>
                    <div className="px-4 py-2 bg-white/3">
                      <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Unread</span>
                    </div>
                    {unread.map((notif) => (
                      <NotificationItem
                        key={notif._id}
                        notif={notif}
                        onMarkRead={handleMarkRead}
                        onDelete={handleDelete}
                      />
                    ))}
                  </div>
                )}

                {/* Read section */}
                {read.length > 0 && (
                  <div>
                    {unread.length > 0 && (
                      <div className="px-4 py-2 bg-white/3">
                        <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Earlier</span>
                      </div>
                    )}
                    {read.map((notif) => (
                      <NotificationItem
                        key={notif._id}
                        notif={notif}
                        onMarkRead={handleMarkRead}
                        onDelete={handleDelete}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Panel Footer */}
          {notifications.length > 0 && (
            <div className="border-t border-white/5 px-4 py-2.5 flex-shrink-0">
              <button
                onClick={() => fetchNotifications()}
                className="text-[10px] text-slate-500 hover:text-[#C5A880] transition-colors font-medium"
              >
                ↻ Refresh
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Individual Notification Item ─────────────────────────────────────────────
function NotificationItem({ notif, onMarkRead, onDelete }) {
  const config = TYPE_CONFIG[notif.type] || DEFAULT_TYPE;
  const Icon = config.icon;

  return (
    <div
      className={`group relative flex items-start gap-3 px-4 py-3 hover:bg-white/3 transition-colors ${
        !notif.isRead ? 'bg-white/2' : ''
      }`}
    >
      {/* Unread dot */}
      {!notif.isRead && (
        <span className={`absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ${config.dotColor}`} />
      )}

      {/* Icon */}
      <div className={`w-8 h-8 rounded-xl ${config.bgColor} border ${config.borderColor} flex items-center justify-center flex-shrink-0 mt-0.5`}>
        <Icon className={`w-4 h-4 ${config.iconColor}`} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className={`text-xs font-semibold leading-tight ${notif.isRead ? 'text-slate-400' : 'text-white'}`}>
          {notif.title}
        </p>
        <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed line-clamp-2">
          {notif.message}
        </p>
        <p className="text-[10px] text-slate-600 mt-1">
          {formatRelativeTime(notif.createdAt)}
          {notif.refLabel && (
            <span className="ml-1.5 text-[#C5A880]/70">{notif.refLabel}</span>
          )}
        </p>
      </div>

      {/* Actions (visible on hover) */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 pt-0.5">
        {!notif.isRead && (
          <button
            onClick={(e) => onMarkRead(notif._id, e)}
            className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10 transition-all"
            title="Mark as read"
          >
            <CheckCheck className="w-3 h-3" />
          </button>
        )}
        <button
          onClick={(e) => onDelete(notif._id, e)}
          className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
          title="Delete"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
