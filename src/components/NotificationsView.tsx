import { useState } from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function NotificationsView() {
  const { notifications, markNotificationRead, markAllNotificationsRead, clearNotifications } = useApp();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const items = notifications.filter((n) => (filter === 'unread' ? !n.is_read : true));

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-[#F5F7FF]">Notification Center</h3>
          <p className="text-xs text-[#929BB0]">
            Centralized alerts for task assignments, approvals, deadlines, overdue items, and workflows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-1 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-xs">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-lg cursor-pointer ${
                filter === 'all' ? 'bg-[#0047FF] text-white' : 'text-[#929BB0]'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-3 py-1 rounded-lg cursor-pointer ${
                filter === 'unread' ? 'bg-[#0047FF] text-white' : 'text-[#929BB0]'
              }`}
            >
              Unread ({notifications.filter((n) => !n.is_read).length})
            </button>
          </div>

          <button
            onClick={markAllNotificationsRead}
            className="px-3 py-2 rounded-xl bg-[#0047FF]/15 hover:bg-[#0047FF]/25 border border-[#2563FF]/30 text-xs text-[#8AB4FF] flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark All Read
          </button>

          <button
            onClick={clearNotifications}
            className="px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-xs text-red-300 flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {items.length === 0 ? (
          <div className="glass-panel rounded-2xl p-10 text-center text-xs text-[#929BB0]">
            No notifications to display.
          </div>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              onClick={() => markNotificationRead(n.id)}
              className={`glass-panel rounded-2xl p-4 flex items-start justify-between gap-4 cursor-pointer transition-all ${
                n.is_read ? 'opacity-70' : 'border-[#2563FF]/45 bg-[#0047FF]/5'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#0047FF]/20 flex items-center justify-center text-[#8AB4FF] shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#F5F7FF]">{n.title}</span>
                    {!n.is_read && <span className="w-2 h-2 rounded-full bg-[#2563FF]" />}
                  </div>
                  <p className="text-xs text-[#929BB0] mt-0.5">{n.message}</p>
                  <span className="text-[10px] font-mono text-[#8AB4FF] uppercase mt-1 inline-block">
                    {n.type}
                  </span>
                </div>
              </div>
              <span className="text-[11px] text-[#929BB0] shrink-0">
                {new Date(n.created_at).toLocaleString()}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

