import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import api, { getCached, setCached } from '../api.js';
import Layout from '../components/Layout.jsx';
import Countdown from '../components/Countdown.jsx';
import { Alert, useToast } from '../components/Toast.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import CustomSelect from '../components/CustomSelect.jsx';
import MonthPicker from '../components/MonthPicker.jsx';
import VideoLinkHelp from '../components/VideoLinkHelp.jsx';
import TrainingPreviewCard from '../components/TrainingPreviewCard.jsx';
import { parseClientVideoUrl, generateAutoThumbnailDataUrl } from '../utils/videoPreview.js';
import AuditLogs from './AuditLogs.jsx';
import AccountManagers from './AccountManagers.jsx';
import BrandMeetings from './BrandMeetings.jsx';
import AmazonSellerHub from './AmazonSellerHub.jsx';
import AccountAudit from './AccountAudit.jsx';
import { DarkWave } from '../components/WaveGrid.jsx';
import { exportStyledTableWorkbook } from '../utils/excelExport.js';
import {
  IconCheckCircle,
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
  IconDownload,
  IconBriefcase,
  IconCalendar,
  IconTrendingUp,
} from '../components/Icons.jsx';

const emptyQ = () => ({ question: '', options: ['', ''], answerIndex: 0 });

function currentMonthValue() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const DESIGNATION_PRESETS = [
  'Admin',
  'Director',
  'Manager',
  'Team Lead (TL)',
  'ATL',
  'Senior E-Commerce Executive',
  'E-Commerce Executive',
  'Trainee',
];

function getClientHierarchyMeta(emp = {}) {
  const raw = String(emp.designation || '').trim().toLowerCase();
  const dept = String(emp.department || '').trim().toLowerCase();
  const text = `${raw} ${dept}`.trim();
  const exactLabel = String(emp.designation || '').trim() || String(emp.department || '').trim();
  if (/\b(admin|administrator|super\s*admin|sys\s*admin)\b/.test(text)) {
    return { rank: 0, tier: 'admin', label: exactLabel || 'Admin' };
  }
  if (/\b(director|founder|co-founder|ceo|cxo|vp|vice president|head)\b/.test(text)) {
    return { rank: 1, tier: 'director', label: exactLabel || 'Director' };
  }
  if (/\b(manager|mgr)\b/.test(text) && !/\b(assistant|asst)\b/.test(text)) {
    return { rank: 2, tier: 'manager', label: exactLabel || 'Manager' };
  }
  if (/\b(atl|assistant team lead|asst\.?\s*team lead|assistant tl)\b/.test(text)) {
    return { rank: 4, tier: 'atl', label: exactLabel || 'ATL' };
  }
  if (/\b(tl|team lead|team leader|lead)\b/.test(text)) {
    return { rank: 3, tier: 'tl', label: exactLabel || 'Team Lead (TL)' };
  }
  if (/\b(senior|sr\.?|sr\b)\b/.test(text)) {
    return { rank: 5, tier: 'senior', label: exactLabel || 'Senior E-Commerce Executive' };
  }
  if (/\b(trainee|intern|apprentice|fresher)\b/.test(text)) {
    return { rank: 7, tier: 'trainee', label: exactLabel || 'Trainee' };
  }
  if (/\b(executive|excutive|exicutive|e-commerce|ecommerce|web dev|developer|designer|analyst|specialist|associate)\b/.test(text)) {
    return { rank: 6, tier: 'executive', label: exactLabel || 'E-Commerce Executive' };
  }
  if (emp.hierarchyRank && emp.hierarchyTier) {
    return {
      rank: emp.hierarchyRank,
      tier: emp.hierarchyTier,
      label: exactLabel || emp.hierarchyLabel || 'Team Member',
    };
  }
  return { rank: 8, tier: 'member', label: exactLabel || 'Team Member' };
}

function defaultWindowDatetime() {
  const d = new Date();
  if (d.getDate() > 15) d.setMonth(d.getMonth() + 1, 5);
  d.setHours(10, 0, 0, 0);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function isWithinMonthlyWindow(dateStr) {
  if (!dateStr) return true;
  const day = new Date(dateStr).getDate();
  return day >= 1 && day <= 15;
}

export default function AdminPanel({ user, onLogout, onPasswordChanged }) {
  const toast = useToast();
  const navigate = useNavigate();
  const initialSection = getCached('admin:section', 'employees');
  const safeInitial = initialSection === 'compliance' ? 'employees' : initialSection;
  const [section, setSection] = useState(safeInitial);
  const [visitedSections, setVisitedSections] = useState(() => new Set([safeInitial]));
  const [month, setMonth] = useState('all');
  const [search, setSearch] = useState('');
  const [compStatusFilter, setCompStatusFilter] = useState('all');
  const [empSearch, setEmpSearch] = useState('');
  const [empRoleFilter, setEmpRoleFilter] = useState('all');
  const [empStatusFilter, setEmpStatusFilter] = useState('all');
  const [showAddEmp, setShowAddEmp] = useState(false);
  const [libTopic, setLibTopic] = useState('All');
  const [libProvider, setLibProvider] = useState('all');
  const [libSort, setLibSort] = useState('newest');

  const [compliance, setCompliance] = useState(() => getCached('admin:compliance:all', []));
  const [employees, setEmployees] = useState(() => getCached('admin:employees', []));
  const [trainings, setTrainings] = useState(() => getCached('admin:trainings', []));
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [editingEmp, setEditingEmp] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editEmpError, setEditEmpError] = useState('');
  const [editCustomDesig, setEditCustomDesig] = useState(false);
  const [addCustomDesig, setAddCustomDesig] = useState(false);
  const [editingTr, setEditingTr] = useState(null);
  const [editTrSaving, setEditTrSaving] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [empForm, setEmpForm] = useState({
    name: '',
    email: '',
    department: '',
    designation: '',
    role: 'employee',
    managerName: '',
    assignedTopic: '',
    trainingDate: '',
  });
  const [empRegSaving, setEmpRegSaving] = useState(false);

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
  const [trMeta, setTrMeta] = useState({ url: '', title: '', authorName: '', thumbnailUrl: '' });
  const [trRemoteThumbError, setTrRemoteThumbError] = useState(false);

  const parsedAdminVideo = useMemo(() => parseClientVideoUrl(trForm.embedUrl), [trForm.embedUrl]);

  useEffect(() => {
    setTrRemoteThumbError(false);
    if (!parsedAdminVideo.valid) {
      setTrMeta({ url: '', title: '', authorName: '', thumbnailUrl: '' });
      return;
    }
    const targetUrl = parsedAdminVideo.originalUrl;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post('/trainings/preview-meta', { url: targetUrl });
        if (cancelled || !data?.ok) return;
        setTrMeta({
          url: targetUrl,
          title: data.title || '',
          authorName: data.authorName || '',
          thumbnailUrl: data.thumbnailUrl || '',
        });
        if (data.title) {
          setTrForm(prev => (prev.title.trim() ? prev : { ...prev, title: data.title }));
        }
      } catch {
        // silent fallback to client parser + auto thumbnail
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [parsedAdminVideo.valid, parsedAdminVideo.originalUrl]);

  const adminAutoThumb = useMemo(() => {
    if (!parsedAdminVideo.valid && !trForm.title.trim() && !trForm.topic.trim()) return '';
    return generateAutoThumbnailDataUrl({
      title: trForm.title || trMeta.title,
      topic: trForm.topic,
      provider: parsedAdminVideo.provider,
      providerLabel: parsedAdminVideo.providerLabel,
      authorName: trMeta.authorName || user?.name || 'Admin',
      url: parsedAdminVideo.originalUrl || trForm.embedUrl,
    });
  }, [
    parsedAdminVideo.valid,
    parsedAdminVideo.provider,
    parsedAdminVideo.providerLabel,
    parsedAdminVideo.originalUrl,
    trForm.embedUrl,
    trForm.title,
    trForm.topic,
    trMeta.title,
    trMeta.authorName,
    user?.name,
  ]);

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
    const bust = { _t: Date.now() };
    const [compRes, empRes, trRes] = await Promise.all([
      api.get(`/admin/reports/compliance?month=${targetMonth}`, { params: bust }),
      api.get('/admin/employees', { params: bust }),
      api.get('/admin/trainings', { params: bust }),
    ]);
    setCompliance(compRes.data);
    setEmployees(empRes.data);
    setTrainings(trRes.data);
    setCached(`admin:compliance:${targetMonth}`, compRes.data);
    setCached('admin:employees', empRes.data);
    setCached('admin:trainings', trRes.data);
  }

  useEffect(() => {
    const cached = getCached(`admin:compliance:${month}`);
    if (cached) setCompliance(cached);
    loadAll(month);
  }, [month]);

  useEffect(() => {
    setCached('admin:section', section);
    setVisitedSections(prev => (prev.has(section) ? prev : new Set([...prev, section])));
  }, [section]);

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
    { key: 'employees', label: 'Employees', icon: <IconUsers /> },
    { key: 'accounts', label: 'Account Managers', icon: <IconBriefcase /> },
    { key: 'meetings', label: 'Brand Meetings', icon: <IconCalendar /> },
    { key: 'amazon', label: 'Amazon Seller Hub', icon: <IconTrendingUp /> },
    { key: 'accountAudit', label: 'Account Audit', icon: <IconCheckCircle /> },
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

  const libTopicCounts = useMemo(() => {
    const map = { All: trainings.length };
    for (const t of trainings) {
      if (t.topic) map[t.topic] = (map[t.topic] || 0) + 1;
    }
    return map;
  }, [trainings]);

  const libTopics = useMemo(
    () => Object.keys(libTopicCounts).sort((a, b) => (a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b))),
    [libTopicCounts]
  );

  const libStats = useMemo(() => ({
    total: trainings.length,
    youtube: trainings.filter(t => t.provider === 'youtube').length,
    onedrive: trainings.filter(t => t.provider === 'onedrive').length,
    gdrive: trainings.filter(t => t.provider === 'gdrive').length,
    completed: trainings.reduce((sum, t) => sum + (t.stats?.completed || 0), 0),
  }), [trainings]);

  const filteredTrainings = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = trainings.filter(t => {
      if (libTopic !== 'All' && t.topic !== libTopic) return false;
      if (libProvider !== 'all' && t.provider !== libProvider) return false;
      if (!q) return true;
      return (
        t.title?.toLowerCase().includes(q) ||
        t.topic?.toLowerCase().includes(q) ||
        t.createdBy?.name?.toLowerCase().includes(q)
      );
    });
    const sorted = [...list];
    if (libSort === 'due') sorted.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
    else if (libSort === 'points') sorted.sort((a, b) => (b.points || 0) - (a.points || 0));
    else if (libSort === 'completed') sorted.sort((a, b) => (b.stats?.completed || 0) - (a.stats?.completed || 0));
    else sorted.sort((a, b) => new Date(b.createdAt || b.scheduledAt) - new Date(a.createdAt || a.scheduledAt));
    return sorted;
  }, [trainings, search, libTopic, libProvider, libSort]);

  const empStats = useMemo(() => ({
    total: employees.length,
    active: employees.filter(e => e.active).length,
    inactive: employees.filter(e => !e.active).length,
    admins: employees.filter(e => e.role === 'admin').length,
  }), [employees]);

  const filteredEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    const list = employees.filter(e => {
      if (empRoleFilter !== 'all' && e.role !== empRoleFilter) return false;
      if (empStatusFilter === 'active' && !e.active) return false;
      if (empStatusFilter === 'inactive' && e.active) return false;
      if (!q) return true;
      return (
        e.name?.toLowerCase().includes(q) ||
        e.email?.toLowerCase().includes(q) ||
        e.department?.toLowerCase().includes(q) ||
        e.designation?.toLowerCase().includes(q) ||
        e.assignedTopic?.toLowerCase().includes(q) ||
        e.role?.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      const ra = getClientHierarchyMeta(a).rank;
      const rb = getClientHierarchyMeta(b).rank;
      if (ra !== rb) return ra - rb;
      if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }, [employees, empSearch, empRoleFilter, empStatusFilter]);

  async function addEmployee(e) {
    e.preventDefault();
    setNotice({ type: '', text: '' });
    setEmpRegSaving(true);
    try {
      const payload = {
        ...empForm,
        department: empForm.designation || '',
        trainingDate: empForm.trainingDate ? new Date(empForm.trainingDate).toISOString() : undefined,
      };
      const { data } = await api.post('/admin/employees', payload);
      if (data.warning) {
        setNotice({ type: 'warning', text: data.warning });
        toast?.warning('Employee created, but email failed.');
      } else {
        setNotice({ type: 'success', text: `Employee registered (${data.email}). Login invite emailed.` });
        toast?.success(`Employee registered (${data.email}).`);
      }
      if (data.windowWarning) toast?.warning(data.windowWarning, 6000);
      setEmpForm({
        name: '',
        email: '',
        department: '',
        designation: '',
        role: 'employee',
        managerName: '',
        assignedTopic: '',
        trainingDate: '',
      });
      setAddCustomDesig(false);
      setShowAddEmp(false);
      await loadAll();
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not register employee';
      setNotice({ type: 'error', text: msg });
      toast?.error(msg);
    } finally {
      setEmpRegSaving(false);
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
          if (data.queued) {
            toast?.success(`Password reset! Email sending to ${data.email}.`);
          } else if (data.emailSent) {
            toast?.success(`New password reset emailed to ${data.email}.`);
          } else {
            toast?.warning('Password reset created, but email delivery failed.');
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

  function csvCell(val) {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  }

  function downloadCsv(filename, headers, rows) {
    const lines = [
      headers.map(csvCell).join(','),
      ...rows.map(row => row.map(csvCell).join(',')),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast?.success(`Downloaded ${filename}`);
  }

  function exportComplianceCsv() {
    if (!filteredCompliance.length) {
      toast?.warning('No compliance rows to export.');
      return;
    }
    const columns = [
      { header: 'Employee Name', width: 22, bold: true },
      { header: 'Email', width: 28 },
      { header: 'Department', width: 18 },
      { header: 'Training Title', width: 32, bold: true },
      { header: 'Topic', width: 20 },
      { header: 'Source', width: 12, align: 'center' },
      { header: 'Scheduled Date', width: 20 },
      { header: 'Status', width: 14, statusBadge: true },
      { header: 'Quiz Score (%)', width: 14, align: 'right' },
      { header: 'Points Earned', width: 14, align: 'right' },
      { header: 'Completed At', width: 20 },
      { header: 'Reminder Sent At', width: 20 },
    ];
    const rows = filteredCompliance.map(r => [
      r.user?.name || '',
      r.user?.email || '',
      r.user?.department || '',
      r.training?.title || '',
      r.training?.topic || '',
      r.training?.provider === 'youtube' ? 'YouTube' : 'OneDrive',
      r.training?.scheduledAt ? new Date(r.training.scheduledAt).toLocaleString() : '',
      r.status ? r.status.charAt(0).toUpperCase() + r.status.slice(1) : '',
      r.quizScore ?? '',
      r.pointsEarned ?? 0,
      r.completedAt ? new Date(r.completedAt).toLocaleString() : '',
      r.reminderSentAt ? new Date(r.reminderSentAt).toLocaleString() : '',
    ]);
    const filename = `compliance-${month || 'all'}.xlsx`;
    exportStyledTableWorkbook({
      filename,
      sheetName: 'Compliance Report',
      title: `EEZYLIFE SYSTEMS · TRAINING COMPLIANCE REPORT (${month === 'all' ? 'ALL MONTHS' : month})`,
      subtitle: `Exported: ${new Date().toLocaleString('en-IN')}  |  Total Records: ${rows.length}`,
      columns,
      rows,
    });
    toast?.success(`Downloaded ${filename}`);
  }

  function exportEmployeesCsv() {
    if (!filteredEmployees.length) {
      toast?.warning('No employees to export.');
      return;
    }
    const columns = [
      { header: 'Name', width: 24, bold: true },
      { header: 'Email', width: 30 },
      { header: 'Role', width: 12, align: 'center' },
      { header: 'Department', width: 20 },
      { header: 'Assigned Topic', width: 22 },
      { header: 'Training Date', width: 16, align: 'center' },
      { header: 'Completed', width: 12, align: 'right' },
      { header: 'Pending', width: 12, align: 'right' },
      { header: 'Points', width: 12, align: 'right', bold: true },
      { header: 'Account Status', width: 15, statusBadge: true },
    ];
    const rows = filteredEmployees.map(e => [
      e.name || '',
      e.email || '',
      e.role || 'employee',
      e.department || '',
      e.assignedTopic || e.latestAssignment?.training?.topic || '',
      e.trainingDate ? new Date(e.trainingDate).toLocaleDateString() : '',
      e.stats?.completed ?? 0,
      e.stats?.pending ?? 0,
      e.stats?.points ?? 0,
      e.active ? 'Active' : 'Inactive',
    ]);
    exportStyledTableWorkbook({
      filename: 'employees.xlsx',
      sheetName: 'Employees',
      title: 'EEZYLIFE SYSTEMS · EMPLOYEES ROSTER',
      subtitle: `Exported: ${new Date().toLocaleString('en-IN')}  |  Total Employees: ${rows.length}`,
      columns,
      rows,
    });
    toast?.success('Downloaded employees.xlsx');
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
          setEmployees(prev => {
            const next = prev.map(item =>
              String(item._id) === String(emp._id) ? { ...item, role: nextRole } : item
            );
            setCached('admin:employees', next);
            return next;
          });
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
        : `${emp.email} will regain access to sign in to the Eezylife Portal.`,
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
    const prefillDesig = emp.designation || emp.department || '';
    setEditEmpError('');
    setEditCustomDesig(Boolean(prefillDesig && !DESIGNATION_PRESETS.includes(prefillDesig)));
    setEditingEmp({
      _id: emp._id,
      email: emp.email || '',
      name: emp.name || '',
      department: emp.department || '',
      designation: prefillDesig,
      role: emp.role || 'employee',
      managerName: emp.managerName || '',
      assignedTopic: emp.assignedTopic || '',
      trainingDate: formattedDate,
    });
  }

  async function saveEditEmployee(e) {
    e.preventDefault();
    if (!editingEmp) return;
    setEditSaving(true);
    setEditEmpError('');
    try {
      const { data: updated } = await api.patch(`/admin/employees/${editingEmp._id}`, {
        name: editingEmp.name,
        email: editingEmp.email,
        department: editingEmp.designation || '',
        designation: editingEmp.designation,
        role: editingEmp.role,
        managerName: editingEmp.managerName,
        assignedTopic: editingEmp.assignedTopic,
        trainingDate: editingEmp.trainingDate ? new Date(editingEmp.trainingDate).toISOString() : '',
      });

      setEmployees(prev => {
        const merged = prev.map(item => {
          if (String(item._id) !== String(editingEmp._id)) return item;
          const combined = {
            ...item,
            ...updated,
            name: updated?.name ?? editingEmp.name,
            email: updated?.email ?? editingEmp.email,
            department: updated?.department ?? editingEmp.department,
            designation: updated?.designation ?? editingEmp.designation,
            role: updated?.role ?? editingEmp.role,
            managerName: updated?.managerName ?? editingEmp.managerName,
            assignedTopic: updated?.assignedTopic ?? editingEmp.assignedTopic,
            stats: item.stats,
            latestAssignment: item.latestAssignment,
          };
          const freshMeta = getClientHierarchyMeta(combined);
          return {
            ...combined,
            hierarchyRank: freshMeta.rank,
            hierarchyTier: freshMeta.tier,
            hierarchyLabel: freshMeta.label,
          };
        });
        merged.sort((a, b) => {
          const rA = getClientHierarchyMeta(a).rank;
          const rB = getClientHierarchyMeta(b).rank;
          if (rA !== rB) return rA - rB;
          if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
          return String(a.name || '').localeCompare(String(b.name || ''));
        });
        setCached('admin:employees', merged);
        return merged;
      });

      if (String(editingEmp._id) === String(user?.id) && updated) {
        const nextUser = {
          ...user,
          name: updated.name || user.name,
          email: updated.email || user.email,
          department: updated.department ?? user.department,
          designation: updated.designation ?? user.designation,
          role: updated.role || user.role,
        };
        localStorage.setItem('user', JSON.stringify(nextUser));
        onPasswordChanged?.(nextUser);
      }

      toast?.success(`Updated ${updated?.name || editingEmp.name}.`);
      setEditingEmp(null);
      await loadAll().catch(() => {});
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not update employee';
      setEditEmpError(msg);
      toast?.error(msg);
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

  function updateQOption(qi, oi, value) {
    setQuestions(qs => qs.map((q, idx) => {
      if (idx !== qi) return q;
      const options = q.options.map((opt, j) => (j === oi ? value : opt));
      return { ...q, options };
    }));
  }

  function addQOption(qi) {
    setQuestions(qs => qs.map((q, idx) => {
      if (idx !== qi || q.options.length >= 6) return q;
      return { ...q, options: [...q.options, ''] };
    }));
  }

  function removeQOption(qi, oi) {
    setQuestions(qs => qs.map((q, idx) => {
      if (idx !== qi || q.options.length <= 2) return q;
      const options = q.options.filter((_, j) => j !== oi);
      let answerIndex = q.answerIndex;
      if (oi === answerIndex) answerIndex = 0;
      else if (oi < answerIndex) answerIndex -= 1;
      return { ...q, options, answerIndex };
    }));
  }

  function duplicateQ(qi) {
    setQuestions(qs => {
      const src = qs[qi];
      const copy = { question: src.question, options: [...src.options], answerIndex: src.answerIndex };
      return [...qs.slice(0, qi + 1), copy, ...qs.slice(qi + 1)];
    });
  }

  async function addTraining(e) {
    e.preventDefault();
    setNotice({ type: '', text: '' });
    const quiz = questions
      .filter(q => q.question.trim())
      .map(q => {
        const cleanEntries = q.options
          .map((opt, idx) => ({ text: opt.trim(), isCorrect: idx === q.answerIndex }))
          .filter(item => item.text);
        const correctPos = cleanEntries.findIndex(item => item.isCorrect);
        return {
          question: q.question.trim(),
          options: cleanEntries.map(item => item.text),
          answerIndex: correctPos >= 0 ? correctPos : 0,
        };
      })
      .filter(q => q.options.length >= 2);
    try {
      const effectiveRemote = trMeta.thumbnailUrl || parsedAdminVideo.remoteThumbnailUrl;
      const { data } = await api.post('/admin/trainings', {
        ...trForm,
        points: Number(trForm.points) || 10,
        passMark: Number(trForm.passMark) || 70,
        scheduledAt: new Date(trForm.scheduledAt).toISOString(),
        quiz,
        autoThumbnailData: adminAutoThumb || undefined,
        preferAutoThumbnail: Boolean(!trForm.thumbnailData && (trRemoteThumbError || !effectiveRemote)),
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
      setTrMeta({ url: '', title: '', authorName: '', thumbnailUrl: '' });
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
      const parsedEdit = parseClientVideoUrl(editingTr.embedUrl);
      const editAutoThumb = !editingTr.thumbnailData
        ? generateAutoThumbnailDataUrl({
            title: editingTr.title,
            topic: editingTr.topic,
            provider: parsedEdit.provider,
            providerLabel: parsedEdit.providerLabel,
            authorName: editingTr.authorName || user?.name || 'Admin',
            url: parsedEdit.originalUrl || editingTr.embedUrl,
          })
        : '';
      const { data } = await api.patch(`/admin/trainings/${editingTr._id}`, {
        title: editingTr.title,
        topic: editingTr.topic,
        description: editingTr.description,
        embedUrl: editingTr.embedUrl,
        points: Number(editingTr.points) || 0,
        passMark: Number(editingTr.passMark) || 70,
        scheduledAt: editingTr.scheduledAt ? new Date(editingTr.scheduledAt).toISOString() : undefined,
        thumbnailData: editingTr.thumbnailData || undefined,
        autoThumbnailData: editAutoThumb || undefined,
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={exportComplianceCsv}
                disabled={filteredCompliance.length === 0}
                title="Download formatted Excel (.xlsx)"
              >
                <IconDownload size={14} />
                Export Excel
              </button>
              <MonthPicker value={month} onChange={setMonth} />
            </div>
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

          <div className="table-wrap emp-table-enhanced">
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
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="amz-hub-hero">
            <DarkWave />
            <div className="amz-hub-hero-left">
              <div className="amz-hub-badges">
                <span className="amz-hub-badge-main">Eezylife Systems · Team Directory</span>
                <span className="amz-hub-badge-inr">{empStats.active} Active</span>
              </div>
              <h1>Employees</h1>
              <p>Manage team accounts, seniority tiers, admin permissions, and monthly training assignments.</p>
            </div>
            <div className="amz-hub-hero-actions">
              <button
                type="button"
                className={`btn btn-sm ${showAddEmp ? 'aa-hero-btn' : 'btn-primary'}`}
                onClick={() => {
                  setAddCustomDesig(false);
                  setShowAddEmp(s => !s);
                }}
              >
                {showAddEmp ? (
                  <>
                    <IconX size={15} />
                    Close form
                  </>
                ) : (
                  <>+ Register employee</>
                )}
              </button>
            </div>
          </div>

          <div className="stat-grid acct-stat-grid" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`stat-card stat-card-btn${empRoleFilter === 'all' && empStatusFilter === 'all' ? ' is-active-stat' : ''}`}
              onClick={() => { setEmpRoleFilter('all'); setEmpStatusFilter('all'); }}
            >
              <div className="stat-label">Total Members</div>
              <div className="stat-value">{empStats.total}</div>
            </button>
            <button
              type="button"
              className={`stat-card stat-card-btn${empStatusFilter === 'active' ? ' is-active-stat' : ''}`}
              onClick={() => { setEmpRoleFilter('all'); setEmpStatusFilter(s => (s === 'active' ? 'all' : 'active')); }}
            >
              <div className="stat-label">Active Accounts</div>
              <div className="stat-value" style={{ color: 'var(--green)' }}>{empStats.active}</div>
            </button>
            <button
              type="button"
              className={`stat-card stat-card-btn${empStatusFilter === 'inactive' ? ' is-active-stat' : ''}`}
              onClick={() => { setEmpRoleFilter('all'); setEmpStatusFilter(s => (s === 'inactive' ? 'all' : 'inactive')); }}
            >
              <div className="stat-label">Inactive</div>
              <div className="stat-value" style={{ color: 'var(--red)' }}>{empStats.inactive}</div>
            </button>
            <button
              type="button"
              className={`stat-card stat-card-btn${empRoleFilter === 'admin' ? ' is-active-stat' : ''}`}
              onClick={() => { setEmpRoleFilter(r => (r === 'admin' ? 'all' : 'admin')); setEmpStatusFilter('all'); }}
            >
              <div className="stat-label">Admins</div>
              <div className="stat-value" style={{ color: 'var(--brand)' }}>{empStats.admins}</div>
            </button>
          </div>

          {showAddEmp && createPortal(
            <div
              className="modal-backdrop"
              onMouseDown={e => { if (e.target === e.currentTarget && !empRegSaving) setShowAddEmp(false); }}
            >
              <form
                className="modal-card emp-reg-modal"
                role="dialog"
                aria-modal="true"
                onSubmit={addEmployee}
                onClick={e => e.stopPropagation()}
              >
                <div className="emp-reg-head">
                  <DarkWave />
                  <div className="emp-reg-head-left">
                    <span className="emp-reg-head-icon">
                      <IconUsers size={20} />
                    </span>
                    <div>
                      <h2>Register New Team Member</h2>
                      <p>Generates a temporary password and emails portal credentials automatically.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm emp-reg-close"
                    onClick={() => setShowAddEmp(false)}
                    disabled={empRegSaving}
                    aria-label="Close registration modal"
                  >
                    <IconX size={16} />
                  </button>
                </div>

                <div className="emp-reg-body">
                  <div className="emp-reg-section-label">1. Identity &amp; Workspace Role</div>
                  <div className="form-row-2">
                    <div className="field">
                      <label htmlFor="emp-name">Full name *</label>
                      <input
                        id="emp-name"
                        required
                        placeholder="e.g. Anshika Verma"
                        value={empForm.name}
                        onChange={e => setEmpForm({ ...empForm, name: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="emp-email">Work email (Outlook / Company) *</label>
                      <input
                        id="emp-email"
                        type="email"
                        required
                        placeholder="name@eezylife.in"
                        value={empForm.email}
                        onChange={e => setEmpForm({ ...empForm, email: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-row-2">
                    <div className="field">
                      <label>Designation / Hierarchy Tier</label>
                      <CustomSelect
                        value={addCustomDesig ? '__custom__' : (empForm.designation || '')}
                        placeholder="Select role tier…"
                        ariaLabel="Designation"
                        onChange={val => {
                          if (val === '__custom__') {
                            setAddCustomDesig(true);
                            setEmpForm({ ...empForm, designation: '' });
                          } else {
                            setAddCustomDesig(false);
                            setEmpForm({ ...empForm, designation: val });
                          }
                        }}
                        options={[
                          ...DESIGNATION_PRESETS.map(d => ({ value: d, label: d })),
                          { value: '__custom__', label: 'Custom role…' },
                        ]}
                      />
                      {addCustomDesig && (
                        <input
                          id="emp-desig"
                          style={{ marginTop: 6 }}
                          placeholder="Type custom role title…"
                          value={empForm.designation}
                          onChange={e => setEmpForm({ ...empForm, designation: e.target.value })}
                        />
                      )}
                    </div>

                    <div className="field">
                      <label>Account Permissions</label>
                      <div className="emp-reg-role-switch" role="group" aria-label="Account role">
                        <button
                          type="button"
                          className={`emp-role-opt${empForm.role !== 'admin' ? ' active' : ''}`}
                          onClick={() => setEmpForm({ ...empForm, role: 'employee' })}
                        >
                          Employee
                        </button>
                        <button
                          type="button"
                          className={`emp-role-opt${empForm.role === 'admin' ? ' active' : ''}`}
                          onClick={() => setEmpForm({ ...empForm, role: 'admin' })}
                        >
                          Admin Access
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="emp-reg-section-label">2. Onboarding &amp; Reporting (Optional)</div>
                  <div className="form-row-2">
                    <div className="field">
                      <label htmlFor="emp-manager">Reports to (TL / Manager)</label>
                      <input
                        id="emp-manager"
                        placeholder="Optional manager name"
                        value={empForm.managerName}
                        onChange={e => setEmpForm({ ...empForm, managerName: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="emp-topic">Assigned training topic</label>
                      <input
                        id="emp-topic"
                        placeholder="e.g. Amazon Listing Optimization"
                        value={empForm.assignedTopic}
                        onChange={e => setEmpForm({ ...empForm, assignedTopic: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="emp-date">Target onboarding date (1st–15th monthly window)</label>
                    <input
                      id="emp-date"
                      type="datetime-local"
                      value={empForm.trainingDate}
                      onChange={e => setEmpForm({ ...empForm, trainingDate: e.target.value })}
                    />
                  </div>

                  {(() => {
                    const previewTier = getClientHierarchyMeta({ designation: empForm.designation });
                    const pName = empForm.name.trim() || 'New Team Member';
                    const pEmail = empForm.email.trim() || 'name@eezylife.in';
                    const pInitials = pName.split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || 'NM';
                    return (
                      <div className="emp-reg-preview">
                        <div className="emp-reg-preview-left">
                          <span className={`emp-avatar-badge${empForm.role === 'admin' ? ' is-admin' : ''}`}>
                            {pInitials}
                          </span>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <strong>{pName}</strong>
                              {empForm.role === 'admin' && <span className="emp-admin-pill">Admin</span>}
                              {previewTier.label && (
                                <span className={`emp-tier-badge tier-${previewTier.tier}`}>
                                  <span className="emp-tier-dot" />
                                  {previewTier.label}
                                </span>
                              )}
                            </div>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{pEmail}</span>
                          </div>
                        </div>
                        <span className="badge info" style={{ fontSize: 11 }}>
                          <IconMail size={12} />
                          Auto-Invite Email
                        </span>
                      </div>
                    );
                  })()}
                </div>

                <div className="emp-reg-footer">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setShowAddEmp(false)}
                    disabled={empRegSaving}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={empRegSaving}>
                    {empRegSaving ? 'Registering & sending email…' : 'Register & Send Invite →'}
                  </button>
                </div>
              </form>
            </div>,
            document.body,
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
              <CustomSelect
                value={empRoleFilter}
                onChange={setEmpRoleFilter}
                ariaLabel="Filter by role"
                options={[
                  { value: 'all', label: 'All roles' },
                  { value: 'employee', label: 'Employees' },
                  { value: 'admin', label: 'Admins' },
                ]}
              />
              <CustomSelect
                value={empStatusFilter}
                onChange={setEmpStatusFilter}
                ariaLabel="Filter by account status"
                options={[
                  { value: 'all', label: 'All statuses' },
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' },
                ]}
              />
              <span className="page-subtitle" style={{ whiteSpace: 'nowrap', marginLeft: 4 }}>
                {filteredEmployees.length} of {employees.length}
              </span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={exportEmployeesCsv}
                disabled={filteredEmployees.length === 0}
                title="Download formatted Excel (.xlsx)"
              >
                <IconDownload size={14} />
                Excel
              </button>
            </div>
          </div>

          <div className="table-wrap emp-table-enhanced">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Designation</th>
                  <th>Work Email</th>
                  <th>Account</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 28 }}>
                      {employees.length === 0 ? 'No employees registered yet.' : 'No matching employees found.'}
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map(emp => {
                    const isSelf = String(emp._id) === String(user?.id);
                    const isAdminRole = emp.role === 'admin';
                    const tierMeta = getClientHierarchyMeta(emp);
                    const initials = String(emp.name || 'U')
                      .split(/\s+/)
                      .slice(0, 2)
                      .map(w => w[0] || '')
                      .join('')
                      .toUpperCase();
                    return (
                    <tr key={emp._id} className={isAdminRole ? 'emp-row-is-admin' : ''}>
                      <td data-label="Employee">
                        <div className="emp-cell-user">
                          <span className={`emp-avatar-badge${isAdminRole ? ' is-admin' : ''}${emp.active ? ' is-active' : ''}`}>
                            {initials}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div className="emp-name-line">
                              <strong className={isAdminRole ? 'emp-name-admin' : 'emp-name-plain'}>{emp.name}</strong>
                              {isAdminRole && <span className="emp-admin-pill">Admin</span>}
                              {isSelf && <span className="me-tag">You</span>}
                            </div>
                            {(emp.assignedTopic || emp.managerName) && (
                              <div className="emp-sub-meta">
                                {emp.managerName ? `Reports to ${emp.managerName}` : ''}
                                {emp.managerName && emp.assignedTopic ? ' · ' : ''}
                                {emp.assignedTopic || ''}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td data-label="Designation">
                        <span className={`emp-tier-badge tier-${tierMeta.tier}${isAdminRole ? ' is-admin-glow' : ''}`}>
                          <span className="emp-tier-dot" />
                          {tierMeta.label}
                        </span>
                      </td>
                      <td data-label="Work Email">
                        <button
                          type="button"
                          className="emp-email-chip"
                          title="Click to copy work email"
                          onClick={() => {
                            navigator.clipboard?.writeText(emp.email);
                            toast?.success(`Copied ${emp.email}`);
                          }}
                        >
                          <IconMail size={13} />
                          <span>{emp.email}</span>
                        </button>
                      </td>
                      <td data-label="Account">
                        <span className={`badge ${emp.active ? 'completed' : 'missed'}`}>
                          ● {emp.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td data-label="Actions">
                        <div className="emp-row-actions">
                          {!isSelf && (
                            <button
                              type="button"
                              className={`btn btn-sm ${isAdminRole ? 'btn-admin-remove' : 'btn-admin-aurora'}`}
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
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => resetEmployeePassword(emp)}
                            title="Reset & email temporary password"
                          >
                            Reset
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
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="amz-hub-hero">
            <DarkWave />
            <div className="amz-hub-hero-left">
              <div className="amz-hub-badges">
                <span className="amz-hub-badge-main">Eezylife Systems · Content Hub</span>
                <span className="amz-hub-badge-inr">{libStats.total} Videos</span>
              </div>
              <h1>Video Library</h1>
              <p>Manage all published and team-submitted training videos across YouTube, OneDrive &amp; Google Drive.</p>
            </div>
            <div className="amz-hub-hero-actions">
              <button type="button" className="btn btn-sm btn-primary" onClick={() => setSection('create')}>
                <IconUpload size={15} />
                Add training video
              </button>
            </div>
          </div>

          <div className="stat-grid acct-stat-grid" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`stat-card stat-card-btn${libTopic === 'All' && libProvider === 'all' ? ' is-active-stat' : ''}`}
              onClick={() => { setLibTopic('All'); setLibProvider('all'); }}
            >
              <div className="stat-label">Total Videos</div>
              <div className="stat-value">{libStats.total}</div>
            </button>
            <button
              type="button"
              className={`stat-card stat-card-btn${libProvider === 'youtube' ? ' is-active-stat' : ''}`}
              onClick={() => setLibProvider(p => (p === 'youtube' ? 'all' : 'youtube'))}
            >
              <div className="stat-label">YouTube</div>
              <div className="stat-value" style={{ color: '#dc2626' }}>{libStats.youtube}</div>
            </button>
            <button
              type="button"
              className={`stat-card stat-card-btn${libProvider === 'onedrive' ? ' is-active-stat' : ''}`}
              onClick={() => setLibProvider(p => (p === 'onedrive' ? 'all' : 'onedrive'))}
            >
              <div className="stat-label">OneDrive / SharePoint</div>
              <div className="stat-value" style={{ color: '#0078d4' }}>{libStats.onedrive}</div>
            </button>
            <button
              type="button"
              className={`stat-card stat-card-btn${libProvider === 'gdrive' ? ' is-active-stat' : ''}`}
              onClick={() => setLibProvider(p => (p === 'gdrive' ? 'all' : 'gdrive'))}
            >
              <div className="stat-label">Google Drive</div>
              <div className="stat-value" style={{ color: '#059669' }}>{libStats.gdrive}</div>
            </button>
          </div>

          <div className="emp-table-toolbar" style={{ marginBottom: 10 }}>
            <div className="emp-search-box">
              <IconSearch size={15} />
              <input
                type="search"
                placeholder="Search library by title, topic, or creator…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <div className="lib-controls">
              <CustomSelect
                value={libProvider}
                onChange={setLibProvider}
                ariaLabel="Filter by source"
                options={[
                  { value: 'all', label: 'All sources' },
                  { value: 'youtube', label: 'YouTube' },
                  { value: 'gdrive', label: 'Google Drive' },
                  { value: 'onedrive', label: 'OneDrive' },
                ]}
              />
              <CustomSelect
                value={libSort}
                onChange={setLibSort}
                ariaLabel="Sort videos"
                options={[
                  { value: 'newest', label: 'Newest first' },
                  { value: 'due', label: 'Due soonest' },
                  { value: 'points', label: 'Highest points' },
                  { value: 'completed', label: 'Most completed' },
                ]}
              />
            </div>
          </div>

          <div className="chip-row" style={{ marginBottom: 16 }}>
            {libTopics.map(topic => (
              <button
                key={topic}
                type="button"
                className={`chip${libTopic === topic ? ' active' : ''}`}
                onClick={() => setLibTopic(topic)}
              >
                {topic}
                <span className="chip-count">{libTopicCounts[topic]}</span>
              </button>
            ))}
          </div>

          {filteredTrainings.length === 0 ? (
            <div className="empty-state">
              <h3>{trainings.length === 0 ? 'No trainings uploaded yet' : 'No matching videos'}</h3>
              <p>
                {trainings.length === 0
                  ? 'Add your first OneDrive or YouTube training video link.'
                  : 'Try resetting your topic or source filter.'}
              </p>
              {trainings.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => { setLibTopic('All'); setLibProvider('all'); setSearch(''); }}
                  >
                    Reset filters
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="video-grid">
              {filteredTrainings.map(t => {
                const totalAssigned = (t.stats?.completed || 0) + (t.stats?.pending || 0) + (t.stats?.missed || 0);
                const pct = totalAssigned ? Math.round(((t.stats?.completed || 0) / totalAssigned) * 100) : 0;
                const pKey = t.provider || 'onedrive';
                const pLabel = pKey === 'youtube' ? 'YouTube' : pKey === 'gdrive' ? 'Google Drive' : 'OneDrive';
                return (
                  <div key={t._id} className={`video-card lib-admin-card is-provider-${pKey}`}>
                    <Link to={`/watch/${t._id}`} className="video-thumb">
                      {t.thumbnailUrl ? (
                        <img src={t.thumbnailUrl} alt={t.title} loading="lazy" />
                      ) : (
                        <div className={`video-thumb-placeholder is-provider-${pKey}`}>
                          <div className={`play-circle is-provider-${pKey}`}>
                            <IconPlay size={18} />
                          </div>
                          <span className="thumb-topic">{t.topic}</span>
                        </div>
                      )}
                      {t.thumbnailUrl && (
                        <div className="video-hover-play" aria-hidden="true">
                          <span className={`play-circle is-provider-${pKey}`}>
                            <IconPlay size={18} />
                          </span>
                        </div>
                      )}
                      <span className={`thumb-badge-tl is-provider-${pKey}`}>
                        {pLabel}
                      </span>
                    </Link>

                    <div className="lib-admin-body">
                      <Link to={`/watch/${t._id}`} className="video-title">{t.title}</Link>
                      <p className="video-sub">
                        {t.topic} · {new Date(t.scheduledAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                      <p className="video-sub">By {t.createdBy?.name || 'Unknown'}</p>

                      <div className="table-progress" style={{ marginTop: 8 }}>
                        <div className="table-progress-top">
                          <span>{t.stats.completed}/{totalAssigned} completed</span>
                          <strong>{pct}%</strong>
                        </div>
                        <div className="table-progress-track">
                          <div className="table-progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>

                      <div className="lib-admin-actions">
                        <Link to={`/watch/${t._id}`} className={`btn btn-sm btn-provider-${pKey}`} style={{ flex: 1 }}>
                          <IconPlay size={12} />
                          Watch
                        </Link>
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
                );
              })}
            </div>
          )}
        </div>
      )}

      {section === 'create' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="amz-hub-hero">
            <DarkWave />
            <div className="amz-hub-hero-left">
              <div className="amz-hub-badges">
                <span className="amz-hub-badge-main">Eezylife Systems · Publish Session</span>
                <span className="amz-hub-badge-inr">Auto-Thumbnail &amp; Sync</span>
              </div>
              <h1>Add Training Video</h1>
              <p>
                Publish a YouTube, OneDrive, or Google Drive training video and assign it automatically to active employees.
              </p>
            </div>
            <div className="amz-hub-hero-actions">
              <button type="button" className="btn btn-sm aa-hero-btn" onClick={() => setSection('library')}>
                &larr; Back to library
              </button>
            </div>
          </div>

          <div className="submit-split">
            <form className="panel form-grid create-form" onSubmit={addTraining}>
              <div className="form-section">
                <div className="form-section-head">
                  <span className="step-num">1</span>
                  <div>
                    <h3>Video Source & Thumbnail</h3>
                    <p>Paste a YouTube (Unlisted) or OneDrive / SharePoint link.</p>
                  </div>
                </div>

                <div className="field">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <label htmlFor="tr-url" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      Video link or iframe code
                      <VideoLinkHelp />
                    </label>
                    {parsedAdminVideo.valid ? (
                      <span className={`badge ${parsedAdminVideo.provider}`}>
                        {parsedAdminVideo.providerLabel} detected · Ready
                      </span>
                    ) : trForm.embedUrl.trim() ? (
                      <span className="badge missed">Paste a valid YouTube, Google Drive, or OneDrive link</span>
                    ) : null}
                  </div>
                  <input
                    id="tr-url"
                    required
                    placeholder="https://youtu.be/... or https://drive.google.com/... or https://...sharepoint.com/... or <iframe>...</iframe>"
                    value={trForm.embedUrl}
                    onChange={e => setTrForm({ ...trForm, embedUrl: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="tr-thumb">Thumbnail (auto-generated from link, or upload to replace)</label>
                  <label htmlFor="tr-thumb" className="upload-dropzone">
                    <IconUpload size={18} />
                    <div>
                      <strong>{trForm.thumbnailData ? 'Custom thumbnail active — click to replace' : 'Upload custom thumbnail (optional)'}</strong>
                      <span>
                        {trForm.thumbnailData
                          ? 'Your uploaded image overrides the automatic thumbnail'
                          : 'An automatic thumbnail is created when empty · Upload PNG/JPG/WebP (max 2 MB) to replace'}
                      </span>
                    </div>
                    <input
                      id="tr-thumb"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={e => handleThumbFile(e.target.files?.[0], data => setTrForm(f => ({ ...f, thumbnailData: data })))}
                    />
                  </label>
                  {(trForm.thumbnailData || (!trRemoteThumbError && (trMeta.thumbnailUrl || parsedAdminVideo.remoteThumbnailUrl)) || adminAutoThumb) && (
                    <div className="thumb-auto-strip">
                      <img
                        src={trForm.thumbnailData || (!trRemoteThumbError && (trMeta.thumbnailUrl || parsedAdminVideo.remoteThumbnailUrl)) || adminAutoThumb}
                        alt="Active thumbnail"
                        className="thumb-auto-mini"
                        onError={() => setTrRemoteThumbError(true)}
                      />
                      <div className="thumb-auto-info">
                        <strong>{trForm.thumbnailData ? 'Custom uploaded thumbnail' : 'Auto-generated thumbnail'}</strong>
                        <span>
                          {trForm.thumbnailData
                            ? 'Replacing the automatic thumbnail for this training.'
                            : 'Generated automatically from your link & title. Upload above to replace.'}
                        </span>
                      </div>
                      {trForm.thumbnailData && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setTrForm(f => ({ ...f, thumbnailData: '' }))}
                        >
                          Use auto
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="form-section">
                <div className="form-section-head">
                  <span className="step-num">2</span>
                  <div>
                    <h3>Training Details & Schedule</h3>
                    <p>Set title, topic, and training schedule.</p>
                  </div>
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
                    placeholder="Briefly describe what employees should learn from this session."
                    value={trForm.description}
                    onChange={e => setTrForm({ ...trForm, description: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="tr-date">Training date & time (1st–15th guideline)</label>
                  <input
                    id="tr-date"
                    type="datetime-local"
                    required
                    value={trForm.scheduledAt}
                    onChange={e => setTrForm({ ...trForm, scheduledAt: e.target.value })}
                  />
                  <div className="quick-date-row">
                    {[
                      { day: 1, label: '1st' },
                      { day: 5, label: '5th' },
                      { day: 10, label: '10th' },
                      { day: 15, label: '15th' },
                    ].map(({ day, label }) => (
                      <button
                        key={day}
                        type="button"
                        className="quick-date-btn"
                        onClick={() => {
                          const d = new Date();
                          if (d.getDate() > day) d.setMonth(d.getMonth() + 1, day);
                          else d.setDate(day);
                          d.setHours(10, 0, 0, 0);
                          const pad = n => String(n).padStart(2, '0');
                          setTrForm(f => ({
                            ...f,
                            scheduledAt: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`,
                          }));
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {trDateInvalid && (
                    <span style={{ color: 'var(--amber)', fontSize: 12 }}>
                      Reminder: Trainings should normally be between the 1st and 15th (still allowed).
                    </span>
                  )}
                </div>
              </div>

              <div className="create-actions">
                <button type="button" className="btn" onClick={() => setSection('library')}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-brand">
                  <IconUpload size={15} />
                  Publish & assign to employees
                </button>
              </div>
            </form>

            <TrainingPreviewCard
              parsed={parsedAdminVideo}
              title={trForm.title || trMeta.title}
              topic={trForm.topic}
              authorName={user?.name || 'You'}
              scheduledAt={trForm.scheduledAt}
              customThumbnail={trForm.thumbnailData}
              remoteThumbnail={trMeta.thumbnailUrl || parsedAdminVideo.remoteThumbnailUrl}
              autoThumbnail={adminAutoThumb}
              onRemoteThumbnailError={() => setTrRemoteThumbError(true)}
              summaryRows={[
                { label: 'Assigns to', value: `${employees.filter(e => e.role === 'employee' && e.active).length} active employees` },
                { label: 'Auto reminder', value: '3 days before date' },
              ]}
            />
          </div>
        </div>
      )}

      {visitedSections.has('accounts') && (
        <div style={{ display: section === 'accounts' ? 'block' : 'none' }}>
          <AccountManagers employees={employees} onReload={() => loadAll(month)} />
        </div>
      )}
      {visitedSections.has('meetings') && (
        <div style={{ display: section === 'meetings' ? 'block' : 'none' }}>
          <BrandMeetings user={user} employees={employees} isAdmin />
        </div>
      )}
      {visitedSections.has('amazon') && (
        <div style={{ display: section === 'amazon' ? 'block' : 'none' }}>
          <AmazonSellerHub user={user} employees={employees} isAdmin isVisible={section === 'amazon'} />
        </div>
      )}
      {visitedSections.has('accountAudit') && (
        <div style={{ display: section === 'accountAudit' ? 'block' : 'none' }}>
          <AccountAudit user={user} employees={employees} isAdmin isVisible={section === 'accountAudit'} />
        </div>
      )}
      {visitedSections.has('audit') && (
        <div style={{ display: section === 'audit' ? 'block' : 'none' }}>
          <AuditLogs search={search} />
        </div>
      )}

      {editingEmp && createPortal(
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !editSaving) setEditingEmp(null); }}>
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
                  <label htmlFor="edit-email">Work email</label>
                  <input
                    id="edit-email"
                    type="email"
                    required
                    value={editingEmp.email}
                    onChange={e => setEditingEmp({ ...editingEmp, email: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label>Designation (sets hierarchy order)</label>
                  <CustomSelect
                    value={editCustomDesig ? '__custom__' : (editingEmp.designation || '')}
                    placeholder="Select role…"
                    ariaLabel="Edit designation"
                    onChange={val => {
                      if (val === '__custom__') {
                        setEditCustomDesig(true);
                      } else {
                        setEditCustomDesig(false);
                        setEditingEmp({ ...editingEmp, designation: val });
                      }
                    }}
                    options={[
                      ...DESIGNATION_PRESETS.map(d => ({ value: d, label: d })),
                      { value: '__custom__', label: 'Custom role…' },
                    ]}
                  />
                  {editCustomDesig && (
                    <input
                      id="edit-desig"
                      style={{ marginTop: 6 }}
                      placeholder="Type custom role title…"
                      value={editingEmp.designation}
                      onChange={e => setEditingEmp({ ...editingEmp, designation: e.target.value })}
                    />
                  )}
                </div>
                <div className="field">
                  <label>Account role</label>
                  <CustomSelect
                    value={editingEmp.role}
                    disabled={String(editingEmp._id) === String(user?.id)}
                    onChange={val => setEditingEmp({ ...editingEmp, role: val })}
                    ariaLabel="Account role"
                    options={[
                      { value: 'employee', label: 'Employee' },
                      { value: 'admin', label: 'Admin' },
                    ]}
                  />
                </div>
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="edit-manager">Reports to (TL / Manager)</label>
                  <input
                    id="edit-manager"
                    placeholder="Optional reporting TL name"
                    value={editingEmp.managerName}
                    onChange={e => setEditingEmp({ ...editingEmp, managerName: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="edit-topic">Assigned training topic</label>
                  <input
                    id="edit-topic"
                    value={editingEmp.assignedTopic}
                    onChange={e => setEditingEmp({ ...editingEmp, assignedTopic: e.target.value })}
                  />
                </div>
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
              {editEmpError && (
                <Alert type="error" onClose={() => setEditEmpError('')}>{editEmpError}</Alert>
              )}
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
        </div>,
        document.body
      )}

      {editingTr && createPortal(
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !editTrSaving) setEditingTr(null); }}>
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
                <label htmlFor="etr-url" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  Video link (YouTube or OneDrive)
                  <VideoLinkHelp />
                </label>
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
              <div className="field">
                <label htmlFor="etr-date">Training date & time</label>
                <input
                  id="etr-date"
                  type="datetime-local"
                  value={editingTr.scheduledAt}
                  onChange={e => setEditingTr({ ...editingTr, scheduledAt: e.target.value })}
                />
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
        </div>,
        document.body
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
