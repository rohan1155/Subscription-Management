import './StatsCard.css';

export default function StatsCard({ icon, label, value, color = 'var(--accent-primary)' }) {
  return (
    <div className="stats-card card animate-fadeIn">
      <div className="stats-card-icon" style={{ color, background: `${color}20` }}>
        {icon}
      </div>
      <div className="stats-card-content">
        <span className="stats-card-value">{value}</span>
        <span className="stats-card-label">{label}</span>
      </div>
    </div>
  );
}
