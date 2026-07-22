import { useEffect, useRef, useState } from 'react';
import { Bell, Checks, Tray } from '@phosphor-icons/react';
import * as api from '../api/misc';
import { useSocket } from '../context/SocketContext';

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const { socket } = useSocket();
  const ref = useRef(null);

  useEffect(() => {
    api.listNotifications().then(setNotifications).catch(() => {});
  }, []);

  useEffect(() => {
    if (!socket) return;
    const handler = (n) => setNotifications((prev) => [n, ...prev]);
    socket.on('notification:new', handler);
    return () => socket.off('notification:new', handler);
  }, [socket]);

  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAll = async () => {
    await api.markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <div className="menu-anchor" ref={ref}>
      <button className="tb-icon" onClick={() => setOpen((o) => !o)}>
        <Bell weight={unreadCount > 0 ? 'fill' : 'regular'} />
        {unreadCount > 0 && (
          <>
            <span className="tb-ping" />
            <span className="tb-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
          </>
        )}
      </button>

      {open && (
        <div className="dropdown" style={{ width: 336 }}>
          <div className="notif-head">
            Notifications
            {notifications.length > 0 && (
              <button onClick={handleMarkAll}>
                <Checks size={13} /> Mark all read
              </button>
            )}
          </div>
          <div className="notif-list">
            {notifications.length === 0 && (
              <div className="empty-note" style={{ padding: '32px 16px' }}>
                <Tray />
                <span className="e-title">All caught up</span>
                No notifications yet.
              </div>
            )}
            {notifications.slice(0, 20).map((n) => (
              <div key={n.id || n._id} className={`notif-row ${n.read ? 'read' : 'unread'}`}>
                <span className="n-dot" />
                <span>{n.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
