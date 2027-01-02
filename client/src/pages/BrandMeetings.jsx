import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import api, { getCached, setCached } from '../api.js';
import { useToast } from '../components/Toast.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import CustomSelect from '../components/CustomSelect.jsx';
import { DarkWave } from '../components/WaveGrid.jsx';
import { exportStyledTableWorkbook } from '../utils/excelExport.js';
import {
  IconCalendar,
  IconCheckCircle,
  IconClock,
  IconDownload,
  IconEdit,
  IconMail,
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from '../components/Icons.jsx';

const STATUS_META = {
  scheduled: { label: 'Scheduled', cls: 'pending' },
  completed: { label: 'Done', cls: 'completed' },
  rescheduled: { label: 'Rescheduled', cls: 'info' },
  missed: { label: 'Not Done', cls: 'missed' },
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function initials(name = '') {
  return (name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() || '')
    .join('');
}

function getRoleTheme(designation = '') {
  const d = String(designation || '').trim().toLowerCase();
  if (!d) return { badge: 'role-badge-default', avatar: '' };
  if (d.includes('trainee') || d.includes('intern')) {
    return { badge: 'role-badge-trainee', avatar: 'role-avatar-trainee' };
  }
  if (d.includes('senior') || d.includes('sr.') || d.includes('sr ') || d.includes('lead') || d.includes('tl') || d.includes('manager')) {
    return { badge: 'role-badge-senior', avatar: 'role-avatar-senior' };
  }
  if (d.includes('executive') || d.includes('excutive') || d.includes('exicutive') || d.includes('commerce')) {
    return { badge: 'role-badge-exec', avatar: 'role-avatar-exec' };
  }
  return { badge: 'role-badge-default', avatar: '' };
}

function dateKey(dateVal) {
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function toLocalInput(dateVal) {
  const d = dateVal ? new Date(dateVal) : new Date(Date.now() + 24 * 60 * 60 * 1000);
  if (Number.isNaN(d.getTime())) return '';
  if (!dateVal) d.setHours(11, 0, 0, 0);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function relativeInfo(dateStr, status, remarkStatus) {
  if (remarkStatus === 'done' || status === 'completed') {
    return { text: 'Done', cls: 'completed', bucket: 'completed' };
  }
  if (remarkStatus === 'not_done' || status === 'missed') {
    return { text: 'Not Done', cls: 'missed', bucket: 'urgent' };
  }
  const target = new Date(dateStr);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  const dayDiff = Math.round((startTarget - startToday) / 86400000);

  if (target.getTime() < now.getTime()) {
    return {
      text: dayDiff < 0 ? `${Math.abs(dayDiff)}d overdue` : 'Due earlier today',
      cls: 'missed',
      bucket: 'urgent',
    };
  }
  if (dayDiff === 0) return { text: 'Today', cls: 'pending', bucket: 'urgent' };
  if (dayDiff === 1) return { text: 'Tomorrow', cls: 'pending', bucket: 'week' };
  if (dayDiff <= 7) return { text: `In ${dayDiff}d`, cls: 'info', bucket: 'week' };
  return { text: `In ${dayDiff}d`, cls: 'acct-other', bucket: 'upcoming' };
}

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatTime(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function makeEmptyForm(defaultOwnerId = '', presetDate = null) {
  return {
    brandName: '',
    ownerId: defaultOwnerId,
    secondaryEmail: '',
    frequency: 'weekly',
    meetingDate: toLocalInput(presetDate),
    status: 'scheduled',
    meetingLink: '',
    agenda: '',
    notes: '',
    actionItems: [],
  };
}

function presetDateValue(kind) {
  const d = new Date();
  if (kind === 'today') {
    d.setHours(16, 0, 0, 0);
  } else if (kind === 'tomorrow') {
    d.setDate(d.getDate() + 1);
    d.setHours(11, 0, 0, 0);
  } else if (kind === 'nextMonday') {
    const day = d.getDay();
    const offset = day === 0 ? 1 : (8 - day);
    d.setDate(d.getDate() + offset);
    d.setHours(11, 0, 0, 0);
  } else if (kind === 'nextWeek') {
    d.setDate(d.getDate() + 7);
    d.setHours(11, 0, 0, 0);
  } else if (kind === 'nextMonth') {
    d.setMonth(d.getMonth() + 1);
    d.setHours(11, 0, 0, 0);
  }
  return toLocalInput(d);
}

function applyClockTime(localStr, hours, mins) {
  const d = localStr ? new Date(localStr) : new Date(Date.now() + 24 * 60 * 60 * 1000);
  if (Number.isNaN(d.getTime())) return '';
  d.setHours(hours, mins, 0, 0);
  return toLocalInput(d);
}

function getReminderPreviewDates(localStr) {
  if (!localStr) return null;
  const d = new Date(localStr);
  if (Number.isNaN(d.getTime())) return null;
  const prev = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
  const dayLabel = prev.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });
  return { dayLabel };
}

const AGENDA_TEMPLATES = [
  {
    key: 'weekly_sync',
    label: 'Weekly Sync',
    agenda: 'Weekly marketplace sales, Buy Box health, ACoS & pending actions',
    items: ['Review last 7-day sales & Buy Box share', 'Check Sponsored Ads spend & ACoS', 'Audit OOS / low-stock SKUs', 'Confirm next week priorities'],
  },
  {
    key: 'ads_roas',
    label: 'Ads & ROAS',
    agenda: 'Campaign ROAS, keyword bids, search term harvesting & negative keywords',
    items: ['Review top spending campaigns & ACoS', 'Add non-converting terms to negative list', 'Scale winning Exact keywords', 'Approve weekly ad budget'],
  },
  {
    key: 'qcom_stock',
    label: 'Quick Comm Stock',
    agenda: 'Blinkit / Zepto / Instamart dark-store fill rate & PO replenishment',
    items: ['Check dark-store availability & OOS SKUs', 'Review PO dispatch & fill-rate %', 'Plan visibility / top-banner promo slots'],
  },
  {
    key: 'monthly_qbr',
    label: 'Monthly QBR',
    agenda: 'Monthly revenue growth, settlement payout, catalog LQI & next-month roadmap',
    items: ['Present monthly GMV & net settlement', 'Review LQI / A+ / Storefront upgrades', 'Finalize next month launch & promo calendar'],
  },
];

export default function BrandMeetings({ user, employees = [], isAdmin = false }) {
  const toast = useToast();
  const [meetings, setMeetings] = useState(() => getCached('meetings:list', []));
  const [loading, setLoading] = useState(() => getCached('meetings:list', []).length === 0);
  const [viewMode, setViewMode] = useState('board'); // board | calendar | table
  const [search, setSearch] = useState('');
  const [freqFilter, setFreqFilter] = useState('all'); // all | weekly | monthly
  const [statusFilter, setStatusFilter] = useState('all'); // all | scheduled | completed | rescheduled | missed
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [expandedIds, setExpandedIds] = useState({});
  const [remindBusyId, setRemindBusyId] = useState('');

  const [calCursor, setCalCursor] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState(() => dateKey(new Date()));

  // Admin create / edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => makeEmptyForm(user?.id || ''));
  const [newItemText, setNewItemText] = useState('');
  const [saving, setSaving] = useState(false);

  // Employee / Admin remark modal (Done / Not Done + Reason)
  const [remarkTarget, setRemarkTarget] = useState(null);
  const [remarkChoice, setRemarkChoice] = useState('done');
  const [remarkText, setRemarkText] = useState('');
  const [remarkSaving, setRemarkSaving] = useState(false);

  const [confirmDel, setConfirmDel] = useState(null);
  const [delBusy, setDelBusy] = useState(false);
  const [followUpPrompt, setFollowUpPrompt] = useState(null);

  useEffect(() => {
    setCached('meetings:list', meetings);
  }, [meetings]);

  async function loadMeetings(silent = false) {
    if (!silent && meetings.length === 0) setLoading(true);
    try {
      const { data } = await api.get('/meetings');
      const list = Array.isArray(data) ? data : [];
      setMeetings(list);
      setCached('meetings:list', list);
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not load brand meetings.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMeetings();
  }, []);

  useEffect(() => {
    if (!modalOpen && !remarkTarget) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = e => {
      if (e.key === 'Escape' && !saving && !remarkSaving) {
        setModalOpen(false);
        setRemarkTarget(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [modalOpen, remarkTarget, saving, remarkSaving]);

  const { brandSuggestions, brandOwnerMap } = useMemo(() => {
    const set = new Set();
    const ownerLookup = new Map();
    for (const emp of employees) {
      for (const acct of emp.managedAccounts || []) {
        const bn = acct.accountName?.trim();
        if (bn) {
          set.add(bn);
          if (!ownerLookup.has(bn.toLowerCase())) ownerLookup.set(bn.toLowerCase(), emp._id);
        }
      }
    }
    for (const m of meetings) {
      const bn = m.brandName?.trim();
      if (bn) {
        set.add(bn);
        if (m.owner?._id && !ownerLookup.has(bn.toLowerCase())) ownerLookup.set(bn.toLowerCase(), m.owner._id);
      }
    }
    return {
      brandSuggestions: Array.from(set).sort((a, b) => a.localeCompare(b)).slice(0, 14),
      brandOwnerMap: ownerLookup,
    };
  }, [meetings, employees]);

  const stats = useMemo(() => {
    const total = meetings.length;
    const weekly = meetings.filter(m => m.frequency === 'weekly').length;
    const monthly = meetings.filter(m => m.frequency === 'monthly').length;
    const completed = meetings.filter(m => m.remarkStatus === 'done' || m.status === 'completed').length;
    const notDone = meetings.filter(m => m.remarkStatus === 'not_done' || m.status === 'missed').length;
    const pct = total ? Math.round((completed / total) * 100) : 0;
    return { total, weekly, monthly, completed, notDone, pct };
  }, [meetings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return meetings.filter(m => {
      if (freqFilter !== 'all' && m.frequency !== freqFilter) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (isAdmin && ownerFilter !== 'all' && String(m.owner?._id) !== ownerFilter) return false;
      if (!q) return true;
      return (
        m.brandName?.toLowerCase().includes(q) ||
        m.owner?.name?.toLowerCase().includes(q) ||
        m.agenda?.toLowerCase().includes(q) ||
        m.notes?.toLowerCase().includes(q) ||
        m.remarkReason?.toLowerCase().includes(q) ||
        (m.actionItems || []).some(ai => ai.text?.toLowerCase().includes(q))
      );
    });
  }, [meetings, search, freqFilter, statusFilter, isAdmin, ownerFilter]);

  const lanes = useMemo(() => {
    const urgent = [];
    const week = [];
    const upcoming = [];
    const completed = [];
    for (const m of filtered) {
      const b = relativeInfo(m.meetingDate, m.status, m.remarkStatus).bucket;
      if (b === 'urgent') urgent.push(m);
      else if (b === 'week') week.push(m);
      else if (b === 'completed') completed.push(m);
      else upcoming.push(m);
    }
    return { urgent, week, upcoming, completed };
  }, [filtered]);

  const todayMeetings = useMemo(() => {
    const todayK = dateKey(new Date());
    return meetings
      .filter(m => dateKey(m.meetingDate) === todayK && m.remarkStatus !== 'done' && m.status !== 'completed')
      .sort((a, b) => new Date(a.meetingDate).getTime() - new Date(b.meetingDate).getTime());
  }, [meetings]);

  const spotlight = useMemo(() => {
    if (todayMeetings.length > 0) return todayMeetings;
    const candidates = meetings
      .filter(m => m.remarkStatus !== 'done' && m.status !== 'completed')
      .sort((a, b) => new Date(a.meetingDate).getTime() - new Date(b.meetingDate).getTime());
    return candidates[0] ? [candidates[0]] : [];
  }, [meetings, todayMeetings]);

  const calendarCells = useMemo(() => {
    const year = calCursor.getFullYear();
    const month = calCursor.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevDays = new Date(year, month, 0).getDate();

    const byDay = new Map();
    for (const m of filtered) {
      const k = dateKey(m.meetingDate);
      if (!k) continue;
      if (!byDay.has(k)) byDay.set(k, []);
      byDay.get(k).push(m);
    }

    const cells = [];
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevDays - i);
      const k = dateKey(d);
      cells.push({ date: d, key: k, inMonth: false, items: byDay.get(k) || [] });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      const k = dateKey(d);
      cells.push({ date: d, key: k, inMonth: true, items: byDay.get(k) || [] });
    }
    while (cells.length < 42) {
      const idx = cells.length - firstDay - daysInMonth + 1;
      const d = new Date(year, month + 1, idx);
      const k = dateKey(d);
      cells.push({ date: d, key: k, inMonth: false, items: byDay.get(k) || [] });
    }
    return { cells, byDay };
  }, [calCursor, filtered]);

  const selectedDayMeetings = useMemo(
    () => (calendarCells.byDay.get(selectedDay) || []).slice().sort((a, b) => new Date(a.meetingDate) - new Date(b.meetingDate)),
    [calendarCells.byDay, selectedDay]
  );

  const monthSummary = useMemo(() => {
    const y = calCursor.getFullYear();
    const mo = calCursor.getMonth();
    let total = 0;
    let weekly = 0;
    let monthly = 0;
    let done = 0;
    let notDone = 0;
    for (const m of filtered) {
      const d = new Date(m.meetingDate);
      if (d.getFullYear() !== y || d.getMonth() !== mo) continue;
      total += 1;
      if (m.frequency === 'monthly') monthly += 1;
      else weekly += 1;
      if (m.remarkStatus === 'done' || m.status === 'completed') done += 1;
      if (m.remarkStatus === 'not_done' || m.status === 'missed') notDone += 1;
    }
    return { total, weekly, monthly, done, notDone };
  }, [calCursor, filtered]);

  const nextScheduledDay = useMemo(() => {
    const todayK = dateKey(new Date());
    const keys = Array.from(calendarCells.byDay.keys()).sort();
    return keys.find(k => k >= todayK) || keys[0] || '';
  }, [calendarCells.byDay]);

  function openCreate(presetDate = null) {
    if (!isAdmin) return;
    setEditing(null);
    setNewItemText('');
    setForm(makeEmptyForm(employees[0]?._id || user?.id || '', presetDate));
    setModalOpen(true);
  }

  function openEdit(m) {
    if (!isAdmin) return;
    setEditing(m);
    setNewItemText('');
    setForm({
      brandName: m.brandName || '',
      ownerId: m.owner?._id || '',
      secondaryEmail: m.secondaryEmail || '',
      frequency: m.frequency || 'weekly',
      meetingDate: toLocalInput(m.meetingDate),
      status: m.status || 'scheduled',
      meetingLink: m.meetingLink || '',
      agenda: m.agenda || '',
      notes: m.notes || '',
      actionItems: (m.actionItems || []).map(a => ({ text: a.text, done: !!a.done })),
    });
    setModalOpen(true);
  }

  function openRemark(m, choice = 'done') {
    setRemarkTarget(m);
    setRemarkChoice(choice);
    setRemarkText(m.remarkReason || '');
  }

  async function submitRemark(e) {
    e.preventDefault();
    if (!remarkTarget) return;
    const cleanReason = remarkText.trim();
    if (remarkChoice === 'not_done' && !cleanReason) {
      toast?.warning('Please enter a reason why this meeting was not done.');
      return;
    }
    setRemarkSaving(true);
    try {
      await api.patch(`/meetings/${remarkTarget._id}/remark`, {
        remarkStatus: remarkChoice,
        remarkReason: cleanReason,
      });
      toast?.success(
        remarkChoice === 'done'
          ? `Marked "${remarkTarget.brandName}" as Done.`
          : `Submitted "Not Done" remark for "${remarkTarget.brandName}".`
      );
      setRemarkTarget(null);
      await loadMeetings();
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not submit remark.');
    } finally {
      setRemarkSaving(false);
    }
  }

  async function sendManualReminder(m) {
    if (!isAdmin) return;
    setRemindBusyId(m._id);
    try {
      const { data } = await api.post(`/meetings/${m._id}/remind`);
      toast?.success(`Reminder sent to ${data.sentTo || m.owner?.email || 'registered email'}.`);
      await loadMeetings();
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not send reminder email.');
    } finally {
      setRemindBusyId('');
    }
  }

  function addDraftActionItem() {
    const clean = newItemText.trim();
    if (!clean) return;
    setForm(f => ({
      ...f,
      actionItems: [...(f.actionItems || []), { text: clean, done: false }],
    }));
    setNewItemText('');
  }

  function removeDraftActionItem(idx) {
    setForm(f => ({
      ...f,
      actionItems: (f.actionItems || []).filter((_, i) => i !== idx),
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!isAdmin) return;
    if (!form.brandName.trim()) {
      toast?.warning('Please enter the brand / account name.');
      return;
    }
    if (!form.meetingDate) {
      toast?.warning('Please select a meeting date and time.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        brandName: form.brandName.trim(),
        frequency: form.frequency,
        meetingDate: new Date(form.meetingDate).toISOString(),
        status: form.status,
        meetingLink: form.meetingLink.trim(),
        secondaryEmail: form.secondaryEmail.trim().toLowerCase(),
        agenda: form.agenda.trim(),
        notes: form.notes.trim(),
        actionItems: (form.actionItems || []).filter(i => i.text.trim()),
        ...(form.ownerId ? { ownerId: form.ownerId } : {}),
      };
      if (editing) {
        await api.patch(`/meetings/${editing._id}`, payload);
        toast?.success(`Updated meeting for "${payload.brandName}".`);
      } else {
        await api.post('/meetings', payload);
        toast?.success(`Scheduled ${payload.frequency} meeting for "${payload.brandName}".`);
      }
      setModalOpen(false);
      await loadMeetings();
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not save meeting.');
    } finally {
      setSaving(false);
    }
  }

  async function quickStatus(m, status) {
    if (!isAdmin) return;
    try {
      await api.patch(`/meetings/${m._id}`, { status });
      if (status === 'completed') {
        toast?.success(`Marked "${m.brandName}" as Done.`);
        setFollowUpPrompt(m);
      } else {
        toast?.info(`Updated "${m.brandName}" to ${STATUS_META[status]?.label || status}.`);
      }
      await loadMeetings();
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not update meeting status.');
    }
  }

  async function snoozeMeeting(m, days) {
    if (!isAdmin) return;
    const base = new Date(m.meetingDate);
    const next = Number.isNaN(base.getTime()) ? new Date() : base;
    const anchor = next.getTime() < Date.now() ? new Date() : next;
    anchor.setDate(anchor.getDate() + days);
    anchor.setHours(next.getHours() || 11, next.getMinutes() || 0, 0, 0);
    try {
      await api.patch(`/meetings/${m._id}`, {
        meetingDate: anchor.toISOString(),
        status: 'rescheduled',
      });
      toast?.success(`Moved "${m.brandName}" forward by ${days} day${days === 1 ? '' : 's'}.`);
      await loadMeetings();
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not reschedule meeting.');
    }
  }

  async function scheduleNextOccurrence(m) {
    if (!isAdmin) return;
    const days = m.frequency === 'monthly' ? 30 : 7;
    const base = new Date(m.meetingDate);
    const next = Number.isNaN(base.getTime()) ? new Date() : base;
    next.setDate(next.getDate() + days);
    try {
      await api.post('/meetings', {
        brandName: m.brandName,
        ownerId: m.owner?._id,
        frequency: m.frequency,
        meetingDate: next.toISOString(),
        status: 'scheduled',
        meetingLink: m.meetingLink || '',
        agenda: m.agenda || '',
        notes: '',
        actionItems: (m.actionItems || []).map(a => ({ text: a.text, done: false })),
      });
      toast?.success(`Scheduled next ${m.frequency} meeting for "${m.brandName}".`);
      setFollowUpPrompt(null);
      await loadMeetings();
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not schedule next meeting.');
    }
  }

  async function toggleActionItem(m, idx) {
    if (!isAdmin) return;
    const nextItems = (m.actionItems || []).map((item, i) =>
      i === idx ? { text: item.text, done: !item.done } : { text: item.text, done: !!item.done }
    );
    setMeetings(prev => prev.map(row => (row._id === m._id ? { ...row, actionItems: nextItems } : row)));
    try {
      await api.patch(`/meetings/${m._id}`, { actionItems: nextItems });
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not update checklist item.');
      await loadMeetings();
    }
  }

  async function handleConfirmDelete() {
    if (!confirmDel || !isAdmin) return;
    setDelBusy(true);
    try {
      await api.delete(`/meetings/${confirmDel._id}`);
      toast?.success(`Deleted meeting for "${confirmDel.brandName}".`);
      setConfirmDel(null);
      await loadMeetings();
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not delete meeting.');
    } finally {
      setDelBusy(false);
    }
  }

  function exportCsv() {
    if (!filtered.length) {
      toast?.warning('No meetings to export.');
      return;
    }
    const columns = [
      { header: 'Brand Name', width: 24, bold: true },
      { header: 'Account Manager', width: 22 },
      { header: 'Frequency', width: 13, align: 'center' },
      { header: 'Meeting Date', width: 22 },
      { header: 'Remark Status', width: 15, statusBadge: true },
      { header: 'Remark / Reason', width: 32 },
      { header: 'Reminder Sent At', width: 22 },
      { header: 'Agenda', width: 34 },
      { header: 'Notes', width: 34 },
    ];
    const rows = filtered.map(m => [
      m.brandName || '',
      m.owner?.name || '',
      m.frequency || '',
      m.meetingDate ? new Date(m.meetingDate).toLocaleString() : '',
      m.remarkStatus === 'done' ? 'Done' : m.remarkStatus === 'not_done' ? 'Not Done' : 'Pending',
      m.remarkReason || '',
      m.reminderSentAt ? new Date(m.reminderSentAt).toLocaleString() : '',
      m.agenda || '',
      m.notes || '',
    ]);
    exportStyledTableWorkbook({
      filename: 'brand-meetings.xlsx',
      sheetName: 'Brand Meetings',
      title: 'EEZYLIFE SYSTEMS · BRAND MEETINGS SCHEDULE & REMARKS',
      subtitle: `Exported: ${new Date().toLocaleString('en-IN')}  |  Meetings: ${rows.length}`,
      columns,
      rows,
    });
    toast?.success('Downloaded brand-meetings.xlsx');
  }

  function renderRemarkBox(m) {
    if (m.remarkStatus === 'done') {
      return (
        <div className="mtg-remark-box is-done">
          <div className="mtg-remark-head">
            <span className="badge completed">Remark: Done</span>
            {m.remarkUpdatedAt && (
              <span>{new Date(m.remarkUpdatedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
            )}
          </div>
          {m.remarkReason && <div className="mtg-remark-text">{m.remarkReason}</div>}
        </div>
      );
    }
    if (m.remarkStatus === 'not_done') {
      return (
        <div className="mtg-remark-box is-not-done">
          <div className="mtg-remark-head">
            <span className="badge missed">Remark: Not Done</span>
            {m.remarkUpdatedAt && (
              <span>{new Date(m.remarkUpdatedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
            )}
          </div>
          <div className="mtg-remark-text"><strong>Reason:</strong> {m.remarkReason || 'No reason provided'}</div>
        </div>
      );
    }
    return null;
  }

  function renderMeetingCard(m) {
    const ownerTheme = getRoleTheme(m.owner?.designation);
    const rel = relativeInfo(m.meetingDate, m.status, m.remarkStatus);
    const items = m.actionItems || [];
    const doneCount = items.filter(i => i.done).length;
    const progressPct = items.length ? Math.round((doneCount / items.length) * 100) : 0;
    const isExpanded = !!expandedIds[m._id];

    return (
      <article key={m._id} className={`mtg-card is-${m.frequency} is-status-${m.status}`}>
        <div className="mtg-card-accent" />
        <div className="mtg-card-inner">
          <div className="mtg-card-top">
            <div className="mtg-badges">
              <span className="badge acct-name-pill">{m.brandName}</span>
              <span className={`badge ${m.frequency === 'monthly' ? 'role-badge-senior' : 'acct-ecom'}`}>
                {m.frequency === 'monthly' ? 'Monthly' : 'Weekly'}
              </span>
              <span className={`badge ${rel.cls}`}>{rel.text}</span>
            </div>
            {isAdmin ? (
              <select
                className={`mtg-status-select is-${m.status}`}
                value={m.status}
                onChange={e => quickStatus(m, e.target.value)}
                aria-label={`Status for ${m.brandName}`}
              >
                <option value="scheduled">Scheduled</option>
                <option value="completed">Done</option>
                <option value="rescheduled">Rescheduled</option>
                <option value="missed">Not Done</option>
              </select>
            ) : (
              <span className={`badge ${STATUS_META[m.status]?.cls || 'pending'}`}>
                {STATUS_META[m.status]?.label || 'Scheduled'}
              </span>
            )}
          </div>

          <div className="mtg-meta-row">
            <div className="emp-cell-user">
              <span className={`emp-avatar ${ownerTheme.avatar}`}>
                {initials(m.owner?.name)}
              </span>
              <div>
                <strong style={{ fontSize: 13.5, color: 'var(--navy)' }}>{m.owner?.name || 'Unknown'}</strong>
                {m.owner?.designation && (
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{m.owner.designation}</div>
                )}
              </div>
            </div>
            <div className="meeting-date-chip">
              <IconCalendar size={13} />
              <span>{formatDateTime(m.meetingDate)}</span>
            </div>
          </div>

          {/* Email Reminder status pill */}
          <div className="mtg-reminder-meta">
            <IconMail size={12} />
            <span>
              Auto 2× day-before: {m.dayBeforeSlot1SentAt ? '✓ 9 AM' : '9 AM'} · {m.dayBeforeSlot2SentAt ? '✓ 6 PM' : '6 PM'}
              {m.reminderSentAt
                ? ` · Last sent ${new Date(m.reminderSentAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}${m.reminderCount > 1 ? ` (${m.reminderCount}×)` : ''}`
                : ''}
            </span>
          </div>

          {renderRemarkBox(m)}

          {items.length > 0 && (
            <div className="mtg-checklist">
              <div className="mtg-checklist-head">
                <span>Agenda Checklist</span>
                <strong>{doneCount}/{items.length} ({progressPct}%)</strong>
              </div>
              <div className="mtg-progress-track">
                <div className="mtg-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
              <div className="mtg-checklist-items">
                {(isExpanded ? items : items.slice(0, 3)).map((item, idx) => (
                  <label key={`${m._id}-item-${idx}`} className={`mtg-check-row${item.done ? ' is-done' : ''}`}>
                    <input
                      type="checkbox"
                      checked={!!item.done}
                      disabled={!isAdmin}
                      onChange={() => toggleActionItem(m, idx)}
                    />
                    <span>{item.text}</span>
                  </label>
                ))}
                {items.length > 3 && (
                  <button
                    type="button"
                    className="mtg-expand-btn"
                    onClick={() => setExpandedIds(p => ({ ...p, [m._id]: !p[m._id] }))}
                  >
                    {isExpanded ? 'Show fewer items' : `+${items.length - 3} more items`}
                  </button>
                )}
              </div>
            </div>
          )}

          {(m.agenda || m.notes) && (
            <div className="meeting-body-copy">
              {m.agenda && <div><span className="meeting-label">Agenda:</span> {m.agenda}</div>}
              {m.notes && <div><span className="meeting-label">Notes:</span> {m.notes}</div>}
            </div>
          )}

          <div className="mtg-card-foot">
            <div className="mtg-quick-actions">
              {isAdmin ? (
                <>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={remindBusyId === m._id}
                    onClick={() => sendManualReminder(m)}
                    title={`Email reminder to ${m.owner?.email || 'employee'}`}
                  >
                    <IconMail size={13} />
                    {remindBusyId === m._id ? 'Sending…' : 'Remind'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => snoozeMeeting(m, m.frequency === 'monthly' ? 7 : 1)}
                    title={m.frequency === 'monthly' ? 'Reschedule +7 days' : 'Snooze +1 day'}
                  >
                    <IconClock size={13} />
                    {m.frequency === 'monthly' ? '+7d' : '+1d'}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-sm btn-live"
                    onClick={() => openRemark(m, 'done')}
                  >
                    <IconCheckCircle size={13} />
                    {m.remarkStatus === 'done' ? 'Update Done' : 'Done'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => openRemark(m, 'not_done')}
                  >
                    <IconX size={13} />
                    {m.remarkStatus === 'not_done' ? 'Update Reason' : 'Not Done'}
                  </button>
                </>
              )}
              {m.meetingLink && (
                <a href={m.meetingLink} target="_blank" rel="noreferrer" className="btn btn-sm btn-brand">
                  Join
                </a>
              )}
            </div>

            {isAdmin && (
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="btn btn-sm" onClick={() => openEdit(m)} title="Edit meeting">
                  <IconEdit size={13} />
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => setConfirmDel(m)}
                  title="Delete meeting"
                >
                  <IconTrash size={13} />
                </button>
              </div>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="amz-hub-hero">
        <DarkWave />
        <div className="amz-hub-hero-left">
          <div className="amz-hub-badges">
            <span className="amz-hub-badge-main">Eezylife Systems · Client Cadence</span>
            <span className="amz-hub-badge-inr">{stats.total} Scheduled</span>
          </div>
          <h1>{isAdmin ? 'Brand Meetings Hub' : 'My Brand Meetings'}</h1>
          <p>
            {isAdmin
              ? 'Schedule all weekly & monthly brand meetings, send automated email reminders, and track Done / Not Done remarks.'
              : 'Meetings are scheduled by Admin with automatic day-before reminders. Submit remarks as Done or Not Done with reason.'}
          </p>
        </div>

        <div className="amz-hub-hero-actions">
          <button type="button" className="btn btn-sm aa-hero-btn" onClick={exportCsv} disabled={filtered.length === 0}>
            <IconDownload size={14} />
            Export Excel
          </button>
          {isAdmin && (
            <button type="button" className="btn btn-sm btn-primary" onClick={() => openCreate()}>
              <IconPlus size={14} />
              Schedule Meeting
            </button>
          )}
        </div>
      </div>

      {!isAdmin && (
        <div className="mtg-employee-notice">
          <IconMail size={16} />
          <div>
            <strong>Auto 2× day-before email reminders active:</strong> You will automatically receive <strong>2 reminders</strong> on your registered email the day before every meeting (<strong>9:00 AM</strong> &amp; <strong>6:00 PM</strong>). Only your Admin can add or change meeting schedules — please mark each meeting <strong>Done</strong> or <strong>Not Done (with reason)</strong>.
          </div>
        </div>
      )}

      {isAdmin && followUpPrompt && (
        <div className="mtg-followup-banner">
          <div>
            <strong>"{followUpPrompt.brandName}" is marked Done.</strong>
            <span> Schedule the next {followUpPrompt.frequency} meeting ({followUpPrompt.frequency === 'monthly' ? '+30 days' : '+7 days'})?</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => scheduleNextOccurrence(followUpPrompt)}>
              Schedule next
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setFollowUpPrompt(null)}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Spotlight Hero — shows ALL meetings scheduled for Today (or next upcoming) */}
      {spotlight.length > 0 && (
        <section className={`mtg-spotlight${spotlight.length > 1 ? ' is-multi' : ''}`}>
          <DarkWave />
          <div className="mtg-spotlight-head">
            <div className="mtg-spotlight-kicker">
              <span className={`mtg-pulse-dot${todayMeetings.length > 0 || relativeInfo(spotlight[0].meetingDate, spotlight[0].status, spotlight[0].remarkStatus).bucket === 'urgent' ? ' urgent' : ''}`} />
              <span>
                {todayMeetings.length > 0
                  ? `Scheduled Today (${todayMeetings.length} meeting${todayMeetings.length === 1 ? '' : 's'})`
                  : relativeInfo(spotlight[0].meetingDate, spotlight[0].status, spotlight[0].remarkStatus).bucket === 'urgent'
                    ? 'Needs attention'
                    : 'Up next'}
              </span>
            </div>
          </div>

          <div className="mtg-spotlight-list">
            {spotlight.map(m => {
              const info = relativeInfo(m.meetingDate, m.status, m.remarkStatus);
              return (
                <div key={m._id} className="mtg-spotlight-row">
                  <div className="mtg-spotlight-left">
                    <div className="mtg-spotlight-title">
                      <span>{m.brandName}</span>
                      <span className="mtg-spotlight-owner">with {m.owner?.name || 'Team'}</span>
                    </div>
                    <div className="mtg-spotlight-sub">
                      <IconCalendar size={14} />
                      <span>{formatDateTime(m.meetingDate)}</span>
                      <span className="mtg-spotlight-pill">{m.frequency === 'monthly' ? 'Monthly' : 'Weekly'}</span>
                      <span className="mtg-spotlight-pill">{info.text}</span>
                    </div>
                  </div>
                  <div className="mtg-spotlight-actions">
                    {m.meetingLink && (
                      <a href={m.meetingLink} target="_blank" rel="noreferrer" className="btn btn-sm mtg-btn-light">
                        Join call
                      </a>
                    )}
                    {isAdmin ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-sm mtg-btn-emerald"
                          disabled={remindBusyId === m._id}
                          onClick={() => sendManualReminder(m)}
                        >
                          <IconMail size={14} />
                          {remindBusyId === m._id ? 'Sending…' : 'Send reminder'}
                        </button>
                        <button type="button" className="btn btn-sm mtg-btn-ghost" onClick={() => openEdit(m)}>
                          <IconEdit size={13} />
                          Edit
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" className="btn btn-sm mtg-btn-emerald" onClick={() => openRemark(m, 'done')}>
                          <IconCheckCircle size={14} />
                          Mark Done
                        </button>
                        <button type="button" className="btn btn-sm mtg-btn-ghost" onClick={() => openRemark(m, 'not_done')}>
                          <IconX size={14} />
                          Not Done
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Stat Cards */}
      <div className="stat-grid acct-stat-grid" style={{ marginBottom: 0 }}>
        <button type="button" className={`stat-card stat-card-btn${freqFilter === 'all' && statusFilter === 'all' ? ' is-active-stat' : ''}`} onClick={() => { setFreqFilter('all'); setStatusFilter('all'); }}>
          <div className="stat-label">Total Meetings</div>
          <div className="stat-value">{stats.total}</div>
        </button>
        <button type="button" className={`stat-card stat-card-btn${freqFilter === 'weekly' ? ' is-active-stat' : ''}`} onClick={() => setFreqFilter(freqFilter === 'weekly' ? 'all' : 'weekly')}>
          <div className="stat-label">Weekly Syncs</div>
          <div className="stat-value" style={{ color: 'var(--brand)' }}>{stats.weekly}</div>
        </button>
        <button type="button" className={`stat-card stat-card-btn${freqFilter === 'monthly' ? ' is-active-stat' : ''}`} onClick={() => setFreqFilter(freqFilter === 'monthly' ? 'all' : 'monthly')}>
          <div className="stat-label">Monthly Reviews</div>
          <div className="stat-value" style={{ color: '#5b21b6' }}>{stats.monthly}</div>
        </button>
        <div className="stat-card">
          <div className="stat-label">Done / Not Done</div>
          <div className="stat-value" style={{ color: 'var(--green)' }}>
            {stats.completed} <span style={{ fontSize: 15, color: 'var(--red)', fontWeight: 700 }}>/ {stats.notDone}</span>
          </div>
          <div className="mtg-mini-bar">
            <div style={{ width: `${stats.pct}%` }} />
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="emp-table-toolbar">
        <div className="emp-search-box">
          <IconSearch size={15} />
          <input
            type="search"
            placeholder="Search brand, owner, agenda, or remark reason…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="view-toggle-group" role="tablist" aria-label="Meeting view mode">
            {[
              { key: 'board', label: 'Agenda Board' },
              { key: 'calendar', label: 'Calendar' },
              { key: 'table', label: 'Table' },
            ].map(v => (
              <button
                key={v.key}
                type="button"
                className={`view-toggle-btn${viewMode === v.key ? ' active' : ''}`}
                onClick={() => setViewMode(v.key)}
              >
                {v.label}
              </button>
            ))}
          </div>

          {isAdmin && employees.length > 0 && (
            <CustomSelect
              value={ownerFilter}
              onChange={setOwnerFilter}
              ariaLabel="Filter by employee"
              options={[
                { value: 'all', label: 'All members' },
                ...employees.map(emp => ({ value: emp._id, label: emp.name })),
              ]}
            />
          )}
        </div>
      </div>

      {/* Secondary filter chips */}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <div className="chip-row" style={{ marginBottom: 0 }}>
          {[
            { key: 'all', label: 'All frequency' },
            { key: 'weekly', label: 'Weekly' },
            { key: 'monthly', label: 'Monthly' },
          ].map(f => (
            <button key={f.key} type="button" className={`chip${freqFilter === f.key ? ' active' : ''}`} onClick={() => setFreqFilter(f.key)}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="chip-row" style={{ marginBottom: 0 }}>
          {[
            { key: 'all', label: 'All status' },
            { key: 'scheduled', label: 'Scheduled' },
            { key: 'completed', label: 'Done' },
            { key: 'missed', label: 'Not Done' },
          ].map(s => (
            <button key={s.key} type="button" className={`chip${statusFilter === s.key ? ' active' : ''}`} onClick={() => setStatusFilter(s.key)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="panel" style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
          Loading brand meetings…
        </div>
      ) : viewMode === 'board' ? (
        filtered.length === 0 ? (
          <div className="empty-state">
            <h3>No brand meetings found</h3>
            <p>
              {isAdmin
                ? 'Click Schedule Meeting to assign a weekly or monthly brand review.'
                : 'No brand meetings have been assigned to you yet.'}
            </p>
          </div>
        ) : (
          <div className="mtg-lanes">
            {[
              { key: 'urgent', title: 'Action Needed / Not Done / Overdue', cls: 'lane-urgent', items: lanes.urgent },
              { key: 'week', title: 'This Week', cls: 'lane-week', items: lanes.week },
              { key: 'upcoming', title: 'Upcoming Later', cls: 'lane-upcoming', items: lanes.upcoming },
              { key: 'completed', title: 'Completed (Done)', cls: 'lane-done', items: lanes.completed },
            ]
              .filter(lane => lane.items.length > 0)
              .map(lane => (
                <section key={lane.key} className={`mtg-lane ${lane.cls}`}>
                  <header className="mtg-lane-head">
                    <div className="mtg-lane-title">
                      <span className="mtg-lane-dot" />
                      <h3>{lane.title}</h3>
                    </div>
                    <span className="mtg-lane-count">{lane.items.length}</span>
                  </header>
                  <div className="mtg-lane-grid">
                    {lane.items.map(renderMeetingCard)}
                  </div>
                </section>
              ))}
          </div>
        )
      ) : viewMode === 'calendar' ? (
        <div className="mtg-cal-layout">
          <div className="panel mtg-cal-panel">
            <div className="mtg-cal-header">
              <div>
                <h2>{MONTHS[calCursor.getMonth()]} {calCursor.getFullYear()}</h2>
                <div className="mtg-cal-sub">
                  {monthSummary.total === 0
                    ? 'No meetings scheduled in this month'
                    : `${monthSummary.total} meeting${monthSummary.total === 1 ? '' : 's'} · ${monthSummary.weekly} weekly · ${monthSummary.monthly} monthly · ${monthSummary.done} done`}
                </div>
              </div>
              <div className="mtg-cal-nav">
                <button
                  type="button"
                  className="btn btn-sm"
                  aria-label="Previous month"
                  onClick={() => setCalCursor(new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1))}
                >
                  ←
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    const n = new Date();
                    setCalCursor(new Date(n.getFullYear(), n.getMonth(), 1));
                    setSelectedDay(dateKey(n));
                  }}
                >
                  Today
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  aria-label="Next month"
                  onClick={() => setCalCursor(new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1))}
                >
                  →
                </button>
              </div>
            </div>

            <div className="mtg-cal-legend">
              <span className="mtg-legend-item"><i className="dot weekly" />Weekly</span>
              <span className="mtg-legend-item"><i className="dot monthly" />Monthly</span>
              <span className="mtg-legend-item"><i className="dot completed" />Done</span>
              <span className="mtg-legend-item"><i className="dot missed" />Not Done</span>
            </div>

            <div className="mtg-cal-weekdays">
              {WEEKDAYS.map((w, wi) => (
                <div key={w} className={wi === 0 || wi === 6 ? 'is-weekend' : ''}>{w}</div>
              ))}
            </div>

            <div className="mtg-cal-grid">
              {calendarCells.cells.map(cell => {
                const isToday = cell.key === dateKey(new Date());
                const isSelected = cell.key === selectedDay;
                const dow = cell.date.getDay();
                const isWeekend = dow === 0 || dow === 6;
                const hasItems = cell.items.length > 0;
                return (
                  <button
                    key={cell.key}
                    type="button"
                    className={`mtg-cal-cell${cell.inMonth ? '' : ' is-out'}${isWeekend ? ' is-weekend' : ''}${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}${hasItems ? ' has-items' : ''}`}
                    onClick={() => setSelectedDay(cell.key)}
                  >
                    <div className="mtg-cal-cell-top">
                      <span className={`mtg-cal-num${isToday ? ' is-today-badge' : ''}`}>{cell.date.getDate()}</span>
                      {hasItems && <span className="mtg-cal-count-badge">{cell.items.length}</span>}
                    </div>
                    <div className="mtg-cal-pills">
                      {cell.items.slice(0, 3).map(item => {
                        const pillCls =
                          item.remarkStatus === 'done' || item.status === 'completed'
                            ? 'completed'
                            : item.remarkStatus === 'not_done' || item.status === 'missed'
                              ? 'missed'
                              : item.frequency;
                        return (
                          <span key={item._id} className={`mtg-cal-pill is-${pillCls}`} title={`${formatTime(item.meetingDate)} · ${item.brandName}`}>
                            <span className="mtg-pill-time">{formatTime(item.meetingDate).replace(':00 ', ' ')}</span>
                            <span className="mtg-pill-name">{item.brandName}</span>
                          </span>
                        );
                      })}
                      {cell.items.length > 3 && (
                        <span className="mtg-cal-more">+{cell.items.length - 3} more</span>
                      )}
                    </div>
                    {hasItems && (
                      <div className="mtg-cal-dots" aria-hidden="true">
                        {cell.items.slice(0, 4).map(item => {
                          const dotCls =
                            item.remarkStatus === 'done' || item.status === 'completed'
                              ? 'completed'
                              : item.remarkStatus === 'not_done' || item.status === 'missed'
                                ? 'missed'
                                : item.frequency;
                          return <i key={item._id} className={`dot ${dotCls}`} />;
                        })}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="panel mtg-day-drawer">
            <div className="mtg-day-drawer-head">
              <div>
                <div className="stat-label" style={{ marginBottom: 2 }}>
                  {selectedDay === dateKey(new Date()) ? 'Today' : 'Selected Day'}
                </div>
                <h3 style={{ color: 'var(--navy)' }}>
                  {new Date(`${selectedDay}T00:00:00`).toLocaleDateString([], { weekday: 'short', month: 'long', day: 'numeric' })}
                </h3>
                <div className="mtg-day-sub">
                  {selectedDayMeetings.length} meeting{selectedDayMeetings.length === 1 ? '' : 's'}
                </div>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => openCreate(`${selectedDay}T11:00`)}
                >
                  <IconPlus size={13} />
                  Add
                </button>
              )}
            </div>

            {selectedDayMeetings.length === 0 ? (
              <div className="mtg-day-empty">
                <div className="mtg-empty-cal-icon"><IconCalendar size={22} /></div>
                <p>No meetings scheduled on this day.</p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {isAdmin && (
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => openCreate(`${selectedDay}T11:00`)}
                    >
                      Schedule here
                    </button>
                  )}
                  {nextScheduledDay && nextScheduledDay !== selectedDay && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        const d = new Date(`${nextScheduledDay}T00:00:00`);
                        setCalCursor(new Date(d.getFullYear(), d.getMonth(), 1));
                        setSelectedDay(nextScheduledDay);
                      }}
                    >
                      Jump to next meeting →
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="mtg-day-list">
                {selectedDayMeetings.map(m => {
                  const oTheme = getRoleTheme(m.owner?.designation);
                  const isDone = m.remarkStatus === 'done' || m.status === 'completed';
                  const isNotDone = m.remarkStatus === 'not_done' || m.status === 'missed';
                  return (
                    <div key={m._id} className={`mtg-day-item is-${isDone ? 'completed' : isNotDone ? 'missed' : m.frequency}`}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className="badge acct-name-pill">{m.brandName}</span>
                        <span className="mtg-day-time-pill">
                          <IconClock size={12} />
                          {formatTime(m.meetingDate)}
                        </span>
                      </div>

                      <div className="emp-cell-user" style={{ gap: 8 }}>
                        <span className={`emp-avatar ${oTheme.avatar}`} style={{ width: 28, height: 28, fontSize: 11 }}>
                          {initials(m.owner?.name)}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--navy)' }}>{m.owner?.name || 'Team'}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {m.frequency === 'monthly' ? 'Monthly' : 'Weekly'} · {STATUS_META[m.status]?.label || m.status}
                          </div>
                        </div>
                      </div>

                      <div className="mtg-day-reminder">
                        <IconMail size={11} />
                        <span>
                          2× reminder: {m.dayBeforeSlot1SentAt ? '✓ 9 AM' : '9 AM'} · {m.dayBeforeSlot2SentAt ? '✓ 6 PM' : '6 PM'}
                        </span>
                      </div>

                      {m.agenda && (
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                          <strong>Agenda:</strong> {m.agenda}
                        </div>
                      )}

                      {m.remarkReason && (
                        <div style={{ fontSize: 12, color: isNotDone ? '#b91c1c' : '#047857' }}>
                          <strong>Remark:</strong> {m.remarkReason}
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 4 }}>
                        {isAdmin ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-sm"
                              disabled={remindBusyId === m._id}
                              onClick={() => sendManualReminder(m)}
                            >
                              <IconMail size={12} />
                              {remindBusyId === m._id ? 'Sending…' : 'Remind'}
                            </button>
                            <button type="button" className="btn btn-sm" onClick={() => openEdit(m)}>
                              <IconEdit size={12} />
                              Edit
                            </button>
                          </>
                        ) : (
                          <>
                            <button type="button" className="btn btn-sm btn-live" onClick={() => openRemark(m, 'done')}>Done</button>
                            <button type="button" className="btn btn-sm btn-danger" onClick={() => openRemark(m, 'not_done')}>Not Done</button>
                          </>
                        )}
                        {m.meetingLink && (
                          <a href={m.meetingLink} target="_blank" rel="noreferrer" className="btn btn-sm btn-brand">Join</a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Brand</th>
                <th>Account Manager</th>
                <th>Frequency</th>
                <th>Scheduled</th>
                <th>Email Reminder</th>
                <th>Remark & Reason</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
                    No meetings found.
                  </td>
                </tr>
              ) : (
                filtered.map(m => (
                  <tr key={m._id}>
                    <td>
                      <span className="badge acct-name-pill">{m.brandName}</span>
                      {m.agenda && <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>{m.agenda}</div>}
                    </td>
                    <td>
                      <strong>{m.owner?.name || '—'}</strong>
                      {m.owner?.designation && <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{m.owner.designation}</div>}
                    </td>
                    <td>
                      <span className={`badge ${m.frequency === 'monthly' ? 'role-badge-senior' : 'acct-ecom'}`}>
                        {m.frequency === 'monthly' ? 'Monthly' : 'Weekly'}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{formatDateTime(m.meetingDate)}</div>
                    </td>
                    <td>
                      {m.reminderSentAt ? (
                        <span style={{ fontSize: 12, color: '#047857', fontWeight: 600 }}>
                          Sent {new Date(m.reminderSentAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                          {m.reminderCount > 1 ? ` (${m.reminderCount}×)` : ''}
                        </span>
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Auto scheduled</span>
                      )}
                    </td>
                    <td>
                      {m.remarkStatus === 'done' ? (
                        <div>
                          <span className="badge completed">Done</span>
                          {m.remarkReason && <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>{m.remarkReason}</div>}
                        </div>
                      ) : m.remarkStatus === 'not_done' ? (
                        <div>
                          <span className="badge missed">Not Done</span>
                          <div style={{ fontSize: 11.5, color: '#b91c1c', marginTop: 3 }}>{m.remarkReason}</div>
                        </div>
                      ) : (
                        <span className="badge pending">Pending remark</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {isAdmin ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-sm"
                              disabled={remindBusyId === m._id}
                              onClick={() => sendManualReminder(m)}
                              title="Send email reminder"
                            >
                              <IconMail size={13} />
                            </button>
                            <button type="button" className="btn btn-sm" onClick={() => openEdit(m)} title="Edit">
                              <IconEdit size={13} />
                            </button>
                            <button type="button" className="btn btn-sm btn-danger" onClick={() => setConfirmDel(m)} title="Delete">
                              <IconTrash size={13} />
                            </button>
                          </>
                        ) : (
                          <>
                            <button type="button" className="btn btn-sm btn-live" onClick={() => openRemark(m, 'done')}>Done</button>
                            <button type="button" className="btn btn-sm btn-danger" onClick={() => openRemark(m, 'not_done')}>Not Done</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Employee / Admin Remark Modal (Done or Not Done + Reason) */}
      {remarkTarget && createPortal(
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !remarkSaving) setRemarkTarget(null); }}>
          <form
            className="modal-card modal-structured"
            style={{ maxWidth: 460 }}
            role="dialog"
            aria-modal="true"
            onClick={e => e.stopPropagation()}
            onSubmit={submitRemark}
          >
            <div className="modal-head">
              <div>
                <h2>Submit Meeting Remark</h2>
                <p className="page-subtitle">
                  {remarkTarget.brandName} · {remarkTarget.frequency === 'monthly' ? 'Monthly Review' : 'Weekly Sync'}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setRemarkTarget(null)}
                disabled={remarkSaving}
                aria-label="Close modal"
              >
                <IconX size={16} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'grid', gap: 14 }}>
              <div className="field">
                <label>Meeting Outcome</label>
                <div className="meeting-freq-toggle">
                  <button
                    type="button"
                    className={`chip${remarkChoice === 'done' ? ' active-done' : ''}`}
                    onClick={() => setRemarkChoice('done')}
                  >
                    ✓ Done
                  </button>
                  <button
                    type="button"
                    className={`chip${remarkChoice === 'not_done' ? ' active-not-done' : ''}`}
                    onClick={() => setRemarkChoice('not_done')}
                  >
                    ✕ Not Done
                  </button>
                </div>
              </div>

              <div className="field">
                <label htmlFor="mtg-remark-reason">
                  {remarkChoice === 'not_done' ? 'Reason (required) *' : 'Remark / Summary (optional)'}
                </label>
                <textarea
                  id="mtg-remark-reason"
                  rows={3}
                  required={remarkChoice === 'not_done'}
                  placeholder={
                    remarkChoice === 'not_done'
                      ? 'e.g. Client rescheduled to Friday, brand team unavailable…'
                      : 'e.g. Reviewed sales, approved ad budget…'
                  }
                  value={remarkText}
                  onChange={e => setRemarkText(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-foot" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn" onClick={() => setRemarkTarget(null)} disabled={remarkSaving}>
                Cancel
              </button>
              <button
                type="submit"
                className={`btn ${remarkChoice === 'not_done' ? 'btn-danger' : 'btn-primary'}`}
                disabled={remarkSaving}
              >
                {remarkSaving ? 'Saving…' : remarkChoice === 'not_done' ? 'Submit Not Done' : 'Submit Done'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* Admin Create / Edit Modal */}
      {isAdmin && modalOpen && createPortal(
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !saving) setModalOpen(false); }}>
          <form
            className="modal-card modal-structured mtg-modal-card"
            style={{ maxWidth: 780, width: '95vw' }}
            role="dialog"
            aria-modal="true"
            onClick={e => e.stopPropagation()}
            onSubmit={handleSave}
          >
            <div className="modal-head mtg-modal-head">
              <DarkWave />
              <div className="mtg-modal-head-copy">
                <span className="mtg-modal-kicker">Eezylife Scheduler · 2× Auto Email Alerts</span>
                <h2>{editing ? `Edit Meeting · ${editing.brandName}` : 'Schedule Brand Meeting'}</h2>
                <p className="page-subtitle">Pick a brand, cadence, and slot — reminders trigger 9:00 AM &amp; 6:00 PM the day before.</p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm mtg-modal-close"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close modal"
              >
                <IconX size={16} />
              </button>
            </div>

            <div className="modal-body mtg-modal-body">
              <section className="mtg-modal-section">
                <div className="mtg-modal-sec-title">1. Client Brand &amp; Account Manager</div>
                <div className="form-row-2">
                  <div className="field">
                    <label htmlFor="mtg-brand">Brand / Account Name *</label>
                    <input
                      id="mtg-brand"
                      required
                      placeholder="Type brand (e.g. Shivaji, Sujata)"
                      value={form.brandName}
                      onChange={e => setForm(f => ({ ...f, brandName: e.target.value }))}
                    />
                  </div>

                  <div className="field">
                    <label>Account Manager (Reminder sent here)</label>
                    <CustomSelect
                      value={form.ownerId}
                      onChange={val => setForm(f => ({ ...f, ownerId: val }))}
                      ariaLabel="Account Manager"
                      options={employees.map(emp => ({
                        value: emp._id,
                        label: `${emp.name}${emp.designation ? ` (${emp.designation})` : ''}`,
                      }))}
                    />
                  </div>
                </div>

                {brandSuggestions.length > 0 && (
                  <div className="mtg-quick-chips" style={{ marginTop: 8 }}>
                    <span className="mtg-time-hint">Brands:</span>
                    {brandSuggestions.slice(0, 10).map(b => (
                      <button
                        key={b}
                        type="button"
                        className={`mtg-mini-chip${form.brandName === b ? ' active' : ''}`}
                        onClick={() => {
                          const matchedOwner = brandOwnerMap.get(b.toLowerCase());
                          setForm(f => ({
                            ...f,
                            brandName: b,
                            ...(matchedOwner ? { ownerId: matchedOwner } : {}),
                          }));
                        }}
                        title="Click to fill brand & auto-select its Account Manager"
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                )}
              </section>

              <section className="mtg-modal-section">
                <div className="mtg-modal-sec-title">2. Schedule, Frequency &amp; Auto-Reminders</div>
                <div className="mtg-sched-grid-3">
                  <div className="field">
                    <label htmlFor="mtg-date">Meeting Date &amp; Time *</label>
                    <input
                      id="mtg-date"
                      type="datetime-local"
                      required
                      value={form.meetingDate}
                      onChange={e => setForm(f => ({ ...f, meetingDate: e.target.value }))}
                    />
                  </div>

                  <div className="field">
                    <label>Cadence</label>
                    <div className="meeting-freq-toggle">
                      <button
                        type="button"
                        className={`chip${form.frequency === 'weekly' ? ' active' : ''}`}
                        onClick={() => setForm(f => ({ ...f, frequency: 'weekly' }))}
                      >
                        Weekly
                      </button>
                      <button
                        type="button"
                        className={`chip${form.frequency === 'monthly' ? ' active' : ''}`}
                        onClick={() => setForm(f => ({ ...f, frequency: 'monthly' }))}
                      >
                        Monthly
                      </button>
                    </div>
                  </div>

                  <div className="field">
                    <label>Status</label>
                    <CustomSelect
                      value={form.status}
                      onChange={val => setForm(f => ({ ...f, status: val }))}
                      ariaLabel="Meeting status"
                      options={[
                        { value: 'scheduled', label: 'Scheduled' },
                        { value: 'completed', label: 'Done' },
                        { value: 'rescheduled', label: 'Rescheduled' },
                        { value: 'missed', label: 'Not Done' },
                      ]}
                    />
                  </div>
                </div>

                <div className="mtg-chips-split">
                  <div className="mtg-quick-chips" style={{ marginTop: 0 }}>
                    <span className="mtg-time-hint">Day:</span>
                    {[
                      ['today', 'Today 4 PM'],
                      ['tomorrow', 'Tomorrow 11 AM'],
                      ['nextMonday', 'Next Monday'],
                      ['nextWeek', '+7 Days'],
                      ['nextMonth', '+1 Month'],
                    ].map(([kind, lbl]) => {
                      const val = presetDateValue(kind);
                      return (
                        <button
                          key={kind}
                          type="button"
                          className={`mtg-mini-chip${form.meetingDate === val ? ' active' : ''}`}
                          onClick={() => setForm(f => ({ ...f, meetingDate: val }))}
                        >
                          {lbl}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mtg-quick-chips" style={{ marginTop: 0 }}>
                    <span className="mtg-time-hint">Time:</span>
                    {[
                      [10, 30, '10:30 AM'],
                      [11, 0, '11:00 AM'],
                      [12, 30, '12:30 PM'],
                      [15, 0, '3:00 PM'],
                      [16, 30, '4:30 PM'],
                      [18, 0, '6:00 PM'],
                    ].map(([hh, mm, lbl]) => {
                      const hhmm = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
                      const isActive = Boolean(form.meetingDate && form.meetingDate.endsWith(`T${hhmm}`));
                      return (
                        <button
                          key={lbl}
                          type="button"
                          className={`mtg-mini-chip is-time${isActive ? ' active' : ''}`}
                          onClick={() => setForm(f => ({ ...f, meetingDate: applyClockTime(f.meetingDate, hh, mm) }))}
                        >
                          {lbl}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(() => {
                  const ownerObj = employees.find(e => String(e._id) === String(form.ownerId));
                  const remPrev = getReminderPreviewDates(form.meetingDate);
                  return (
                    <div className="mtg-sched-preview">
                      <div className="mtg-sched-preview-head">
                        <IconMail size={14} />
                        <strong>Auto Reminder &amp; Call Preview</strong>
                      </div>
                      <div className="mtg-sched-preview-grid">
                        <div>
                          <small>Meeting Slot</small>
                          <strong>{form.meetingDate ? formatDateTime(form.meetingDate) : 'Pick date & time'}</strong>
                        </div>
                        <div>
                          <small>2× Day-Before Email Alerts</small>
                          <strong>{remPrev ? `${remPrev.dayLabel} · 9:00 AM & 6:00 PM` : '—'}</strong>
                        </div>
                        <div>
                          <small>Recipient Email</small>
                          <strong>{ownerObj?.email || 'Registered user'}{form.secondaryEmail ? ` + ${form.secondaryEmail}` : ''}</strong>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </section>

              <section className="mtg-modal-section">
                <div className="mtg-modal-sec-title">3. Call Link, Backup Email &amp; Agenda</div>
                <div className="form-row-2">
                  <div className="field">
                    <label htmlFor="mtg-link">Meeting Link (optional)</label>
                    <input
                      id="mtg-link"
                      placeholder="Teams / Zoom / Google Meet URL"
                      value={form.meetingLink}
                      onChange={e => setForm(f => ({ ...f, meetingLink: e.target.value }))}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="mtg-secondary-email">Secondary / Backup Email (optional)</label>
                    <input
                      id="mtg-secondary-email"
                      type="email"
                      placeholder="e.g. employee Gmail backup alert"
                      value={form.secondaryEmail}
                      onChange={e => setForm(f => ({ ...f, secondaryEmail: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="mtg-builder-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    <label htmlFor="mtg-new-item" style={{ margin: 0 }}>Agenda Checklist &amp; Quick Templates</label>
                    <div className="mtg-quick-chips" style={{ marginTop: 0 }}>
                      {AGENDA_TEMPLATES.map(tpl => (
                        <button
                          key={tpl.key}
                          type="button"
                          className="mtg-mini-chip"
                          onClick={() => {
                            setForm(f => {
                              const existingSet = new Set((f.actionItems || []).map(a => a.text.toLowerCase()));
                              const merged = [
                                ...(f.actionItems || []),
                                ...tpl.items.filter(t => !existingSet.has(t.toLowerCase())).map(text => ({ text, done: false })),
                              ];
                              return {
                                ...f,
                                agenda: f.agenda.trim() ? f.agenda : tpl.agenda,
                                actionItems: merged,
                              };
                            });
                          }}
                        >
                          + {tpl.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mtg-builder-row">
                    <input
                      id="mtg-new-item"
                      placeholder="e.g. Check Blinkit stock level, review ROAS…"
                      value={newItemText}
                      onChange={e => setNewItemText(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addDraftActionItem();
                        }
                      }}
                    />
                    <button type="button" className="btn btn-sm btn-brand" onClick={addDraftActionItem}>
                      + Add
                    </button>
                  </div>
                  {(form.actionItems || []).length > 0 && (
                    <div className="mtg-draft-items">
                      {form.actionItems.map((item, idx) => (
                        <div key={idx} className="mtg-draft-pill">
                          <span>{item.text}</span>
                          <button type="button" onClick={() => removeDraftActionItem(idx)} aria-label="Remove item">
                            <IconX size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="form-row-2">
                  <div className="field">
                    <label htmlFor="mtg-agenda">Agenda / Topics</label>
                    <textarea
                      id="mtg-agenda"
                      rows={2}
                      placeholder="Main objective of the call…"
                      value={form.agenda}
                      onChange={e => setForm(f => ({ ...f, agenda: e.target.value }))}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="mtg-notes">Admin Notes</label>
                    <textarea
                      id="mtg-notes"
                      rows={2}
                      placeholder="Internal notes for this brand…"
                      value={form.notes}
                      onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                    />
                  </div>
                </div>
              </section>
            </div>

            <div className="modal-foot mtg-modal-foot">
              <span className="mtg-modal-foot-hint">
                <IconMail size={13} />
                2× automated reminders active
              </span>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn" onClick={() => setModalOpen(false)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : editing ? 'Save changes' : 'Schedule meeting'}
                </button>
              </div>
            </div>
          </form>
        </div>,
        document.body
      )}

      {isAdmin && (
        <ConfirmModal
          open={!!confirmDel}
          danger
          busy={delBusy}
          title="Delete brand meeting?"
          message={confirmDel ? `Remove the ${confirmDel.frequency} meeting for "${confirmDel.brandName}"? This cannot be undone.` : ''}
          confirmLabel="Delete"
          onCancel={() => setConfirmDel(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
