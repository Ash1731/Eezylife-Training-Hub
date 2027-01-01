import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../api.js';
import { initialsOf } from './VideoCard.jsx';
import { Alert, useToast } from './Toast.jsx';
import { IconEye, IconEyeOff, IconX, IconLock } from './Icons.jsx';

export default function ProfileModal({ user, onClose, onProfileUpdated }) {
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState(user?.name || '');
  const [department, setDepartment] = useState('');
  const [saving, setSaving] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = e => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  useEffect(() => {
    api.get('/auth/me')
      .then(({ data }) => {
        setProfile(data);
        setName(data.name || '');
        setDepartment(data.department || '');
      })
      .catch(() => {
        toast?.error('Could not load profile.');
      })
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function saveProfile(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.patch('/auth/me', { name, department });
      setProfile(data);
      const updatedUser = {
        ...user,
        name: data.name,
        department: data.department,
        role: data.role,
        mustChangePassword: data.mustChangePassword,
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      onProfileUpdated?.(updatedUser);
      toast?.success('Profile updated.');
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setPwError('');
    setPwSaving(true);
    try {
      await api.post('/auth/change-password', { newPassword });
      setNewPassword('');
      toast?.success('Password updated successfully.');
    } catch (err) {
      setPwError(err.response?.data?.message || 'Could not update password');
    } finally {
      setPwSaving(false);
    }
  }

  const displayName = profile?.name || user?.name || 'User';
  const displayEmail = profile?.email || user?.email || '—';
  const displayRole = profile?.role || user?.role || 'employee';
  const displayDesignation = profile?.designation || user?.designation || '';

  return createPortal(
    <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div
        className="modal-card modal-structured prof-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        onClick={e => e.stopPropagation()}
      >
        {/* Berry Plum Profile Banner Header */}
        <div className="prof-hero">
          <div className="prof-hero-user">
            <span className="prof-avatar">{initialsOf(displayName)}</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2 id="profile-modal-title">{displayName}</h2>
                <span className="prof-role-pill">{displayRole === 'admin' ? 'Admin' : 'Team Member'}</span>
                {displayDesignation && <span className="prof-desig-pill">{displayDesignation}</span>}
              </div>
              <div className="prof-email">{displayEmail}</div>
            </div>
          </div>
          <button type="button" className="prof-close-btn" onClick={onClose} aria-label="Close profile">
            <IconX size={16} />
          </button>
        </div>

        <div className="modal-body prof-body">
          {loading ? (
            <p className="muted" style={{ padding: '16px 0' }}>Loading account settings…</p>
          ) : (
            <div className="prof-sections">
              {/* Account Overview Strip */}
              <div className="prof-summary-grid">
                <div>
                  <small>Department</small>
                  <strong>{profile?.department || 'General'}</strong>
                </div>
                <div>
                  <small>Designation</small>
                  <strong>{displayDesignation || (displayRole === 'admin' ? 'Administrator' : 'Member')}</strong>
                </div>
                <div>
                  <small>Workspace Role</small>
                  <strong style={{ textTransform: 'capitalize' }}>{displayRole}</strong>
                </div>
              </div>

              {/* Edit Profile Section */}
              <form className="prof-card-box form-grid" onSubmit={saveProfile}>
                <div className="prof-card-head">
                  <h3>Profile Settings</h3>
                  <span className="muted">Update your display name and department</span>
                </div>
                <div className="form-row-2">
                  <div className="field">
                    <label htmlFor="prof-name">Full name</label>
                    <input
                      id="prof-name"
                      required
                      value={name}
                      onChange={e => setName(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="prof-dept">Department</label>
                    <input
                      id="prof-dept"
                      placeholder="e.g. Marketplace, Operations"
                      value={department}
                      onChange={e => setDepartment(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <button type="submit" className="btn btn-brand btn-sm" disabled={saving}>
                    {saving ? 'Saving…' : 'Save Profile Changes'}
                  </button>
                </div>
              </form>

              {/* Password & Security Section */}
              <form className="prof-card-box form-grid" onSubmit={savePassword}>
                <div className="prof-card-head">
                  <h3 style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <IconLock size={14} /> Security &amp; Password
                  </h3>
                  <span className="muted">Applies to both Portal &amp; Amazon Extension login</span>
                </div>
                <div className="field">
                  <label htmlFor="prof-pw">New password (min. 8 characters)</label>
                  <div className="pw-wrap">
                    <input
                      id="prof-pw"
                      type={showPw ? 'text' : 'password'}
                      minLength={8}
                      required
                      placeholder="Enter new password"
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="pw-toggle"
                      onClick={() => setShowPw(s => !s)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                    >
                      {showPw ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                    </button>
                  </div>
                </div>
                {pwError && <Alert type="error" onClose={() => setPwError('')}>{pwError}</Alert>}
                <div>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={pwSaving}>
                    {pwSaving ? 'Updating…' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
