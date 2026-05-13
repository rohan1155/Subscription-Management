import { useState, useEffect, useCallback } from 'react';
import { adminAPI } from '../services/api';
import StatsCard from '../components/StatsCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { MdPeople, MdSubscriptions, MdAttachMoney, MdWarning } from 'react-icons/md';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import toast from 'react-hot-toast';
import './AdminDashboard.css';

const PIE_COLORS = ['#22c55e', '#ef4444', '#f59e0b'];

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [analyticsRes, subsRes] = await Promise.all([
        adminAPI.getAnalytics(),
        adminAPI.getSubscriptions(filter ? { status: filter } : {}),
      ]);
      setAnalytics(analyticsRes.data);
      setSubscriptions(subsRes.data);
    } catch {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filteredSubs = subscriptions.filter((s) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      s.userId?.name?.toLowerCase().includes(q) ||
      s.userId?.email?.toLowerCase().includes(q) ||
      s.planId?.name?.toLowerCase().includes(q)
    );
  });

  if (loading) return <LoadingSpinner />;

  const pieData = analytics?.statusDistribution?.map((d) => ({
    name: d._id.charAt(0).toUpperCase() + d._id.slice(1),
    value: d.count,
  })) || [];

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Admin Dashboard</h1>
        <p>Monitor subscriptions and platform analytics</p>
      </div>

      <div className="grid grid-4 stagger-children" style={{ marginBottom: 'var(--space-2xl)' }}>
        <StatsCard icon={<MdPeople />} label="Total Users" value={analytics?.totalUsers || 0} color="var(--info)" />
        <StatsCard icon={<MdSubscriptions />} label="Active Subscriptions" value={analytics?.activeSubscriptions || 0} color="var(--success)" />
        <StatsCard icon={<MdAttachMoney />} label="Monthly Revenue" value={`$${(analytics?.monthlyRevenue || 0).toFixed(2)}`} color="var(--accent-primary)" />
        <StatsCard icon={<MdWarning />} label="Expiring This Week" value={analytics?.expiringThisWeek || 0} color="var(--warning)" />
      </div>

      <div className="admin-charts">
        <div className="card animate-fadeIn">
          <h3 className="chart-title">Monthly Enrollments</h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={analytics?.enrollmentTrends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f1f5f9' }}
                />
                <Bar dataKey="count" fill="url(#barGradient)" radius={[6, 6, 0, 0]} />
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" />
                    <stop offset="100%" stopColor="#6366f1" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card animate-fadeIn">
          <h3 className="chart-title">Subscription Status</h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} innerRadius={60} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f1f5f9' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="admin-subs-section animate-fadeIn">
        <div className="admin-subs-header">
          <h3>All Subscriptions</h3>
          <div className="admin-subs-controls">
            <input
              type="text"
              className="form-input"
              placeholder="Search by name, email, or plan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ maxWidth: '300px' }}
            />
            <select className="form-input" value={filter} onChange={(e) => setFilter(e.target.value)} style={{ maxWidth: '160px' }}>
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Payment</th>
                <th>Start Date</th>
                <th>End Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubs.map((s) => (
                <tr key={s._id}>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{s.userId?.name || 'N/A'}</td>
                  <td>{s.userId?.email || 'N/A'}</td>
                  <td>{s.planId?.name || 'N/A'}</td>
                  <td><span className={`badge badge-${s.status}`}>{s.status}</span></td>
                  <td><span className={`badge badge-${s.paymentStatus}`}>{s.paymentStatus}</span></td>
                  <td>{new Date(s.startDate).toLocaleDateString()}</td>
                  <td>{new Date(s.endDate).toLocaleDateString()}</td>
                </tr>
              ))}
              {filteredSubs.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 'var(--space-2xl)', color: 'var(--text-muted)' }}>No subscriptions found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
