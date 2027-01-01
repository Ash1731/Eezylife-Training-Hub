import { useCallback, useEffect, useState } from 'react';
import api, { getCached, setCached } from '../api.js';
import { useToast } from '../components/Toast.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import CustomSelect from '../components/CustomSelect.jsx';
import { IconTrash } from '../components/Icons.jsx';

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'auth', label: 'Auth' },
  { key: 'employee', label: 'Employees' },
  { key: 'training', label: 'Trainings' },
  { key: 'compliance', label: 'Compliance' },
];

function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function actionLabel(action = '') {
  return action.replace(/_/g, ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase());
}

const EMPTY_AUDIT = {
  items: [],
  total: 0,
  page: 1,
  totalPages: 1,
  counts: { all: 0, auth: 0, employee: 0, training: 0, compliance: 0 },
};

export default function AuditLogs({ search = '' }) {
  const toast = useToast();
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [data, setData] = useState(() => getCached('audit:default', EMPTY_AUDIT));
  const [loading, setLoading] = useState(() => (getCached('audit:default', EMPTY_AUDIT)?.items || []).length === 0);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async (targetPage = page, targetCat = category, targetLimit = limit, q = search) => {
    if (data.items.length === 0) setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: String(targetLimit),
        category: targetCat,
      });
      if (q.trim()) params.set('q', q.trim());
      const res = await api.get(`/admin/audit-logs?${params.toString()}`);
      setData(res.data);
      if (targetPage === 1 && targetCat === 'all' && targetLimit === 10 && !q.trim()) {
        setCached('audit:default', res.data);
      }
    } catch {
      toast?.error('Could not load audit logs.');
    } finally {
      setLoading(false);
    }
  }, [page, category, limit, search, toast, data.items.length]);

  useEffect(() => {
    setPage(1);
    load(1, category, limit, search);
  }, [category, limit, search]); // eslint-disable-line react-hooks/exhaustive-deps

  function goToPage(nextPage) {
    setPage(nextPage);
    load(nextPage, category, limit, search);
  }

  async function deleteOne(id) {
    try {
      await api.delete(`/admin/audit-logs/${id}`);
      toast?.success('Audit entry deleted.');
      const nextPage = data.items.length === 1 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      load(nextPage, category, limit, search);
    } catch {
      toast?.error('Could not delete audit entry.');
    }
  }

  function clearLogs() {
    setConfirmClear(true);
  }

  async function confirmClearLogs() {
    setClearing(true);
    try {
      const params = category === 'all' ? '' : `?category=${category}`;
      const res = await api.delete(`/admin/audit-logs${params}`);
      toast?.success(`Deleted ${res.data.deleted} audit log${res.data.deleted === 1 ? '' : 's'}.`);
      setConfirmClear(false);
      setPage(1);
      load(1, category, limit, search);
    } catch {
      toast?.error('Could not clear audit logs.');
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="audit-section">
      <div className="page-header">
        <div>
          <h1>Audit Logs</h1>
          <p className="page-subtitle">
            Activity history across sign-ins, employees, trainings, and compliance updates.
          </p>
        </div>
        <div className="audit-header-actions">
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
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={clearLogs}
            disabled={data.total === 0}
          >
            <IconTrash size={14} />
            {category === 'all' ? 'Clear all' : `Clear ${category}`}
          </button>
        </div>
      </div>

      <div className="chip-row" style={{ marginBottom: 14 }}>
        {CATEGORIES.map(c => (
          <button
            key={c.key}
            type="button"
            className={`chip${category === c.key ? ' active' : ''}`}
            onClick={() => setCategory(c.key)}
          >
            {c.label}
            <span className="chip-count">{data.counts[c.key] || 0}</span>
          </button>
        ))}
      </div>

      <div className="audit-card">
        <div className="audit-scroll">
          <table>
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
                data.items.map(item => (
                  <tr key={item._id}>
                    <td className="audit-time">{formatTime(item.createdAt)}</td>
                    <td>
                      <strong className="audit-actor">{item.actorName || 'System'}</strong>
                      <div className="audit-actor-sub">
                        {item.actorEmail || item.actorRole}
                      </div>
                    </td>
                    <td>
                      <span className={`badge audit-cat-${item.category}`}>
                        {actionLabel(item.action)}
                      </span>
                    </td>
                    <td className="audit-details">
                      <span>{item.details || item.targetLabel || '—'}</span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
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
                ))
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
