import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api.js';
import Layout from '../components/Layout.jsx';
import Countdown from '../components/Countdown.jsx';
import { Alert, useToast } from '../components/Toast.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import MonthPicker from '../components/MonthPicker.jsx';
import AuditLogs from './AuditLogs.jsx';
import {
  IconCheckSquare,
  IconUsers,
  IconVideo,
  IconUpload,
  IconMail,
  IconPlay,
  IconTrash,
  IconActivity,
  IconEye,
  IconEyeOff,
  IconEdit,
  IconGlobe,
  IconX,
  IconSearch,
} from '../components/Icons.jsx';

const emptyQ = { question: '', options: '', answerIndex: 0 };

function currentMonthValue() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function defaultWindowDatetime() {
  const d = new Date();
  if (d.getDate() > 15) d.setMonth(d.getMonth() + 1, 5);
  d.setHours(10, 0, 0, 0);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function extractYtPreview(url = '') {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([a-zA-Z0-9_-]{6,20})/);
  return m ? `https://img.youtube.com/vi/${m[1]}/hqdefault.jpg` : '';
}

function isWithinMonthlyWindow(dateStr) {
  if (!dateStr) return true;
  const day = new Date(dateStr).getDate();
  return day >= 1 && day <= 15;
}

export default function AdminPanel({ user, onLogout, onPasswordChanged }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [section, setSection] = useState('compliance');
  const [month, setMonth] = useState('all');
  const [search, setSearch] = useState('');
  const [compStatusFilter, setCompStatusFilter] = useState('all');
  const [empSearch, setEmpSearch] = useState('');
  const [empRoleFilter, setEmpRoleFilter] = useState('all');
  const [empStatusFilter, setEmpStatusFilter] = useState('all');

  const [compliance, setCompliance] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [trainings, setTrainings] = useState([]);
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [createdCreds, setCreatedCreds] = useState(null);
  const [revealedPw, setRevealedPw] = useState({});
  const [editingEmp, setEditingEmp] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editingTr, setEditingTr] = useState(null);
  const [editTrSaving, setEditTrSaving] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [empForm, setEmpForm] = useState({
    name: '',
    email: '',
    department: '',
    assignedTopic: '',
    trainingDate: '',
  });

  const [trForm, setTrForm] = useState({
    title: '',
    topic: '',
    description: '',
    points: 10,
    passMark: 70,
    embedUrl: '',
    scheduledAt: defaultWindowDatetime(),
    thumbnailData: '',
  });
  const [questions, setQuestions] = useState([]);

  function handleThumbFile(file, onLoaded) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast?.error('Please upload a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast?.error('Thumbnail image must be smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onLoaded(String(reader.result || ''));
    reader.readAsDataURL(file);
  }

  async function loadAll(targetMonth = month) {
    const [compRes, empRes, trRes] = await Promise.all([
      api.get(`/admin/reports/compliance?month=${targetMonth}`),
      api.get('/admin/employees'),
      api.get('/admin/trainings'),
    ]);
    setCompliance(compRes.data);
    setEmployees(empRes.data);
    setTrainings(trRes.data);
  }

  useEffect(() => {
    loadAll(month);
  }, [month]);

  useEffect(() => {
    const onKey = e => {
      if (e.key !== 'Escape') return;
      if (editingEmp && !editSaving) setEditingEmp(null);
      if (editingTr && !editTrSaving) setEditingTr(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editingEmp, editSaving, editingTr, editTrSaving]);

  const navItems = [
    { key: 'compliance', label: 'Compliance & Status', icon: <IconCheckSquare /> },
    { key: 'employees', label: 'Employees', icon: <IconUsers /> },
    { key: 'library', label: 'Video Library', icon: <IconVideo /> },
    { key: 'feed', label: 'All Videos Feed', icon: <IconGlobe /> },
    { key: 'create', label: 'Add Training', icon: <IconUpload /> },
    { key: 'audit', label: 'Audit Logs', icon: <IconActivity /> },
  ];

  const stats = useMemo(() => {
    const completed = compliance.filter(r => r.status === 'completed').length;
    const pending = compliance.filter(r => r.status === 'pending').length;
    const missed = compliance.filter(r => r.status === 'missed').length;
    const total = compliance.length;
    const pct = total ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, missed, pct };
  }, [compliance]);

  const filteredCompliance = useMemo(() => {
    const q = search.trim().toLowerCase();
    return compliance.filter(r => {
      if (compStatusFilter !== 'all' && r.status !== compStatusFilter) return false;
      if (!q) return true;
      return (
        r.user?.name?.toLowerCase().includes(q) ||
        r.user?.email?.toLowerCase().includes(q) ||
        r.training?.title?.toLowerCase().includes(q) ||
        r.training?.topic?.toLowerCase().includes(q)
      );
    });
  }, [compliance, search, compStatusFilter]);

  const filteredTrainings = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return trainings;
    return trainings.filter(t =>
      t.title?.toLowerCase().includes(q) ||
      t.topic?.toLowerCase().includes(q) ||
      t.createdBy?.name?.toLowerCase().includes(q)
    );
  }, [trainings, search]);

  const filteredEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    return employees.filter(e => {
      if (empRoleFilter !== 'all' && e.role !== empRoleFilter) return false;
      if (empStatusFilter === 'active' && !e.active) return false;
      if (empStatusFilter === 'inactive' && e.active) return false;
      if (!q) return true;
      return (
        e.name?.toLowerCase().includes(q) ||
        e.email?.toLowerCase().includes(q) ||
        e.department?.toLowerCase().includes(q) ||
        e.assignedTopic?.toLowerCase().includes(q) ||
        e.role?.toLowerCase().includes(q)
      );
    });
  }, [employees, empSearch, empRoleFilter, empStatusFilter]);

  async function addEmployee(e) {
    e.preventDefault();
    setNotice({ type: '', text: '' });
    try {
      const payload = {
        ...empForm,
        trainingDate: empForm.trainingDate ? new Date(empForm.trainingDate).toISOString() : undefined,
      };
      const { data } = await api.post('/admin/employees', payload);
      setCreatedCreds({
        name: data.name || empForm.name,
        email: data.email,
        tempPassword: data.tempPassword,
        emailSent: !!data.emailSent,
        warning: data.warning || '',
      });
      if (data.warning) {
        setNotice({ type: 'warning', text: data.warning });
        toast?.warning('Employee created, but email failed.');
      } else {
        setNotice({ type: 'success', text: `Employee registered (${data.email}). Login details emailed.` });
        toast?.success(`Employee registered (${data.email}).`);
      }
      if (data.windowWarning) toast?.warning(data.windowWarning, 6000);
      setEmpForm({ name: '', email: '', department: '', assignedTopic: '', trainingDate: '' });
      await loadAll();
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not register employee';
      setNotice({ type: 'error', text: msg });
      toast?.error(msg);
    }
  }

  function resetEmployeePassword(emp) {
    setConfirmState({
      title: `Reset password for ${emp.name}?`,
      message: `A new temporary password will be generated immediately and emailed to ${emp.email}. Their old password will stop working.`,
      confirmLabel: 'Reset & email password',
      danger: false,
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          const { data } = await api.post(`/admin/employees/${emp._id}/reset-password`);
          setCreatedCreds({
            name: emp.name,
            email: data.email,
            tempPassword: data.tempPassword,
            emailSent: !!data.emailSent,
            warning: data.warning || '',
          });
          setRevealedPw(prev => ({ ...prev, [emp._id]: true }));
          if (data.queued) {
            toast?.success(`Password reset! Email sending to ${data.email}.`);
          } else if (data.emailSent) {
            toast?.success(`New temporary password emailed to ${data.email}.`);
          } else {
            toast?.warning('New temp password created, but email failed.');
          }
          setConfirmState(null);
          await loadAll();
        } catch (err) {
          toast?.error(err.response?.data?.message || 'Could not reset password');
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  }

  function copyText(value, label) {
    navigator.clipboard?.writeText(value).then(
      () => toast?.info(`${label} copied.`),
      () => toast?.error('Copy failed.')
    );
  }

  function toggleRole(emp) {
    const nextRole = emp.role === 'admin' ? 'employee' : 'admin';
    setConfirmState({
      title: nextRole === 'admin' ? `Promote ${emp.name} to Admin?` : `Remove Admin access for ${emp.name}?`,
      message: nextRole === 'admin'
        ? `${emp.email} will gain full access to manage employees, trainings, compliance, and audit logs.`
        : `${emp.email} will return to a standard employee account.`,
      confirmLabel: nextRole === 'admin' ? 'Make Admin' : 'Make Employee',
      danger: nextRole !== 'admin',
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          await api.patch(`/admin/employees/${emp._id}/role`, { role: nextRole });
          toast?.success(`${emp.name} is now ${nextRole === 'admin' ? 'an Admin' : 'an Employee'}.`);
          setConfirmState(null);
          await loadAll();
        } catch (err) {
          toast?.error(err.response?.data?.message || 'Could not update role');
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  }

  function toggleActive(emp) {
    const deactivating = emp.active;
    setConfirmState({
      title: deactivating ? `Deactivate ${emp.name}?` : `Activate ${emp.name}?`,
      message: deactivating
        ? `${emp.email} will be blocked from signing in until you reactivate their account.`
        : `${emp.email} will regain access to sign in to the Training Hub.`,
      confirmLabel: deactivating ? 'Deactivate account' : 'Activate account',
      danger: deactivating,
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          await api.patch(`/admin/employees/${emp._id}/active`, { active: !emp.active });
          toast?.info(`${emp.name} ${deactivating ? 'deactivated' : 'activated'}.`);
          setConfirmState(null);
          await loadAll();
        } catch (err) {
          toast?.error(err.response?.data?.message || 'Could not update account status');
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  }

  function openEditEmployee(emp) {
    let formattedDate = '';
    if (emp.trainingDate) {
      const d = new Date(emp.trainingDate);
      if (!Number.isNaN(d.getTime())) {
        const pad = n => String(n).padStart(2, '0');
        formattedDate = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      }
    }
    setEditingEmp({
      _id: emp._id,
      email: emp.email,
      name: emp.name || '',
      department: emp.department || '',
      assignedTopic: emp.assignedTopic || '',
      trainingDate: formattedDate,
    });
  }

  async function saveEditEmployee(e) {
    e.preventDefault();
    if (!editingEmp) return;
    setEditSaving(true);
    try {
      await api.patch(`/admin/employees/${editingEmp._id}`, {
        name: editingEmp.name,
        department: editingEmp.department,
        assignedTopic: editingEmp.assignedTopic,
        trainingDate: editingEmp.trainingDate ? new Date(editingEmp.trainingDate).toISOString() : '',
      });
      toast?.success(`Updated ${editingEmp.name}.`);
      setEditingEmp(null);
      await loadAll();
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not update employee');
    } finally {
      setEditSaving(false);
    }
  }

  function deleteEmployee(emp) {
    setConfirmState({
      title: `Delete ${emp.name}?`,
      message: `This permanently removes ${emp.email} and all their assignments, freeing up the email address for re-registration.`,
      confirmLabel: 'Delete employee',
      danger: true,
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          await api.delete(`/admin/employees/${emp._id}`);
          if (createdCreds?.email === emp.email) setCreatedCreds(null);
          toast?.success(`Deleted ${emp.name} (${emp.email}). Email is now free to reuse.`);
          setConfirmState(null);
          await loadAll();
        } catch (err) {
          toast?.error(err.response?.data?.message || 'Could not delete employee');
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  }

  async function updateStatus(assignmentId, status) {
    try {
      await api.patch(`/admin/assignments/${assignmentId}/status`, { status });
      toast?.success(`Status updated to ${status}.`);
      await loadAll();
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not update status');
    }
  }

  async function sendReminder(assignmentId) {
    try {
      const { data } = await api.post(`/admin/assignments/${assignmentId}/remind`);
      toast?.success(`Reminder email sent to ${data.sentTo}.`);
      await loadAll();
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Reminder email failed');
    }
  }

  function updateQ(i, field, value) {
    setQuestions(qs => qs.map((q, idx) => (idx === i ? { ...q, [field]: value } : q)));
  }

  async function addTraining(e) {
    e.preventDefault();
    setNotice({ type: '', text: '' });
    const quiz = questions
      .filter(q => q.question.trim())
      .map(q => ({
        question: q.question.trim(),
        options: q.options.split(',').map(o => o.trim()).filter(Boolean),
        answerIndex: Number(q.answerIndex) || 0,
      }));
    try {
      const { data } = await api.post('/admin/trainings', {
        ...trForm,
        points: Number(trForm.points) || 10,
        passMark: Number(trForm.passMark) || 70,
        scheduledAt: new Date(trForm.scheduledAt).toISOString(),
        quiz,
      });
      setNotice({
        type: 'success',
        text: `Training published (${data.provider}) and assigned to ${data.assigned} active employees.`,
      });
      toast?.success(`Training published (${data.assigned} assigned).`);
      if (data.windowWarning) toast?.warning(data.windowWarning, 6000);
      setTrForm({
        title: '',
        topic: '',
        description: '',
        points: 10,
        passMark: 70,
        embedUrl: '',
        scheduledAt: defaultWindowDatetime(),
        thumbnailData: '',
      });
      setQuestions([]);
      await loadAll();
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not publish training';
      setNotice({ type: 'error', text: msg });
      toast?.error(msg);
    }
  }

  function openEditTraining(t) {
    let formattedDate = '';
    if (t.scheduledAt) {
      const d = new Date(t.scheduledAt);
      if (!Number.isNaN(d.getTime())) {
        const pad = n => String(n).padStart(2, '0');
        formattedDate = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      }
    }
    setEditingTr({
      _id: t._id,
      title: t.title || '',
      topic: t.topic || '',
      description: t.description || '',
      embedUrl: t.originalUrl || t.embedUrl || '',
      points: t.points ?? 10,
      passMark: t.passMark ?? 70,
      scheduledAt: formattedDate,
      thumbnailData: '',
      currentThumbnail: t.thumbnailUrl || '',
      submittedByRole: t.submittedByRole || 'admin',
      authorName: t.createdBy?.name || 'Admin',
    });
  }

  async function saveEditTraining(e) {
    e.preventDefault();
    if (!editingTr) return;
    setEditTrSaving(true);
    try {
      const { data } = await api.patch(`/admin/trainings/${editingTr._id}`, {
        title: editingTr.title,
        topic: editingTr.topic,
        description: editingTr.description,
        embedUrl: editingTr.embedUrl,
        points: Number(editingTr.points) || 0,
        passMark: Number(editingTr.passMark) || 70,
        scheduledAt: editingTr.scheduledAt ? new Date(editingTr.scheduledAt).toISOString() : undefined,
        thumbnailData: editingTr.thumbnailData || undefined,
      });
      toast?.success(`Updated "${editingTr.title}".`);
      if (data.windowWarning) toast?.warning(data.windowWarning, 6000);
      setEditingTr(null);
      await loadAll();
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not update training');
    } finally {
      setEditTrSaving(false);
    }
  }

  function deleteTraining(id, title) {
    setConfirmState({
      title: 'Delete training?',
      message: `This will permanently delete "${title}" and all employee assignments for it.`,
      confirmLabel: 'Delete training',
      danger: true,
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          await api.delete(`/admin/trainings/${id}`);
          toast?.success(`Deleted "${title}".`);
          setConfirmState(null);
          await loadAll();
        } catch (err) {
          toast?.error(err.response?.data?.message || 'Could not delete training');
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  }

  const trDateInvalid = trForm.scheduledAt && !isWithinMonthlyWindow(trForm.scheduledAt);
  const ytPreview = extractYtPreview(trForm.embedUrl);

  return (
    <Layout
      user={user}
      onLogout={onLogout}
      onPasswordChanged={onPasswordChanged}
      search={search}
      onSearchChange={section === 'compliance' || section === 'library' || section === 'audit' ? setSearch : undefined}
      navItems={navItems}
      activeKey={section}
      onSelectNav={key => {
        if (key === 'feed') { navigate('/feed'); return; }
        setNotice({ type: '', text: '' });
        setSection(key);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
    >
      {notice.text && (
        <Alert type={notice.type} onClose={() => setNotice({ type: '', text: '' })} style={{ marginBottom: 16 }}>
          {notice.text}
        </Alert>
      )}

      {section === 'compliance' && (
        <>
          <div className="page-header">
            <div>
              <h1>Monthly Compliance</h1>
              <p className="page-subtitle">Track completed vs pending trainings, live countdowns, and send email reminders.</p>
            </div>
            <MonthPicker value={month} onChange={setMonth} />
          </div>

          <div className="panel" style={{ marginBottom: 16 }}>
            <div className="emp-progress-labels" style={{ marginBottom: 6 }}>
              <span>Completion rate ({month === 'all' ? 'All months' : month})</span>
              <strong>{stats.completed}/{stats.total} completed ({stats.pct}%)</strong>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${stats.pct}%` }} />
            </div>
          </div>

          <div className="stat-grid">
            <button type="button" className="stat-card stat-card-btn" onClick={() => setCompStatusFilter('all')}>
              <div className="stat-label">Total Assignments</div>
              <div className="stat-value">{stats.total}</div>
            </button>
            <button type="button" className="stat-card stat-card-btn" onClick={() => setCompStatusFilter('completed')}>
              <div className="stat-label">Completed</div>
              <div className="stat-value" style={{ color: 'var(--green)' }}>{stats.completed}</div>
            </button>
            <button type="button" className="stat-card stat-card-btn" onClick={() => setCompStatusFilter('pending')}>
              <div className="stat-label">Pending</div>
              <div className="stat-value" style={{ color: 'var(--amber)' }}>{stats.pending}</div>
            </button>
            <button type="button" className="stat-card stat-card-btn" onClick={() => setCompStatusFilter('missed')}>
              <div className="stat-label">Missed</div>
              <div className="stat-value" style={{ color: 'var(--red)' }}>{stats.missed}</div>
            </button>
          </div>

          <div className="chip-row" style={{ marginBottom: 12 }}>
            {[
              { key: 'all', label: 'All', count: stats.total },
              { key: 'pending', label: 'Pending', count: stats.pending },
              { key: 'completed', label: 'Completed', count: stats.completed },
              { key: 'missed', label: 'Missed', count: stats.missed },
            ].map(f => (
              <button
                key={f.key}
                type="button"
                className={`chip${compStatusFilter === f.key ? ' active' : ''}`}
                onClick={() => setCompStatusFilter(f.key)}
              >
                {f.label}
                <span className="chip-count">{f.count}</span>
              </button>
            ))}
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Training / Topic</th>
                  <th>Source</th>
                  <th>Date</th>
                  <th>Countdown</th>
                  <th>Reminder</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCompliance.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
                      No training assignments found{month === 'all' ? '.' : ` for ${month}.`}
                    </td>
                  </tr>
                ) : (
                  filteredCompliance.map(r => (
                    <tr key={r._id}>
                      <td>
                        <strong>{r.user.name}</strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.user.email}</div>
                      </td>
                      <td>
                        <strong>{r.training.title}</strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.training.topic} · {r.training.points} pts</div>
                      </td>
                      <td>
                        <span className={`badge ${r.training.provider}`}>
                          {r.training.provider === 'youtube' ? 'YouTube' : 'OneDrive'}
                        </span>
                      </td>
                      <td>
                        <div className="table-date">
                          <strong>
                            {new Date(r.training.scheduledAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </strong>
                          <span>
                            {new Date(r.training.scheduledAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </td>
                      <td><Countdown date={r.training.scheduledAt} status={r.status} /></td>
                      <td>
                        {r.reminderSentAt ? (
                          <span className="table-date">
                            <strong>{new Date(r.reminderSentAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</strong>
                            <span>Sent</span>
                          </span>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Not sent</span>
                        )}
                      </td>
                      <td>
                        <select
                          className={`status-select ${r.status}`}
                          value={r.status}
                          onChange={e => updateStatus(r._id, e.target.value)}
                          aria-label={`Status for ${r.user.name}`}
                        >
                          <option value="pending">Pending</option>
                          <option value="completed">Completed</option>
                          <option value="missed">Missed</option>
                        </select>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <Link to={`/train/${r._id}`} className="btn btn-sm">Watch</Link>
                          {r.status !== 'completed' && (
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => sendReminder(r._id)}
                              title="Send reminder email now"
                            >
                              <IconMail size={13} />
                              Remind
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {section === 'employees' && (
        <div style={{ display: 'grid', gap: 22 }}>
          <div className="page-header" style={{ marginBottom: 0 }}>
            <div>
              <h1>Employees</h1>
              <p className="page-subtitle">Register employees with their assigned training topic and monthly date (1st–15th).</p>
            </div>
          </div>

          <form className="panel form-grid" onSubmit={addEmployee}>
            <h3>Register new employee</h3>
            <div className="form-row-2">
              <div className="field">
                <label htmlFor="emp-name">Full name</label>
                <input
                  id="emp-name"
                  required
                  placeholder="e.g. Rahul Verma"
                  value={empForm.name}
                  onChange={e => setEmpForm({ ...empForm, name: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="emp-email">Work email (Outlook / company email)</label>
                <input
                  id="emp-email"
                  type="email"
                  required
                  placeholder="rahul@company.com"
                  value={empForm.email}
                  onChange={e => setEmpForm({ ...empForm, email: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="emp-dept">Department</label>
                <input
                  id="emp-dept"
                  placeholder="e.g. Sales, Operations, Engineering"
                  value={empForm.department}
                  onChange={e => setEmpForm({ ...empForm, department: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="emp-topic">Assigned training topic</label>
                <input
                  id="emp-topic"
                  placeholder="e.g. Data Privacy Basics"
                  value={empForm.assignedTopic}
                  onChange={e => setEmpForm({ ...empForm, assignedTopic: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="emp-date">Training date (optional, 1st–15th only)</label>
                <input
                  id="emp-date"
                  type="datetime-local"
                  value={empForm.trainingDate}
                  onChange={e => setEmpForm({ ...empForm, trainingDate: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button type="submit" className="btn btn-primary">Register employee</button>
              </div>
            </div>
          </form>

          {createdCreds && (
            <div className="creds-card">
              <div className="creds-head">
                <div>
                  <strong>Login details for {createdCreds.name}</strong>
                  <div className="page-subtitle">
                    {createdCreds.emailSent
                      ? 'Email sent successfully with temporary password.'
                      : createdCreds.warning || 'Email could not be sent — share these details manually.'}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => copyText(`Email: ${createdCreds.email}\nTemporary Password: ${createdCreds.tempPassword}`, 'Login details')}
                >
                  Copy details
                </button>
              </div>
              <div className="creds-grid">
                <div>
                  <span className="creds-label">Login Email</span>
                  <div className="creds-value">{createdCreds.email}</div>
                </div>
                <div>
                  <span className="creds-label">Temporary Password</span>
                  <div className="creds-value mono">{createdCreds.tempPassword}</div>
                </div>
              </div>
            </div>
          )}

          <div className="emp-table-toolbar">
            <div className="emp-search-box">
              <IconSearch size={15} />
              <input
                type="search"
                placeholder="Search by name, email, department, or topic…"
                value={empSearch}
                onChange={e => setEmpSearch(e.target.value)}
              />
            </div>

            <div className="lib-controls">
              <select
                className="audit-limit-select"
                value={empRoleFilter}
                onChange={e => setEmpRoleFilter(e.target.value)}
                aria-label="Filter by role"
              >
                <option value="all">All roles</option>
                <option value="employee">Employees</option>
                <option value="admin">Admins</option>
              </select>
              <select
                className="audit-limit-select"
                value={empStatusFilter}
                onChange={e => setEmpStatusFilter(e.target.value)}
                aria-label="Filter by account status"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <span className="page-subtitle" style={{ whiteSpace: 'nowrap', marginLeft: 4 }}>
                {filteredEmployees.length} of {employees.length}
              </span>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Login Details</th>
                  <th>Assigned Topic</th>
                  <th>Training Date</th>
                  <th>Progress</th>
                  <th>Points</th>
                  <th>Account</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 28 }}>
                      {employees.length === 0 ? 'No employees registered yet.' : 'No matching employees found.'}
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map(emp => {
                    const isSelf = String(emp._id) === String(user?.id);
                    const isAdminRole = emp.role === 'admin';
                    return (
                    <tr key={emp._id}>
                      <td>
                        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          {emp.name}
                          {isAdminRole && <span className="badge info">Admin</span>}
                          {isSelf && <span className="me-tag">You</span>}
                        </strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {emp.department || '—'}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: 12.5, fontWeight: 500 }}>{emp.email}</div>
                        {emp.tempPassword ? (
                          <div className="emp-pw-row">
                            <span className="mono emp-pw-text">
                              {revealedPw[emp._id] ? emp.tempPassword : '••••••••••'}
                            </span>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '2px 5px' }}
                              onClick={() => setRevealedPw(p => ({ ...p, [emp._id]: !p[emp._id] }))}
                              title={revealedPw[emp._id] ? 'Hide password' : 'Show password'}
                            >
                              {revealedPw[emp._id] ? <IconEyeOff size={14} /> : <IconEye size={14} />}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '2px 6px', fontSize: 11 }}
                              onClick={() => copyText(emp.tempPassword, 'Temp password')}
                            >
                              Copy
                            </button>
                          </div>
                        ) : (
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {emp.mustChangePassword ? 'No temp pass saved' : 'Password changed by user'}
                          </div>
                        )}
                      </td>
                      <td>{emp.assignedTopic || emp.latestAssignment?.training?.topic || '—'}</td>
                      <td>
                        {emp.trainingDate
                          ? new Date(emp.trainingDate).toLocaleDateString()
                          : emp.latestAssignment?.training?.scheduledAt
                            ? new Date(emp.latestAssignment.training.scheduledAt).toLocaleDateString()
                            : '—'}
                      </td>
                      <td>
                        <span className="badge completed">{emp.stats.completed} done</span>{' '}
                        <span className="badge pending">{emp.stats.pending} pending</span>
                      </td>
                      <td><strong>{emp.stats.points}</strong></td>
                      <td>
                        <span className={`badge ${emp.active ? 'completed' : 'missed'}`}>
                          {emp.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {!isSelf && (
                            <button
                              type="button"
                              className={`btn btn-sm${isAdminRole ? '' : ' btn-brand'}`}
                              onClick={() => toggleRole(emp)}
                              title={isAdminRole ? 'Remove admin role' : 'Promote to admin'}
                            >
                              {isAdminRole ? 'Remove admin' : 'Make admin'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => openEditEmployee(emp)}
                            title="Edit employee"
                            aria-label={`Edit ${emp.name}`}
                          >
                            <IconEdit size={13} />
                          </button>
                          <button type="button" className="btn btn-sm" onClick={() => resetEmployeePassword(emp)}>
                            Reset pass
                          </button>
                          {!isSelf && (
                            <button type="button" className="btn btn-sm" onClick={() => toggleActive(emp)}>
                              {emp.active ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                          {!isSelf && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => deleteEmployee(emp)}
                              title="Delete employee"
                              aria-label={`Delete ${emp.name}`}
                            >
                              <IconTrash size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'library' && (
        <>
          <div className="page-header">
            <div>
              <h1>Video Library</h1>
              <p className="page-subtitle">All admin-assigned and employee-submitted videos across OneDrive and YouTube.</p>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setSection('create')}>
              <IconUpload size={16} />
              Add training
            </button>
          </div>

          {filteredTrainings.length === 0 ? (
            <div className="empty-state">
              <h3>No trainings uploaded yet</h3>
              <p>Add your first OneDrive or YouTube training video link.</p>
            </div>
          ) : (
            <div className="video-grid">
              {filteredTrainings.map(t => (
                <div key={t._id} className="video-card">
                  <Link to={`/watch/${t._id}`} className="video-thumb">
                    {t.thumbnailUrl ? (
                      <img src={t.thumbnailUrl} alt={t.title} loading="lazy" />
                    ) : (
                      <div className="video-thumb-placeholder">
                        <div className="play-circle">
                          <IconPlay size={18} />
                        </div>
                        <span className="thumb-topic">{t.topic}</span>
                      </div>
                    )}
                    <span className="thumb-badge-tl">
                      {t.provider === 'youtube' ? 'YouTube' : 'OneDrive'}
                    </span>
                    <span className="thumb-badge-br">{t.points} pts</span>
                  </Link>
                  <div className="video-info">
                    <div className="video-meta">
                      <Link to={`/watch/${t._id}`} className="video-title">{t.title}</Link>
                      <p className="video-sub">
                        {t.topic} · {new Date(t.scheduledAt).toLocaleDateString()}
                      </p>
                      <p className="video-sub">
                        By {t.createdBy?.name || 'Unknown'}
                      </p>
                      <div className="video-badges" style={{ justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', gap: 5 }}>
                          <span className="badge completed">{t.stats.completed} done</span>
                          <span className="badge pending">{t.stats.pending} pending</span>
                        </div>
                        <div style={{ display: 'flex', gap: 5 }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => openEditTraining(t)}
                            title="Edit training"
                            aria-label={`Edit ${t.title}`}
                          >
                            <IconEdit size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => deleteTraining(t._id, t.title)}
                            title="Delete training"
                            aria-label={`Delete ${t.title}`}
                          >
                            <IconTrash size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {section === 'create' && (
        <div>
          <div className="page-header">
            <div>
              <h1>Add Training Video</h1>
              <p className="page-subtitle">
                Paste a OneDrive/SharePoint embed link or a YouTube URL. It will be assigned to all active employees.
              </p>
            </div>
          </div>

          <div className="submit-split">
          <form className="panel form-grid" onSubmit={addTraining}>
            <div className="field">
              <label htmlFor="tr-url">OneDrive / SharePoint / YouTube link or iframe code</label>
              <input
                id="tr-url"
                required
                placeholder="https://...sharepoint.com/... or https://youtu.be/... or <iframe>...</iframe>"
                value={trForm.embedUrl}
                onChange={e => setTrForm({ ...trForm, embedUrl: e.target.value })}
              />
              <span className="hint">YouTube Unlisted videos embed directly inside the player.</span>
            </div>

            <div className="field">
              <label htmlFor="tr-thumb">Custom thumbnail (optional · JPG, PNG, WebP · max 2 MB)</label>
              <input
                id="tr-thumb"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={e => handleThumbFile(e.target.files?.[0], data => setTrForm(f => ({ ...f, thumbnailData: data })))}
              />
              {(trForm.thumbnailData || ytPreview) && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: 8 }}>
                  <div className="video-thumb" style={{ maxWidth: 260 }}>
                    <img src={trForm.thumbnailData || ytPreview} alt="Thumbnail preview" />
                  </div>
                  {trForm.thumbnailData && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setTrForm(f => ({ ...f, thumbnailData: '' }))}
                    >
                      Remove
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="tr-title">Title</label>
                <input
                  id="tr-title"
                  required
                  placeholder="e.g. Q1 Workplace Safety Briefing"
                  value={trForm.title}
                  onChange={e => setTrForm({ ...trForm, title: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="tr-topic">Topic</label>
                <input
                  id="tr-topic"
                  required
                  placeholder="e.g. Safety, Compliance, Sales"
                  value={trForm.topic}
                  onChange={e => setTrForm({ ...trForm, topic: e.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="tr-desc">Description</label>
              <textarea
                id="tr-desc"
                placeholder="What should employees learn from this session?"
                value={trForm.description}
                onChange={e => setTrForm({ ...trForm, description: e.target.value })}
              />
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="tr-date">Training date & time (1st–15th only)</label>
                <input
                  id="tr-date"
                  type="datetime-local"
                  required
                  value={trForm.scheduledAt}
                  onChange={e => setTrForm({ ...trForm, scheduledAt: e.target.value })}
                />
                {trDateInvalid && (
                  <span style={{ color: 'var(--amber)', fontSize: 12 }}>
                    Reminder: Training dates should normally be between the 1st and 15th of each month (still allowed).
                  </span>
                )}
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="tr-points">Points</label>
                  <input
                    id="tr-points"
                    type="number"
                    min={0}
                    value={trForm.points}
                    onChange={e => setTrForm({ ...trForm, points: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="tr-pass">Pass mark (%)</label>
                  <input
                    id="tr-pass"
                    type="number"
                    min={1}
                    max={100}
                    value={trForm.passMark}
                    onChange={e => setTrForm({ ...trForm, passMark: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div>
              <div className="panel-header" style={{ marginBottom: 10 }}>
                <h3>Quiz questions (optional)</h3>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setQuestions(qs => [...qs, { ...emptyQ }])}
                >
                  + Add question
                </button>
              </div>

              <div style={{ display: 'grid', gap: 10 }}>
                {questions.map((q, i) => (
                  <div key={i} className="quiz-builder-card">
                    <div className="field">
                      <label>Question {i + 1}</label>
                      <input
                        placeholder="Type the question"
                        value={q.question}
                        onChange={e => updateQ(i, 'question', e.target.value)}
                      />
                    </div>
                    <div className="form-row-2">
                      <div className="field">
                        <label>Options (comma separated)</label>
                        <input
                          placeholder="Option A, Option B, Option C"
                          value={q.options}
                          onChange={e => updateQ(i, 'options', e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label>Correct option index (0 = first)</label>
                        <input
                          type="number"
                          min={0}
                          value={q.answerIndex}
                          onChange={e => updateQ(i, 'answerIndex', e.target.value)}
                        />
                      </div>
                    </div>
                    <div>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setQuestions(qs => qs.filter((_, idx) => idx !== i))}
                      >
                        Remove question
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary">
                Publish & assign to employees
              </button>
              <button type="button" className="btn" onClick={() => setSection('library')}>
                Cancel
              </button>
            </div>
          </form>

          <div className="panel preview-panel">
            <div className="preview-label">Live library preview</div>
            <div className="video-card" style={{ boxShadow: 'none' }}>
              <div className="video-thumb">
                {(trForm.thumbnailData || ytPreview) ? (
                  <img src={trForm.thumbnailData || ytPreview} alt="Preview" />
                ) : (
                  <div className="video-thumb-placeholder">
                    <div className="play-circle">
                      <IconPlay size={18} />
                    </div>
                    <span className="thumb-topic">{trForm.topic || 'Topic'}</span>
                  </div>
                )}
                <span className="thumb-badge-tl">
                  {/youtu\.be|youtube\.com/i.test(trForm.embedUrl)
                    ? 'YouTube'
                    : /sharepoint\.com|onedrive\.live\.com|1drv\.ms/i.test(trForm.embedUrl)
                      ? 'OneDrive'
                      : 'Video'}
                </span>
                <span className="thumb-badge-br">{trForm.points || 0} pts</span>
              </div>
              <div className="video-info">
                <div className="video-meta">
                  <h3 className="video-title">{trForm.title || 'Your training title'}</h3>
                  <p className="video-sub">
                    {user?.name || 'You'} · {trForm.topic || 'Topic'}
                  </p>
                  <p className="video-sub">
                    {trForm.scheduledAt ? new Date(trForm.scheduledAt).toLocaleDateString() : 'Pick a date'}
                  </p>
                  <div className="video-badges">
                    <span className="badge pending">Pass: {trForm.passMark || 70}%</span>
                    {questions.length > 0 && <span className="badge">{questions.length} quiz Q</span>}
                  </div>
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      {section === 'audit' && <AuditLogs search={search} />}

      {editingEmp && (
        <div className="modal-backdrop" onClick={() => !editSaving && setEditingEmp(null)}>
          <form
            className="modal-card modal-structured"
            onSubmit={saveEditEmployee}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <h2>Edit employee</h2>
                <p className="page-subtitle">{editingEmp.email}</p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setEditingEmp(null)}
                disabled={editSaving}
                aria-label="Close modal"
              >
                <IconX size={16} />
              </button>
            </div>
            <div className="modal-body form-grid">
              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="edit-name">Full name</label>
                  <input
                    id="edit-name"
                    required
                    value={editingEmp.name}
                    onChange={e => setEditingEmp({ ...editingEmp, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="edit-dept">Department</label>
                  <input
                    id="edit-dept"
                    value={editingEmp.department}
                    onChange={e => setEditingEmp({ ...editingEmp, department: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="edit-topic">Assigned training topic</label>
                <input
                  id="edit-topic"
                  value={editingEmp.assignedTopic}
                  onChange={e => setEditingEmp({ ...editingEmp, assignedTopic: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="edit-date">Training date (optional, 1st–15th schedule)</label>
                <input
                  id="edit-date"
                  type="datetime-local"
                  value={editingEmp.trainingDate}
                  onChange={e => setEditingEmp({ ...editingEmp, trainingDate: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-foot confirm-actions">
              <button type="button" className="btn" onClick={() => setEditingEmp(null)} disabled={editSaving}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={editSaving}>
                {editSaving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {editingTr && (
        <div className="modal-backdrop" onClick={() => !editTrSaving && setEditingTr(null)}>
          <form
            className="modal-card modal-structured"
            style={{ maxWidth: 560 }}
            onSubmit={saveEditTraining}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <h2>Edit training</h2>
                <p className="page-subtitle">
                  Published by {editingTr.authorName}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setEditingTr(null)}
                disabled={editTrSaving}
                aria-label="Close modal"
              >
                <IconX size={16} />
              </button>
            </div>
            <div className="modal-body form-grid">
              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="etr-title">Title</label>
                  <input
                    id="etr-title"
                    required
                    value={editingTr.title}
                    onChange={e => setEditingTr({ ...editingTr, title: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="etr-topic">Topic</label>
                  <input
                    id="etr-topic"
                    required
                    value={editingTr.topic}
                    onChange={e => setEditingTr({ ...editingTr, topic: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="etr-url">Video link (YouTube or OneDrive)</label>
                <input
                  id="etr-url"
                  required
                  value={editingTr.embedUrl}
                  onChange={e => setEditingTr({ ...editingTr, embedUrl: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="etr-thumb">Replace thumbnail (optional · max 2 MB)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <input
                    id="etr-thumb"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={e => handleThumbFile(e.target.files?.[0], data => setEditingTr(t => ({ ...t, thumbnailData: data })))}
                  />
                  {editingTr.thumbnailData && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setEditingTr(t => ({ ...t, thumbnailData: '' }))}
                    >
                      Undo
                    </button>
                  )}
                </div>
                {(editingTr.thumbnailData || editingTr.currentThumbnail) && (
                  <div className="video-thumb" style={{ maxWidth: 240, marginTop: 8, border: '1px solid var(--border)' }}>
                    <img src={editingTr.thumbnailData || editingTr.currentThumbnail} alt="Thumbnail preview" />
                  </div>
                )}
              </div>
              <div className="field">
                <label htmlFor="etr-desc">Description</label>
                <textarea
                  id="etr-desc"
                  value={editingTr.description}
                  onChange={e => setEditingTr({ ...editingTr, description: e.target.value })}
                />
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="etr-date">Training date & time</label>
                  <input
                    id="etr-date"
                    type="datetime-local"
                    value={editingTr.scheduledAt}
                    onChange={e => setEditingTr({ ...editingTr, scheduledAt: e.target.value })}
                  />
                </div>
                <div className="form-row-2">
                  <div className="field">
                    <label htmlFor="etr-points">Points</label>
                    <input
                      id="etr-points"
                      type="number"
                      min={0}
                      value={editingTr.points}
                      onChange={e => setEditingTr({ ...editingTr, points: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="etr-pass">Pass (%)</label>
                    <input
                      id="etr-pass"
                      type="number"
                      min={1}
                      max={100}
                      value={editingTr.passMark}
                      onChange={e => setEditingTr({ ...editingTr, passMark: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-foot confirm-actions">
              <button type="button" className="btn" onClick={() => setEditingTr(null)} disabled={editTrSaving}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={editTrSaving}>
                {editTrSaving ? 'Saving…' : 'Save training'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={!!confirmState}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        danger={confirmState?.danger}
        busy={confirmBusy}
        onConfirm={confirmState?.onConfirm}
        onCancel={() => !confirmBusy && setConfirmState(null)}
      />
    </Layout>
  );
}
