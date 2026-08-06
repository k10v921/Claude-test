import { useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import { AppNotification } from "../api/types";

export function NotificationBell() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  function load() {
    api.get<AppNotification[]>("/notifications").then(setNotifications);
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  async function markRead(n: AppNotification) {
    if (n.read) return;
    await api.post(`/notifications/${n.id}/read`);
    setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="notification-bell" ref={boxRef}>
      <button className="btn" onClick={() => setOpen((o) => !o)} aria-label="Notifications">
        🔔{unreadCount > 0 && <span className="notification-dot">{unreadCount}</span>}
      </button>
      {open && (
        <div className="notification-panel">
          <div className="notification-panel-header">Notifications</div>
          {notifications.length === 0 && <div className="muted" style={{ padding: 16 }}>No notifications.</div>}
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`notification-item ${n.read ? "" : "unread"}`}
              onClick={() => markRead(n)}
            >
              <div className="notification-title">{n.title}</div>
              <div className="notification-body">{n.body}</div>
              <div className="notification-meta">{new Date(n.createdAt).toLocaleString()}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
