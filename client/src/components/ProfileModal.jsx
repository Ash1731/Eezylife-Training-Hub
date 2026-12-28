import { useEffect, useState } from 'react';
import api from '../api.js';
import { initialsOf } from './VideoCard.jsx';
import { Alert, useToast } from './Toast.jsx';
import { IconEye, IconEyeOff, IconX } from './Icons.jsx';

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
      toast?.success('Password changed successfully.');
    } catch (err) {
      setPwError(err.response?.data?.message || 'Could not update password');
    } finally {
      setPwSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div
        className="modal-card modal-structured profile-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <span className="avatar" style={{ width: 42, height: 42, fontSize: 14, background: 'var(--brand)' }}>
              {initialsOf(profile?.name || user?.name)}
            </span>
            <div style={{ minWidth: 0 }}>
              <h2 id="profile-modal-title" style={{ fontSize: 17, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {profile?.name || user?.name}
              </h2>
              <div className="page-subtitle" style={{ marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {profile?.email || '—'} ·{' '}
                <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                  {profile?.role || user?.role}
                </span>
              </div>
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close profile">
            <IconX size={16} />
          </button>
        </div>

        <div className="modal-body">
          {loading ? (
            <p className="page-subtitle" style={{ padding: '16px 0' }}>Loading profile…</p>
          ) : (
            <div style={{ display: 'grid', gap: 20 }}>
              {profile?.role === 'employee' && (profile.assignedTopic || profile.trainingDate) && (
                <div className="profile-info-box">
                  <div>
                    <span className="creds-label">Assigned Topic</span>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{profile.assignedTopic || '—'}</div>
                  </div>
                  <div>
                    <span className="creds-label">Training Date</span>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                      {profile.trainingDate ? new Date(profile.trainingDate).toLocaleDateString() : '—'}
                    </div>
                  </div>
                </div>
              )}

              <form className="form-grid" onSubmit={saveProfile}>
                <h3 style={{ fontSize: 13.5, color: 'var(--navy)' }}>Profile details</h3>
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
                      placeholder="e.g. Sales, Operations"
                      value={department}
                      onChange={e => setDepartment(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <button type="submit" className="btn btn-brand btn-sm" disabled={saving}>
                    {saving ? 'Saving…' : 'Save profile'}
                  </button>
                </div>
              </form>

              {(profile?.role === 'admin' || user?.role === 'admin') && (
                <form className="form-grid" onSubmit={savePassword} style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
                  <h3 style={{ fontSize: 13.5, color: 'var(--navy)' }}>Change password</h3>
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
                      {pwSaving ? 'Updating…' : 'Update password'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>

        <div className="modal-foot confirm-actions">
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
