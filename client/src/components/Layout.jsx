import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { clearCache } from '../api.js';
import { IconSearch, IconLogout, IconEye, IconEyeOff, IconMenu, IconX, IconChevronsLeft, IconChevronsRight } from './Icons.jsx';
import { initialsOf } from './VideoCard.jsx';
import { Alert, useToast } from './Toast.jsx';
import ProfileModal from './ProfileModal.jsx';
import WaveGrid from './WaveGrid.jsx';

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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);

  function toggleSidebar() {
    setSidebarCollapsed(prev => !prev);
  }

  const todayDay = new Date().getDate();
  const inWindow = todayDay >= 1 && todayDay <= 15;
  const activeNavLabel = navItems.find(i => i.key === activeKey)?.label || '';

  function handleLogout() {
    clearCache();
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
        <WaveGrid color="rgba(165, 107, 159, 0.35)" spacing={26} amplitude={8} speed={0.0011} dotSize={1.45} />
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
              Hi {user?.name || 'there'}, please replace your temporary password before accessing the Eezylife Portal.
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
      <div className="global-wave-bg" aria-hidden="true">
        <WaveGrid color="rgba(165, 107, 159, 0.34)" spacing={26} amplitude={8} speed={0.0011} dotSize={1.45} />
      </div>

      <header className="topbar">
        <div className="topbar-left">
          {navItems.length > 0 && (
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
            >
              <IconMenu size={20} />
            </button>
          )}
          <Link to="/dashboard" className="brand" aria-label="Eezylife Systems">
            <img src="/eezylife-logo.png" alt="Eezylife Systems" className="brand-logo" />
            <span className="brand-divider" />
            <span className="brand-hub-pill">
              <span className="topbar-ws-dot" aria-hidden="true" />
              {user?.role === 'admin' ? 'Admin Suite' : 'Employee Portal'}
            </span>
          </Link>
          {activeNavLabel && (
            <span className="topbar-active-section" title={`Current section: ${activeNavLabel}`}>
              <span className="topbar-sep">›</span>
              <span>{activeNavLabel}</span>
            </span>
          )}
        </div>

        {onSearchChange ? (
          <div className="topbar-search">
            <span className="search-icon">
              <IconSearch size={16} />
            </span>
            <input
              type="search"
              placeholder="Search workspace, brands, videos…"
              value={search}
              onChange={e => onSearchChange(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="topbar-search-clear"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
              >
                <IconX size={14} />
              </button>
            )}
          </div>
        ) : (
          <div className="topbar-center-spacer" />
        )}

        <div className="topbar-right">
          {inWindow && (
            <span className="topbar-window-chip" title="Monthly training completion window (1st – 15th)">
              ● Window Open (1–15)
            </span>
          )}

          <button
            type="button"
            className="user-chip user-chip-btn topbar-profile-btn"
            onClick={() => setProfileOpen(true)}
            title="Open profile & settings"
          >
            <span className="topbar-avatar-wrap">
              <span className="avatar">{initialsOf(user?.name)}</span>
              <span className="topbar-online-dot" aria-hidden="true" />
            </span>
            <div className="user-meta">
              <strong>{user?.name || 'User'}</strong>
              <span>{user?.designation || user?.role || 'employee'}</span>
            </div>
            <span className="topbar-caret">▾</span>
          </button>

          <button type="button" className="btn btn-sm topbar-signout-btn" onClick={handleLogout} title="Sign out">
            <IconLogout size={14} />
            <span className="topbar-signout-label">Sign out</span>
          </button>
        </div>
      </header>

      {navItems.length > 0 && drawerOpen && (
        <div
          className="mobile-drawer-backdrop"
          onMouseDown={e => { if (e.target === e.currentTarget) setDrawerOpen(false); }}
        >
          <aside className="mobile-drawer" aria-label="Mobile navigation">
            <div className="mobile-drawer-head">
              <div className="sidebar-workspace" style={{ margin: 0, flex: 1 }}>
                <span className="sidebar-ws-avatar">{initialsOf(user?.name)}</span>
                <div className="sidebar-ws-meta">
                  <strong>{user?.name || 'Eezylife Member'}</strong>
                  <span className="sidebar-ws-role">
                    <span className="sidebar-ws-dot" />
                    {user?.role === 'admin' ? 'Admin Workspace' : 'Employee Portal'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="mobile-drawer-close"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
              >
                <IconX size={18} />
              </button>
            </div>
            <div className="sidebar-label" style={{ padding: '12px 16px 6px' }}>Navigation</div>
            <nav className="mobile-drawer-nav">
              {navItems.map(item => (
                <button
                  key={item.key}
                  type="button"
                  className={`nav-item${activeKey === item.key ? ' active' : ''}`}
                  onClick={() => {
                    setDrawerOpen(false);
                    if (onSelectNav) onSelectNav(item.key);
                    else navigate(item.to || '/dashboard');
                  }}
                >
                  <span className="nav-icon-wrap">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
            <div className="sidebar-bottom" style={{ padding: 14 }}>
              <button
                type="button"
                className="btn btn-sm"
                style={{ width: '100%', justifyContent: 'center', background: 'rgba(255,255,255,0.08)', color: '#fff', borderColor: 'rgba(255,255,255,0.16)' }}
                onClick={() => { setDrawerOpen(false); handleLogout(); }}
              >
                <IconLogout size={15} />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="app-shell">
        {navItems.length > 0 && (
          <aside className={`sidebar${sidebarCollapsed ? ' is-collapsed' : ''}`} aria-label="Primary navigation">
            <div className="sidebar-top-row">
              <div
                className="sidebar-workspace"
                onClick={() => sidebarCollapsed && toggleSidebar()}
                style={sidebarCollapsed ? { cursor: 'pointer' } : undefined}
              >
                <span className="sidebar-ws-avatar">{initialsOf(user?.name)}</span>
                {!sidebarCollapsed && (
                  <div className="sidebar-ws-meta">
                    <strong>{user?.name || 'Eezylife Member'}</strong>
                    <span className="sidebar-ws-role">
                      <span className="sidebar-ws-dot" />
                      {user?.role === 'admin' ? 'Admin Workspace' : 'Employee Portal'}
                    </span>
                  </div>
                )}
              </div>
              <button
                type="button"
                className="sidebar-collapse-btn"
                onClick={toggleSidebar}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
              >
                {sidebarCollapsed ? <IconChevronsRight size={15} /> : <IconChevronsLeft size={15} />}
              </button>
            </div>

            {!sidebarCollapsed && <div className="sidebar-label">Navigation</div>}
            <nav className="sidebar-nav-list">
              {navItems.map(item => (
                <button
                  key={item.key}
                  type="button"
                  data-tip={item.label}
                  aria-label={item.label}
                  className={`nav-item${activeKey === item.key ? ' active' : ''}`}
                  onClick={() => (onSelectNav ? onSelectNav(item.key) : navigate(item.to || '/dashboard'))}
                >
                  <span className="nav-icon-wrap">{item.icon}</span>
                  <span className="nav-item-label">{item.label}</span>
                </button>
              ))}
            </nav>

            <div className="sidebar-status-foot" data-tip="Live Workspace Sync Active">
              <span className="sidebar-foot-dot" aria-hidden="true" />
              {!sidebarCollapsed && (
                <span className="sidebar-foot-text">
                  <strong>Eezylife Hub</strong>
                  <small>Real-Time Sync</small>
                </span>
              )}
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
            {children}
          </div>
        </main>
      </div>

      <footer className="app-footer-full">
        <div className="aff-inner">
          <div className="aff-brand-col">
            <div className="aff-brand-row">
              <span className="aff-logo-badge">
                <img src="/eezylife-logo.png" alt="Eezylife Systems" className="aff-logo" />
              </span>
              <div>
                <strong>Eezylife Systems</strong>
                <span>We Strive For Your Growth</span>
              </div>
            </div>
            <p className="aff-desc">
              Unified operations portal for Amazon.in Seller Intelligence, Quick Commerce &amp; Social Audits, Brand Meetings, and monthly team trainings.
            </p>
          </div>

          <div className="aff-col">
            <div className="aff-col-title">Workspace Navigation</div>
            <nav className="aff-links" aria-label="Footer links">
              <Link to="/dashboard">Dashboard</Link>
              <Link to="/feed">All Videos Feed</Link>
              <button type="button" onClick={() => setProfileOpen(true)}>Profile &amp; Settings</button>
              <button
                type="button"
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  document.querySelector('.main-content')?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Back to Top ↑
              </button>
              <button type="button" className="aff-signout" onClick={handleLogout}>Sign out</button>
            </nav>
          </div>

          <div className="aff-status-card">
            <div className="aff-status-row">
              <span className={`aff-dot${inWindow ? '' : ' is-notice'}`} aria-hidden="true" />
              <strong>{user?.role === 'admin' ? 'Admin Operations Suite' : 'Employee Growth Portal'}</strong>
            </div>
            <p className="aff-status-sub">
              Signed in as <strong>{user?.name || 'Team Member'}</strong>
              {user?.designation ? ` (${user.designation})` : ''}.{' '}
              {inWindow
                ? 'Monthly training window (1st–15th) is currently open.'
                : 'Monthly trainings run on the 1st–15th schedule.'}
            </p>
          </div>
        </div>

        <div className="aff-bottom">
          <span>© {new Date().getFullYear()} Eezylife Systems · All rights reserved</span>
          <span className="aff-bottom-pill">E-Commerce · Quick Commerce · Team Intelligence</span>
        </div>
      </footer>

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
