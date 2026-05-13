import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HiOutlineMenuAlt3, HiX } from 'react-icons/hi';
import { MdDashboard, MdExplore, MdAdminPanelSettings, MdLogout } from 'react-icons/md';
import { useState } from 'react';
import './Navbar.css';

export default function Navbar() {
  const { user, isAdmin, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMenuOpen(false);
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="navbar-logo">◈</span>
          <span className="navbar-title">SubManager</span>
        </Link>

        <button className="navbar-toggle" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <HiX size={24} /> : <HiOutlineMenuAlt3 size={24} />}
        </button>

        <div className={`navbar-menu ${menuOpen ? 'open' : ''}`}>
          <div className="navbar-links">
            <Link to="/plans" className="navbar-link" onClick={() => setMenuOpen(false)}>
              <MdExplore /> Plans
            </Link>
            {isAuthenticated && !isAdmin && (
              <Link to="/dashboard" className="navbar-link" onClick={() => setMenuOpen(false)}>
                <MdDashboard /> Dashboard
              </Link>
            )}
            {isAdmin && (
              <>
                <Link to="/admin" className="navbar-link" onClick={() => setMenuOpen(false)}>
                  <MdAdminPanelSettings /> Dashboard
                </Link>
                <Link to="/admin/plans" className="navbar-link" onClick={() => setMenuOpen(false)}>
                  <MdExplore /> Manage Plans
                </Link>
              </>
            )}
          </div>

          <div className="navbar-actions">
            {isAuthenticated ? (
              <>
                <span className="navbar-user">
                  <span className="navbar-user-avatar">{user?.name?.[0]?.toUpperCase()}</span>
                  <span className="navbar-user-name">{user?.name}</span>
                  {isAdmin && <span className="badge badge-active" style={{ marginLeft: '0.5rem' }}>Admin</span>}
                </span>
                <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
                  <MdLogout /> Logout
                </button>
              </>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm" onClick={() => setMenuOpen(false)}>
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
