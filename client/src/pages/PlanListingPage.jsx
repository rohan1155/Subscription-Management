import { useState, useEffect } from 'react';
import { planAPI, subscriptionAPI } from '../services/api';
import PlanCard from '../components/PlanCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function PlanListingPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [activePlanId, setActivePlanId] = useState(null);
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchData() {
      try {
        const plansRes = await planAPI.getPlans();
        setPlans(plansRes.data);
        if (isAuthenticated && !isAdmin) {
          const subsRes = await subscriptionAPI.getMy();
          const activeSub = subsRes.data.find((s) => s.status === 'active');
          if (activeSub) setActivePlanId(activeSub.planId?._id);
        }
      } catch (err) {
        toast.error('Failed to load plans');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [isAuthenticated, isAdmin]);

  const handleSubscribe = async (planId) => {
    if (!isAuthenticated) {
      toast('Please sign in to subscribe', { icon: '🔒' });
      navigate('/login');
      return;
    }
    setActionLoading(planId);
    try {
      await subscriptionAPI.subscribe(planId);
      toast.success('Successfully subscribed!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to subscribe');
    } finally {
      setActionLoading(null);
    }
  };

  const handleChangePlan = async (planId) => {
    const targetPlan = plans.find((p) => p._id === planId);
    const currentPlan = plans.find((p) => p._id === activePlanId);
    const confirmMsg = `Switch from "${currentPlan?.name || 'current plan'}" to "${targetPlan?.name || 'new plan'}"? Your current subscription will be cancelled and a new one will be created.`;
    if (!window.confirm(confirmMsg)) return;

    setActionLoading(planId);
    try {
      await subscriptionAPI.changePlan(planId);
      toast.success('Plan changed successfully!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to change plan');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-container">
      <div className="page-header" style={{ textAlign: 'center' }}>
        <h1>Choose Your Plan</h1>
        <p>Select the perfect plan for your needs. Upgrade or downgrade anytime.</p>
      </div>

      <div className="grid grid-3 stagger-children" style={{ maxWidth: '1000px', margin: '0 auto' }}>
        {plans.map((plan, i) => (
          <PlanCard
            key={plan._id}
            plan={plan}
            onSubscribe={handleSubscribe}
            onChangePlan={handleChangePlan}
            isSubscribed={activePlanId === plan._id}
            hasActiveSub={!!activePlanId}
            isPopular={i === 1}
            loading={actionLoading === plan._id}
          />
        ))}
      </div>

      {plans.length === 0 && (
        <div className="empty-state">
          <p className="empty-state-text">No plans available</p>
          <p className="empty-state-sub">Check back later for new subscription plans</p>
        </div>
      )}
    </div>
  );
}
