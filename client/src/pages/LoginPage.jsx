import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { MdEmail, MdLock, MdPerson, MdArrowForward } from 'react-icons/md';
import './LoginPage.css';

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isRegister) {
        await register(form.name, form.email, form.password);
        toast.success('Account created! Please login.');
        setIsRegister(false);
        setForm({ ...form, name: '' });
      } else {
        const user = await login(form.email, form.password);
        toast.success(`Welcome back, ${user.name}!`);
        if (user.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/dashboard');
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-bg-gradient"></div>
      <div className="login-card card animate-fadeIn">
        <div className="login-header">
          <span className="login-logo">◈</span>
          <h1 className="login-title">{isRegister ? 'Create Account' : 'Welcome Back'}</h1>
          <p className="login-subtitle">
            {isRegister ? 'Start managing your subscriptions today' : 'Sign in to your account'}
          </p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {isRegister && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <div className="login-input-wrapper">
                <MdPerson className="login-input-icon" />
                <input
                  type="text"
                  name="name"
                  className="form-input login-input"
                  placeholder="John Doe"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div className="login-input-wrapper">
              <MdEmail className="login-input-icon" />
              <input
                type="email"
                name="email"
                className="form-input login-input"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="login-input-wrapper">
              <MdLock className="login-input-icon" />
              <input
                type="password"
                name="password"
                className="form-input login-input"
                placeholder="••••••••"
                value={form.password}
                onChange={handleChange}
                required
                minLength={6}
              />
            </div>
          </div>

          <button className="btn btn-primary btn-lg login-submit" type="submit" disabled={loading}>
            {loading ? 'Please wait...' : (isRegister ? 'Sign Up' : 'Sign In')}
            {!loading && <MdArrowForward />}
          </button>
        </form>

        <div className="login-footer">
          <p>
            {isRegister ? 'Already have an account?' : "Don't have an account?"}
            <button className="login-switch" onClick={() => setIsRegister(!isRegister)}>
              {isRegister ? 'Sign In' : 'Sign Up'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
