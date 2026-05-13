import { useState, useEffect, useCallback } from 'react';
import { planAPI } from '../services/api';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import { MdAdd, MdEdit, MdDelete, MdToggleOn, MdToggleOff } from 'react-icons/md';
import toast from 'react-hot-toast';

const emptyForm = { name: '', description: '', price: '', durationDays: '', features: '' };

export default function PlanManagement() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchPlans = useCallback(async () => {
    try {
      const res = await planAPI.getAllPlans();
      setPlans(res.data);
    } catch {
      toast.error('Failed to load plans');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPlans(); }, [fetchPlans]);

  const openCreate = () => {
    setEditingPlan(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (plan) => {
    setEditingPlan(plan);
    setForm({
      name: plan.name,
      description: plan.description,
      price: plan.price.toString(),
      durationDays: plan.durationDays.toString(),
      features: plan.features?.join(', ') || '',
    });
    setModalOpen(true);
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        name: form.name,
        description: form.description,
        price: parseFloat(form.price),
        durationDays: parseInt(form.durationDays),
        features: form.features.split(',').map((f) => f.trim()).filter(Boolean),
      };

      if (editingPlan) {
        await planAPI.updatePlan(editingPlan._id, data);
        toast.success('Plan updated');
      } else {
        await planAPI.createPlan(data);
        toast.success('Plan created');
      }
      setModalOpen(false);
      fetchPlans();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to save plan');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (plan) => {
    try {
      await planAPI.updatePlan(plan._id, { isActive: !plan.isActive });
      toast.success(`Plan ${plan.isActive ? 'deactivated' : 'activated'}`);
      fetchPlans();
    } catch {
      toast.error('Failed to update plan');
    }
  };

  const handleDelete = async (plan) => {
    if (!window.confirm(`Deactivate "${plan.name}"? This will hide it from users.`)) return;
    try {
      await planAPI.deletePlan(plan._id);
      toast.success('Plan deactivated');
      fetchPlans();
    } catch {
      toast.error('Failed to deactivate plan');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
        <div>
          <h1>Plan Management</h1>
          <p>Create, edit, and manage subscription plans</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <MdAdd /> New Plan
        </button>
      </div>

      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Price</th>
              <th>Duration</th>
              <th>Features</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {plans.map((plan) => (
              <tr key={plan._id}>
                <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{plan.name}</td>
                <td>${plan.price}</td>
                <td>{plan.durationDays} days</td>
                <td>{plan.features?.length || 0} features</td>
                <td>
                  <span className={`badge ${plan.isActive ? 'badge-active' : 'badge-expired'}`}>
                    {plan.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => openEdit(plan)} title="Edit">
                      <MdEdit />
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => handleToggle(plan)} title={plan.isActive ? 'Deactivate' : 'Activate'}>
                      {plan.isActive ? <MdToggleOn color="var(--success)" size={18} /> : <MdToggleOff size={18} />}
                    </button>
                    {plan.isActive && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(plan)} title="Deactivate">
                        <MdDelete />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {plans.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 'var(--space-2xl)', color: 'var(--text-muted)' }}>No plans yet. Create your first plan!</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingPlan ? 'Edit Plan' : 'Create Plan'}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
          <div className="form-group">
            <label className="form-label">Plan Name</label>
            <input className="form-input" name="name" value={form.name} onChange={handleChange} placeholder="e.g. Professional" required />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-input form-textarea" name="description" value={form.description} onChange={handleChange} placeholder="Describe what this plan includes..." required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
            <div className="form-group">
              <label className="form-label">Price ($)</label>
              <input className="form-input" name="price" type="number" step="0.01" min="0" value={form.price} onChange={handleChange} placeholder="29.99" required />
            </div>
            <div className="form-group">
              <label className="form-label">Duration (days)</label>
              <input className="form-input" name="durationDays" type="number" min="1" value={form.durationDays} onChange={handleChange} placeholder="30" required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Features (comma-separated)</label>
            <input className="form-input" name="features" value={form.features} onChange={handleChange} placeholder="Feature 1, Feature 2, Feature 3" />
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-md)', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : (editingPlan ? 'Update Plan' : 'Create Plan')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
