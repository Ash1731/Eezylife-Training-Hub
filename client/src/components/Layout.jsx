import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api.js';
import { IconSearch, IconLogout, IconEye, IconEyeOff } from './Icons.jsx';
import { initialsOf } from './VideoCard.jsx';
import { Alert, useToast } from './Toast.jsx';
import ProfileModal from './ProfileModal.jsx';

export default function Layout({
  user,
  onLogout,
  onPasswordChanged,
  search,
  onSearchChange,
  navItems = [],
  activeKey,
  onSelectNav,
  children,
}) {
  const navigate = useNavigate();
  const toast = useToast();
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const todayDay = new Date().getDate();
  const inWindow = todayDay >= 1 && todayDay <= 15;

  function handleLogout() {
    localStorage.clear();
    onLogout?.();
    navigate('/login');
  }

  async function savePassword(e) {
    e.preventDefault();
    setPwError('');
    setPwSaving(true);
    try {
      await api.post('/auth/change-password', { newPassword });
      const updated = { ...user, mustChangePassword: false };
      localStorage.setItem('user', JSON.stringify(updated));
      onPasswordChanged?.(updated);
      setNewPassword('');
    } catch (err) {
      setPwError(err.response?.data?.message || 'Could not update password');
    } finally {
      setPwSaving(false);
    }
  }

  if (user?.mustChangePassword) {
    return (
      <div className="login-form-wrap" style={{ minHeight: '100vh' }}>
        <form className="login-card" onSubmit={savePassword}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <img src="/eezylife-logo.png" alt="Eezylife Systems" style={{ height: 42, width: 'auto', display: 'block' }} />
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
              <IconLogout size={15} />
              Sign out
            </button>
          </div>

          <div>
            <h1>Set a new password</h1>
            <p className="subtitle">
              Hi {user?.name || 'there'}, please replace your temporary password before accessing the Training Hub.
            </p>
          </div>

          <div className="field">
            <label htmlFor="new-pw">New password (min. 8 characters)</label>
            <div className="pw-wrap">
              <input
                id="new-pw"
                type={showNewPassword ? 'text' : 'password'}
                minLength={8}
                required
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Enter a strong password"
              />
              <button
                type="button"
                className="pw-toggle"
                onClick={() => setShowNewPassword(s => !s)}
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                title={showNewPassword ? 'Hide password' : 'Show password'}
              >
                {showNewPassword ? <IconEyeOff size={17} /> : <IconEye size={17} />}
              </button>
            </div>
          </div>

          {pwError && <Alert type="error" onClose={() => setPwError('')}>{pwError}</Alert>}

          <button type="submit" className="btn btn-brand login-submit" disabled={pwSaving}>
            {pwSaving ? 'Saving…' : 'Save password & continue'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <Link to="/dashboard" className="brand" aria-label="Eezylife Training Hub">
            <img src="/eezylife-logo.png" alt="Eezylife Systems" className="brand-logo" />
            <span className="brand-divider" />
            <span className="brand-hub-label">Training Hub</span>
          </Link>
        </div>

        {onSearchChange ? (
          <div className="topbar-search">
            <input
              type="search"
              placeholder="Search trainings, topics, or trainers"
              value={search}
              onChange={e => onSearchChange(e.target.value)}
            />
            <span className="search-icon">
              <IconSearch size={17} />
            </span>
          </div>
        ) : (
          <div style={{ flex: 1 }} />
        )}

        <div className="topbar-right">
          <button
            type="button"
            className={`window-pill ${inWindow ? 'open' : 'notice'}`}
            onClick={() => toast?.info('Reminder: Trainings should be scheduled between the 1st and 15th of every month.', 5500)}
            title="Monthly training schedule reminder"
            style={{ cursor: 'pointer' }}
          >
            <span className="window-dot" />
            {inWindow ? 'Schedule: 1st–15th' : 'Note: 1st–15th schedule'}
          </button>

          <button
            type="button"
            className="user-chip user-chip-btn"
            onClick={() => setProfileOpen(true)}
            title="Open profile"
          >
            <span className="avatar">{initialsOf(user?.name)}</span>
            <div className="user-meta">
              <strong>{user?.name || 'User'}</strong>
              <span>{user?.role || 'employee'}</span>
            </div>
          </button>

          <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout} title="Sign out">
            <IconLogout size={15} />
            Sign out
          </button>
        </div>
      </header>

      <div className="app-shell">
        {navItems.length > 0 && (
          <aside className="sidebar">
            <div className="sidebar-workspace">
              <span className="sidebar-ws-dot" />
              <div className="sidebar-ws-meta">
                <strong>{user?.role === 'admin' ? 'Admin Workspace' : 'Employee Portal'}</strong>
                <span>{user?.name || 'Eezylife Member'}</span>
              </div>
            </div>

            <div className="sidebar-label">Navigation</div>
            <div className="sidebar-nav-list">
              {navItems.map(item => (
                <button
                  key={item.key}
                  type="button"
                  className={`nav-item${activeKey === item.key ? ' active' : ''}`}
                  onClick={() => (onSelectNav ? onSelectNav(item.key) : navigate(item.to || '/dashboard'))}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </aside>
        )}

        <main className="main-content">
          <div className="main-inner">
            {onSearchChange && (
              <div className="topbar-search mobile-search">
                <input
                  type="search"
                  placeholder="Search trainings, topics, or people"
                  value={search}
                  onChange={e => onSearchChange(e.target.value)}
                />
                <span className="search-icon">
                  <IconSearch size={17} />
                </span>
              </div>
            )}
            {navItems.length > 0 && (
              <nav className="mobile-nav" aria-label="Section navigation">
                {navItems.map(item => (
                  <button
                    key={item.key}
                    type="button"
                    className={`chip${activeKey === item.key ? ' active' : ''}`}
                    onClick={() => (onSelectNav ? onSelectNav(item.key) : navigate(item.to || '/dashboard'))}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>
            )}
            {children}
          </div>

          <footer className="app-footer">
            <div className="app-footer-inner">
              <div className="app-footer-left">
                <span className="app-footer-logo-pill">
                  <img src="/eezylife-logo.png" alt="Eezylife Systems" className="footer-logo-sm" />
                </span>
                <span className="app-footer-title">Training Hub</span>
                <span className="app-footer-tagline">We Strive For Your Growth</span>
              </div>

              <div className="app-footer-pill">
                1st–15th Monthly Window · 3-Day Reminders
              </div>

              <div className="app-footer-right">
                <Link to="/dashboard">Dashboard</Link>
                <Link to="/feed">All Videos Feed</Link>
                <span className="app-footer-copy">© {new Date().getFullYear()} Eezylife Systems</span>
              </div>
            </div>
          </footer>
        </main>
      </div>

      {profileOpen && (
        <ProfileModal
          user={user}
          onClose={() => setProfileOpen(false)}
          onProfileUpdated={onPasswordChanged}
        />
      )}
    </>
  );
}
