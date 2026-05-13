import { useState, useEffect, useCallback } from 'react';
import { subscriptionAPI, notificationAPI } from '../services/api';
import SubscriptionCard from '../components/SubscriptionCard';
import NotificationPanel from '../components/NotificationPanel';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { MdExplore } from 'react-icons/md';
import toast from 'react-hot-toast';

export default function UserDashboard() {
  const { user } = useAuth();
  const [subscriptions, setSubscriptions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelLoading, setCancelLoading] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [subsRes, notifRes] = await Promise.all([
        subscriptionAPI.getMy(),
        notificationAPI.getMy(),
      ]);
      setSubscriptions(subsRes.data);
      setNotifications(notifRes.data);
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this subscription?')) return;
    setCancelLoading(true);
    try {
      await subscriptionAPI.cancel(id);
      toast.success('Subscription cancelled');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to cancel');
    } finally {
      setCancelLoading(false);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await notificationAPI.markRead(id);
      setNotifications((prev) => prev.map((n) => n._id === id ? { ...n, isRead: true } : n));
    } catch {
      toast.error('Failed to mark notification');
    }
  };

  if (loading) return <LoadingSpinner />;

  const activeSub = subscriptions.find((s) => s.status === 'active');
  const pastSubs = subscriptions.filter((s) => s.status !== 'active');

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Welcome, {user?.name}!</h1>
        <p>Manage your subscriptions and notifications</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-xl)', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
          <div>
            <h2 style={{ fontSize: 'var(--font-lg)', fontWeight: 700, marginBottom: 'var(--space-md)', color: 'var(--text-primary)' }}>
              Active Subscription
            </h2>
            {activeSub ? (
              <SubscriptionCard subscription={activeSub} onCancel={handleCancel} loading={cancelLoading} />
            ) : (
              <div className="card empty-state">
                <p className="empty-state-text">No active subscription</p>
                <p className="empty-state-sub" style={{ marginBottom: 'var(--space-lg)' }}>
                  Browse our plans to get started
                </p>
                <Link to="/plans" className="btn btn-primary">
                  <MdExplore /> Browse Plans
                </Link>
              </div>
            )}
          </div>

          {pastSubs.length > 0 && (
            <div>
              <h2 style={{ fontSize: 'var(--font-lg)', fontWeight: 700, marginBottom: 'var(--space-md)', color: 'var(--text-primary)' }}>
                Subscription History
              </h2>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Plan</th>
                      <th>Status</th>
                      <th>Start Date</th>
                      <th>End Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pastSubs.map((s) => (
                      <tr key={s._id}>
                        <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{s.planId?.name || 'Unknown'}</td>
                        <td><span className={`badge badge-${s.status}`}>{s.status}</span></td>
                        <td>{new Date(s.startDate).toLocaleDateString()}</td>
                        <td>{new Date(s.endDate).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div>
          <NotificationPanel notifications={notifications} onMarkRead={handleMarkRead} />
        </div>
      </div>
    </div>
  );
}
