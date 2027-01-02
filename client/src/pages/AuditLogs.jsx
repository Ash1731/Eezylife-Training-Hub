import { useCallback, useEffect, useState } from 'react';
import api, { getCached, setCached } from '../api.js';
import { useToast } from '../components/Toast.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import CustomSelect from '../components/CustomSelect.jsx';
import { DarkWave } from '../components/WaveGrid.jsx';
import { IconDownload, IconSearch, IconTrash } from '../components/Icons.jsx';
import { exportStyledTableWorkbook } from '../utils/excelExport.js';

const CATEGORIES = [
  { key: 'all', label: 'All Events' },
  { key: 'auth', label: 'Auth' },
  { key: 'employee', label: 'Employees' },
  { key: 'meeting', label: 'Meetings' },
  { key: 'amazon', label: 'Seller Hub' },
  { key: 'training', label: 'Trainings' },
  { key: 'system', label: 'Audits & System' },
  { key: 'compliance', label: 'Compliance' },
];

function formatTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function relativeTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return '';
}

function actionLabel(action = '') {
  return action.replace(/_/g, ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase());
}

function initials(name = '') {
  return (name || 'S')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() || '')
    .join('');
}

const EMPTY_AUDIT = {
  items: [],
  total: 0,
  page: 1,
  totalPages: 1,
  counts: { all: 0, auth: 0, employee: 0, training: 0, compliance: 0, meeting: 0, amazon: 0, system: 0 },
};

export default function AuditLogs({ search = '' }) {
  const toast = useToast();
  const [category, setCategory] = useState('all');
  const [localSearch, setLocalSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [data, setData] = useState(() => getCached('audit:default', EMPTY_AUDIT));
  const [loading, setLoading] = useState(() => (getCached('audit:default', EMPTY_AUDIT)?.items || []).length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const effectiveQuery = (localSearch || search || '').trim();

  const load = useCallback(async (targetPage = page, targetCat = category, targetLimit = limit, q = effectiveQuery, silent = false) => {
    if (!silent && data.items.length === 0) setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: String(targetLimit),
        category: targetCat,
      });
      if (q) params.set('q', q);
      const res = await api.get(`/admin/audit-logs?${params.toString()}`);
      setData(res.data);
      if (targetPage === 1 && targetCat === 'all' && targetLimit === 20 && !q) {
        setCached('audit:default', res.data);
      }
    } catch {
      toast?.error('Could not load audit logs.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, category, limit, effectiveQuery, toast, data.items.length]);

  useEffect(() => {
    setPage(1);
    load(1, category, limit, effectiveQuery);
  }, [category, limit, effectiveQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  function goToPage(nextPage) {
    setPage(nextPage);
    load(nextPage, category, limit, effectiveQuery);
  }

  async function deleteOne(id) {
    try {
      await api.delete(`/admin/audit-logs/${id}`);
      toast?.success('Audit entry deleted.');
      const nextPage = data.items.length === 1 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      load(nextPage, category, limit, effectiveQuery);
    } catch {
      toast?.error('Could not delete audit entry.');
    }
  }

  async function confirmClearLogs() {
    setClearing(true);
    try {
      const params = category === 'all' ? '' : `?category=${category}`;
      const res = await api.delete(`/admin/audit-logs${params}`);
      toast?.success(`Deleted ${res.data.deleted} audit log${res.data.deleted === 1 ? '' : 's'}.`);
      setConfirmClear(false);
      setPage(1);
      load(1, category, limit, effectiveQuery);
    } catch {
      toast?.error('Could not clear audit logs.');
    } finally {
      setClearing(false);
    }
  }

  function exportLogsExcel() {
    if (!data.items.length) return toast?.warning('No audit logs on this page to export.');
    exportStyledTableWorkbook({
      filename: `audit-logs-${category}.xlsx`,
      sheetName: 'Audit Logs',
      title: 'EEZYLIFE SYSTEMS · SYSTEM AUDIT LOGS',
      subtitle: `Category: ${category}  |  Page ${data.page}/${data.totalPages}  |  Exported ${new Date().toLocaleString('en-IN')}`,
      columns: [
        { header: 'Time', width: 20 },
        { header: 'Actor', width: 22, bold: true },
        { header: 'Email / Role', width: 26 },
        { header: 'Category', width: 15 },
        { header: 'Action', width: 26, bold: true },
        { header: 'Details', width: 46 },
      ],
      rows: data.items.map(it => [
        formatTime(it.createdAt),
        it.actorName || 'System',
        it.actorEmail || it.actorRole || '',
        it.category || 'system',
        actionLabel(it.action),
        it.details || it.targetLabel || '—',
      ]),
    });
    toast?.success('Exported current audit logs to Excel.');
  }

  const counts = data.counts || {};
  const teamAndMeetingsCount = (counts.employee || 0) + (counts.meeting || 0);
  const sellerAndAuditsCount = (counts.amazon || 0) + (counts.system || 0);

  return (
    <div className="audit-section" style={{ display: 'grid', gap: 18 }}>
      {/* Branded Berry Plum Hero matching the rest of the Admin Suite */}
      <div className="amz-hub-hero">
        <DarkWave />
        <div className="amz-hub-hero-left">
          <div className="amz-hub-badges">
            <span className="amz-hub-badge-main">Eezylife Systems · Activity Trail</span>
            <span className="amz-hub-badge-inr">{counts.all || data.total || 0} Total Events</span>
          </div>
          <h1>Audit Logs</h1>
          <p>
            Track real-time activity across logins, employees, brand meetings, Amazon Seller Hub, Account Audits, and trainings.
          </p>
        </div>

        <div className="amz-hub-hero-actions">
          <button
            type="button"
            className="btn btn-sm aa-hero-btn"
            disabled={refreshing}
            onClick={() => {
              setRefreshing(true);
              load(page, category, limit, effectiveQuery, true);
            }}
          >
            {refreshing ? 'Refreshing…' : '↻ Refresh'}
          </button>
          <button
            type="button"
            className="btn btn-sm aa-hero-btn"
            disabled={data.items.length === 0}
            onClick={exportLogsExcel}
          >
            <IconDownload size={14} />
            Export Excel
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setConfirmClear(true)}
            disabled={data.total === 0}
          >
            <IconTrash size={14} />
            {category === 'all' ? 'Clear all' : `Clear ${category}`}
          </button>
        </div>
      </div>

      {/* Interactive Category Stat Cards */}
      <div className="stat-grid acct-stat-grid" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className={`stat-card stat-card-btn${category === 'all' ? ' is-active-stat' : ''}`}
          onClick={() => setCategory('all')}
        >
          <div className="stat-label">All Events</div>
          <div className="stat-value">{counts.all || 0}</div>
        </button>
        <button
          type="button"
          className={`stat-card stat-card-btn${category === 'auth' ? ' is-active-stat' : ''}`}
          onClick={() => setCategory(c => (c === 'auth' ? 'all' : 'auth'))}
        >
          <div className="stat-label">Auth &amp; Logins</div>
          <div className="stat-value" style={{ color: '#1d4ed8' }}>{counts.auth || 0}</div>
        </button>
        <button
          type="button"
          className={`stat-card stat-card-btn${category === 'employee' || category === 'meeting' ? ' is-active-stat' : ''}`}
          onClick={() => setCategory(c => (c === 'employee' ? 'meeting' : c === 'meeting' ? 'all' : 'employee'))}
        >
          <div className="stat-label">Employees &amp; Meetings</div>
          <div className="stat-value" style={{ color: '#563054' }}>{teamAndMeetingsCount}</div>
        </button>
        <button
          type="button"
          className={`stat-card stat-card-btn${category === 'amazon' || category === 'system' ? ' is-active-stat' : ''}`}
          onClick={() => setCategory(c => (c === 'amazon' ? 'system' : c === 'system' ? 'all' : 'amazon'))}
        >
          <div className="stat-label">Seller Hub &amp; Audits</div>
          <div className="stat-value" style={{ color: '#047857' }}>{sellerAndAuditsCount}</div>
        </button>
      </div>

      {/* Search + Rows Per Page + Category Chips */}
      <div className="emp-table-toolbar">
        <div className="emp-search-box">
          <IconSearch size={15} />
          <input
            type="search"
            placeholder="Search actor, email, action, brand, or details…"
            value={localSearch}
            onChange={e => setLocalSearch(e.target.value)}
          />
        </div>
        <div className="lib-controls">
          <CustomSelect
            value={limit}
            onChange={val => setLimit(Number(val))}
            ariaLabel="Rows per page"
            options={[
              { value: 10, label: '10 / page' },
              { value: 20, label: '20 / page' },
              { value: 50, label: '50 / page' },
            ]}
          />
        </div>
      </div>

      <div className="chip-row" style={{ marginBottom: 0 }}>
        {CATEGORIES.map(c => (
          <button
            key={c.key}
            type="button"
            className={`chip${category === c.key ? ' active' : ''}`}
            onClick={() => setCategory(c.key)}
          >
            {c.label}
            <span className="chip-count">{counts[c.key] || 0}</span>
          </button>
        ))}
      </div>

      <div className="audit-card">
        <div className="audit-scroll">
          <table className="audit-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>User</th>
                <th>Action</th>
                <th>Details</th>
                <th style={{ width: 64, textAlign: 'right' }}>Delete</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="audit-empty">Loading activity…</td>
                </tr>
              ) : data.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="audit-empty">No audit logs found for this filter.</td>
                </tr>
              ) : (
                data.items.map(item => {
                  const rel = relativeTime(item.createdAt);
                  return (
                    <tr key={item._id}>
                      <td className="audit-time" data-label="Time">
                        <div>{formatTime(item.createdAt)}</div>
                        {rel && <small style={{ color: '#8d6f8b', fontSize: 11 }}>{rel}</small>}
                      </td>
                      <td data-label="User">
                        <div className="emp-cell-user">
                          <span className="emp-avatar" style={{ width: 32, height: 32, fontSize: 11.5 }}>
                            {initials(item.actorName || item.actorEmail || 'S')}
                          </span>
                          <div>
                            <strong className="audit-actor">{item.actorName || 'System'}</strong>
                            <div className="audit-actor-sub">
                              {item.actorEmail || item.actorRole}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td data-label="Action">
                        <span className={`badge audit-cat-${item.category || 'system'}`}>
                          {actionLabel(item.action)}
                        </span>
                      </td>
                      <td className="audit-details" data-label="Details">
                        <span>{item.details || item.targetLabel || '—'}</span>
                      </td>
                      <td style={{ textAlign: 'right' }} data-label="Delete">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm audit-del-btn"
                          onClick={() => deleteOne(item._id)}
                          title="Delete this log entry"
                          aria-label="Delete audit log entry"
                        >
                          <IconTrash size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="audit-pager">
          <span className="audit-pager-info">
            {data.total === 0
              ? '0 entries'
              : `Showing ${(data.page - 1) * limit + 1}–${Math.min(data.page * limit, data.total)} of ${data.total}`}
          </span>
          <div className="audit-pager-btns">
            <button
              type="button"
              className="btn btn-sm"
              disabled={page <= 1 || loading}
              onClick={() => goToPage(page - 1)}
            >
              Previous
            </button>
            <span className="audit-page-num">
              Page {data.page} / {data.totalPages}
            </span>
            <button
              type="button"
              className="btn btn-sm"
              disabled={page >= data.totalPages || loading}
              onClick={() => goToPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmClear}
        title={category === 'all' ? 'Clear all audit logs?' : `Clear "${category}" logs?`}
        message="This action permanently removes these activity entries and cannot be undone."
        confirmLabel="Delete logs"
        danger
        busy={clearing}
        onConfirm={confirmClearLogs}
        onCancel={() => !clearing && setConfirmClear(false)}
      />
    </div>
  );
}
