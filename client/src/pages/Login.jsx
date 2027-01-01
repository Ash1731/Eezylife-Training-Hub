import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { clearCache, setCached } from '../api.js';
import { IconEye, IconEyeOff, IconTrendingUp, IconCheckCircle, IconPuzzle, IconPlay } from '../components/Icons.jsx';
import { Alert, useToast } from '../components/Toast.jsx';
import WaveGrid from '../components/WaveGrid.jsx';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  // Wake up cloud backend immediately when login page opens
  useEffect(() => {
    api.get('/health').catch(() => {});
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/login', { email: email.trim(), password });
      clearCache();
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      onLogin?.(data.user);

      // Kick off background dashboard prefetch before route transition completes
      if (data.user.role === 'admin') {
        api.get('/admin/reports/compliance?month=all').then(r => setCached('admin:compliance:all', r.data)).catch(() => {});
        api.get('/admin/employees').then(r => setCached('admin:employees', r.data)).catch(() => {});
        api.get('/admin/trainings').then(r => setCached('admin:trainings', r.data)).catch(() => {});
      } else {
        api.get('/trainings/library').then(r => setCached('emp:library', r.data)).catch(() => {});
        api.get('/trainings/mine').then(r => setCached('emp:mine', r.data)).catch(() => {});
        api.get('/trainings/leaderboard').then(r => setCached('emp:leaderboard', r.data)).catch(() => {});
        api.get('/trainings/account-managers').then(r => setCached('emp:acctData', r.data || { isLive: false, items: [] })).catch(() => {});
      }

      toast?.success(`Welcome back, ${data.user.name}.`);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid email or password';
      setError(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-side">
        <WaveGrid color="rgba(210, 167, 200, 0.78)" spacing={28} amplitude={10} speed={0.0014} dotSize={1.7} />
        <div className="login-side-eyebrow">
          <span className="login-side-bar" />
          <span>Eezylife Systems · Workspace</span>
        </div>

        <div className="login-side-copy">
          <h2>E-Commerce Operations, Audits &amp; Team Growth Hub.</h2>
          <p>
            One unified platform for Amazon.in Seller Intelligence, Blinkit &amp; Social Account Audits,
            Brand Meetings, and monthly team upskilling.
          </p>
        </div>

        <div className="login-showcase">
          <div className="showcase-top">
            <span className="showcase-win-dot" />
            <span className="showcase-win-dot" />
            <span className="showcase-win-dot" />
            <span className="showcase-url">portal.eezylife.in</span>
            <span className="showcase-live-badge">
              <span className="showcase-live-dot" />
              LIVE SYNC
            </span>
          </div>
          <div className="showcase-body">
            <div className="showcase-video">
              <div className="showcase-play">
                <IconTrendingUp size={19} />
              </div>
              <div className="showcase-video-meta">
                <strong>Amazon.in &amp; Quick Commerce Suite</strong>
                <span>Live ASIN Telemetry · Account Audit · Seller Hub</span>
              </div>
              <div className="showcase-progress">
                <div className="showcase-progress-fill" />
              </div>
            </div>
            <div className="showcase-pills">
              <div className="showcase-item">
                <IconPuzzle size={15} />
                <div>
                  <strong>Seller Hub</strong>
                  <span>Extension Auto-Sync</span>
                </div>
              </div>
              <div className="showcase-item">
                <IconCheckCircle size={15} />
                <div>
                  <strong>Account Audit</strong>
                  <span>Amazon · Blinkit · Social</span>
                </div>
              </div>
              <div className="showcase-item">
                <IconPlay size={15} />
                <div>
                  <strong>Growth Hub</strong>
                  <span>Meetings &amp; Trainings</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="login-feature-chips">
          <span>✓ Cloud Auto-Updating Extension</span>
          <span>✓ Brand &amp; Competitor Analytics</span>
          <span>✓ Word &amp; Excel Reports</span>
        </div>
      </div>

      <div className="login-form-wrap">
        <WaveGrid color="rgba(165, 107, 159, 0.35)" spacing={26} amplitude={8} speed={0.0011} dotSize={1.45} />
        <form className="login-card" onSubmit={submit}>
          <div className="login-card-brand">
            <img src="/eezylife-logo.png" alt="Eezylife Systems" className="login-card-logo" />
            <span className="login-card-eyebrow">
              <span className="login-eyebrow-dot" />
              <span>Team Workspace</span>
            </span>
          </div>

          <div className="login-card-divider" />

          <div className="login-card-head">
            <h1>Sign in</h1>
            <p className="subtitle">Enter your registered work credentials to access the portal.</p>
          </div>

          <div className="field">
            <label htmlFor="login-email">Work email</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              placeholder="name@eezylife.in"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <div className="pw-wrap">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyUp={e => setCapsLock(e.getModifierState?.('CapsLock') || false)}
                onBlur={() => setCapsLock(false)}
              />
              <button
                type="button"
                className="pw-toggle"
                onClick={() => setShowPassword(s => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <IconEyeOff size={17} /> : <IconEye size={17} />}
              </button>
            </div>
            {capsLock && (
              <span style={{ color: 'var(--amber)', fontSize: 12, fontWeight: 500 }}>
                Caps Lock is on.
              </span>
            )}
          </div>

          {error && (
            <Alert type="error" onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          <button type="submit" className="btn btn-brand login-submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in to Workspace →'}
          </button>

          <div className="login-card-footer">
            <span>Need help signing in? Contact your administrator.</span>
            <span className="login-brand-foot">Eezylife Systems · Operations &amp; Intelligence Hub</span>
          </div>
        </form>
      </div>
    </div>
  );
}
