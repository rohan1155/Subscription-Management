import { MdCheck, MdStar, MdSwapHoriz } from 'react-icons/md';
import './PlanCard.css';

export default function PlanCard({ plan, onSubscribe, onChangePlan, isSubscribed, hasActiveSub, isPopular, loading }) {
  return (
    <div className={`plan-card card animate-fadeIn ${isPopular ? 'plan-card-popular' : ''}`}>
      {isPopular && <div className="plan-card-badge"><MdStar /> Most Popular</div>}
      <div className="plan-card-header">
        <h3 className="plan-card-name">{plan.name}</h3>
        <div className="plan-card-price">
          <span className="plan-card-currency">$</span>
          <span className="plan-card-amount">{plan.price}</span>
          <span className="plan-card-period">/ {plan.durationDays} days</span>
        </div>
      </div>
      <p className="plan-card-description">{plan.description}</p>
      <ul className="plan-card-features">
        {plan.features?.map((f, i) => (
          <li key={i} className="plan-card-feature">
            <MdCheck className="plan-card-feature-icon" /> {f}
          </li>
        ))}
      </ul>
      <div className="plan-card-footer">
        {isSubscribed ? (
          <button className="btn btn-secondary btn-lg" disabled style={{ width: '100%' }}>
            Currently Subscribed
          </button>
        ) : hasActiveSub ? (
          <button
            className={`btn btn-accent btn-lg`}
            style={{ width: '100%' }}
            onClick={() => onChangePlan?.(plan._id)}
            disabled={loading}
          >
            {loading ? 'Switching...' : <><MdSwapHoriz /> Switch Plan</>}
          </button>
        ) : (
          <button
            className={`btn ${isPopular ? 'btn-primary' : 'btn-secondary'} btn-lg`}
            style={{ width: '100%' }}
            onClick={() => onSubscribe?.(plan._id)}
            disabled={loading}
          >
            {loading ? 'Processing...' : 'Subscribe Now'}
          </button>
        )}
      </div>
    </div>
  );
}
