import { MdCalendarToday, MdAccessTime, MdCancel } from 'react-icons/md';
import './SubscriptionCard.css';

export default function SubscriptionCard({ subscription, onCancel, loading }) {
  const plan = subscription.planId;
  const start = new Date(subscription.startDate);
  const end = new Date(subscription.endDate);
  const now = new Date();
  const daysRemaining = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));
  const totalDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  const progress = Math.min(100, ((totalDays - daysRemaining) / totalDays) * 100);

  return (
    <div className="subscription-card card animate-fadeIn">
      <div className="sub-card-header">
        <div>
          <h3 className="sub-card-plan">{plan?.name || 'Unknown Plan'}</h3>
          <span className={`badge badge-${subscription.status}`}>{subscription.status}</span>
          <span className={`badge badge-${subscription.paymentStatus}`} style={{ marginLeft: '0.5rem' }}>
            {subscription.paymentStatus}
          </span>
        </div>
        {subscription.status === 'active' && (
          <div className="sub-card-days">
            <span className="sub-card-days-number">{daysRemaining}</span>
            <span className="sub-card-days-label">days left</span>
          </div>
        )}
      </div>

      {subscription.status === 'active' && (
        <div className="sub-card-progress">
          <div className="sub-card-progress-bar" style={{ width: `${progress}%` }}></div>
        </div>
      )}

      <div className="sub-card-details">
        <div className="sub-card-detail">
          <MdCalendarToday className="sub-card-detail-icon" />
          <span>Started: {start.toLocaleDateString()}</span>
        </div>
        <div className="sub-card-detail">
          <MdAccessTime className="sub-card-detail-icon" />
          <span>{subscription.status === 'active' ? 'Expires' : 'Ended'}: {end.toLocaleDateString()}</span>
        </div>
      </div>

      {subscription.status === 'active' && onCancel && (
        <button
          className="btn btn-danger btn-sm sub-card-cancel"
          onClick={() => onCancel(subscription._id)}
          disabled={loading}
        >
          <MdCancel /> {loading ? 'Cancelling...' : 'Cancel Subscription'}
        </button>
      )}
    </div>
  );
}
