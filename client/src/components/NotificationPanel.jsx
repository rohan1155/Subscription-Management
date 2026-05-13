import { MdNotifications, MdMarkEmailRead, MdWarning, MdInfo } from 'react-icons/md';
import './NotificationPanel.css';

export default function NotificationPanel({ notifications, onMarkRead }) {
  if (!notifications || notifications.length === 0) {
    return (
      <div className="notif-panel card animate-fadeIn">
        <h3 className="notif-panel-title"><MdNotifications /> Notifications</h3>
        <div className="empty-state" style={{ padding: 'var(--space-xl)' }}>
          <p className="empty-state-text">No notifications</p>
          <p className="empty-state-sub">You're all caught up!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="notif-panel card animate-fadeIn">
      <h3 className="notif-panel-title"><MdNotifications /> Notifications</h3>
      <div className="notif-list">
        {notifications.map((n) => (
          <div key={n._id} className={`notif-item ${!n.isRead ? 'notif-unread' : ''}`}>
            <div className="notif-icon">
              {n.type === 'renewal' ? <MdInfo size={20} /> : <MdWarning size={20} />}
            </div>
            <div className="notif-content">
              <p className="notif-message">{n.message}</p>
              <span className="notif-time">
                {new Date(n.sentAt).toLocaleDateString()} at {new Date(n.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <div className="notif-actions">
              <span className={`badge badge-${n.type}`}>{n.type}</span>
              {!n.isRead && (
                <button className="btn btn-sm btn-secondary" onClick={() => onMarkRead(n._id)} title="Mark as read">
                  <MdMarkEmailRead />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
