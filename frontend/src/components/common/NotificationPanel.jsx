import { Bell, CheckCheck } from 'lucide-react';
import { useSocket } from '../../hooks/useSocket';
import { formatDateTime } from '../../utils/constants';

export function NotificationPanel({ open, onClose }) {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();

  if (!open) return null;

  return (
    <div className="absolute right-0 top-12 z-50 w-80 rounded-xl border border-[#E5E7EB] bg-white shadow-xl sm:w-96">
      <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#C62828]" />
          <span className="text-sm font-semibold text-[#1F2937]">
            Notifications ({unreadCount})
          </span>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C62828] hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-slate-600"
          >
            Close
          </button>
        </div>
      </div>

      <div className="max-h-96 divide-y divide-[#E5E7EB] overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            No notifications yet. Live alerts will appear here.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => !n.isRead && markAsRead(n._id)}
              className={`cursor-pointer px-4 py-3 transition-colors hover:bg-slate-50 ${
                n.isRead ? 'bg-white' : 'bg-[#FEF2F2]/60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold text-[#1F2937]">{n.title}</p>
                {!n.isRead && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#C62828]" />}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{n.message}</p>
              <p className="mt-1.5 text-[11px] text-slate-400">{formatDateTime(n.createdAt)}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
