import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import api, { getCached, setCached } from '../api.js';
import { useToast } from '../components/Toast.jsx';
import {
  IconCheckCircle,
  IconAlertTriangle,
  IconAlertCircle,
  IconDownload,
  IconTrash,
  IconPlus,
  IconUpload,
  IconEye,
  IconX,
  IconEdit,
} from '../components/Icons.jsx';
import { exportAccountAuditWorkbook } from '../utils/excelExport.js';

const CHANNELS = [
  ['ecom', 'E-Commerce'],
  ['quick', 'Quick Commerce'],
  ['social', 'Social Media'],
];

const YES_NO_PARTLY = ['Yes', 'No', 'Partly'];
const RATINGS = ['Good', 'Needs work', 'Critical'];

const AUDIT_SECTIONS = [
  {
    title: 'Account health',
    fields: [['Account health rating'], ['Policy violations'], ['Late shipment rate / ODR']],
  },
  {
    title: 'Performance notifications',
    fields: [['Open notifications'], ['Action pending', YES_NO_PARTLY]],
  },
  {
    title: 'Payment structure',
    fields: [['Settlement cycle'], ['Referral, closing and shipping fees'], ['Pending or held payments']],
  },
  {
    title: 'Listing optimization',
    fields: [
      ['Titles optimized', YES_NO_PARTLY],
      ['Bullets and description', YES_NO_PARTLY],
      ['Images as per guidelines', YES_NO_PARTLY],
      ['Search keywords added', YES_NO_PARTLY],
    ],
  },
  {
    title: 'Variations',
    fields: [['Variations created correctly', YES_NO_PARTLY], ['Broken or orphan ASINs']],
  },
  {
    title: 'Competitor analysis',
    fields: [['Top competitors'], ['Price comparison'], ['Gaps found']],
  },
  {
    title: 'Brand store',
    fields: [['Brand registry', YES_NO_PARTLY], ['Store live', YES_NO_PARTLY]],
  },
  {
    title: 'A+ content and videos',
    fields: [['Proper A+ content', YES_NO_PARTLY], ['Product videos', YES_NO_PARTLY]],
  },
  {
    title: 'Ratings and reviews',
    fields: [['Average rating'], ['Total reviews'], ['Main complaints']],
  },
  {
    title: 'Account level',
    fields: [['Current level', ['Basic', 'Standard', 'Advanced', 'Premium']]],
  },
  {
    title: 'Fulfilment',
    fields: [['Products sold through', ['Easy Ship', 'FBA', 'Both', 'Self Ship']], ['FBA share of sales (%)']],
  },
  {
    title: 'Return reasons',
    fields: [['Return rate (%)'], ['Top return reasons']],
  },
  {
    title: 'Category check',
    fields: [['Products in correct category', YES_NO_PARTLY], ['Wrongly listed ASINs']],
  },
  {
    title: 'Customer voice',
    fields: [['Poor / very poor listings'], ['Common feedback']],
  },
  {
    title: 'Ads optimization',
    fields: [['Ad spend'], ['ACoS (%)'], ['ROAS'], ['Wasted keywords']],
  },
  {
    title: 'Brand metrics',
    fields: [['Awareness'], ['Consideration'], ['Purchased']],
    shots: ['Awareness', 'Consideration', 'Purchased'],
  },
];

const RECOMMENDED_ACTIONS = {
  'Account health': 'Clear policy violations first, then bring shipping and defect metrics back within Amazon targets.',
  'Performance notifications': 'Reply to every open notification with a plan of action before its deadline.',
  'Payment structure': 'Reconcile settlements against fees and raise cases for held or missing payments.',
  'Listing optimization': 'Rewrite titles and bullets, add backend keywords and replace non-compliant images.',
  'Variations': 'Fix parent-child mapping and merge orphan ASINs so reviews and traffic are shared.',
  'Competitor analysis': 'Compare price, content and offers with top competitors and close the largest gaps.',
  'Brand store': 'Complete Brand Registry and publish a store organised by category and best sellers.',
  'A+ content and videos': 'Add A+ content and a product video, starting with the best-selling ASINs.',
  'Ratings and reviews': 'Fix the causes behind repeated complaints and request reviews through approved tools.',
  'Account level': 'Review what is needed to reach the next service level and whether it is worth the fee.',
  'Fulfilment': 'Move fast-moving products to FBA where margins allow, to improve delivery speed.',
  'Return reasons': 'Group returns by reason and fix listing accuracy, quality or packaging.',
  'Category check': 'Correct wrongly listed ASINs, as category affects visibility and fees.',
  'Customer voice': 'Work on Poor and Very Poor listings before they are suppressed.',
  'Ads optimization': 'Add negative keywords, pause wasted spend and move budget to converting terms.',
  'Brand metrics': 'Grow awareness with brand ads, consideration with better pages, purchases with offers and retargeting.',
};

const toNum = val => {
  const n = parseFloat(String(val ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? n : NaN;
};

const METRIC_RULES = [
  ['ACoS (%)', v => toNum(v) > 30, 'ACoS is above 30%, so ads may be eating into margin.'],
  ['ROAS', v => toNum(v) < 3, 'ROAS is below 3, so ad returns are weak.'],
  ['Return rate (%)', v => toNum(v) > 10, 'Return rate is above 10%.'],
  ['Average rating', v => toNum(v) < 4, 'Average rating is below 4 stars, which can hurt conversion.'],
  ['Action pending', v => v && v !== 'No', 'Notifications still need action.'],
];

function analyzeSection(sec, entry = {}) {
  const findings = [];
  for (const [fieldName, options] of sec.fields) {
    const val = entry.values?.[fieldName];
    if (!val) continue;
    if (options?.includes('Partly') && fieldName !== 'Action pending' && val !== 'Yes') {
      findings.push(`${fieldName}: ${val === 'No' ? 'missing' : 'only partly done'}.`);
    }
    for (const [targetField, predicate, msg] of METRIC_RULES) {
      if (targetField === fieldName && predicate(val)) {
        findings.push(msg);
      }
    }
  }
  return findings;
}

const sectionDomId = title => `aa-${title.replace(/\W+/g, '-').toLowerCase()}`;

function compressImageFile(file) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round((img.width || 800) * scale));
        canvas.height = Math.max(1, Math.round((img.height || 600) * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => resolve(String(reader.result || ''));
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

const DRAFT_KEY = 'eezylife_account_audit_draft_v1';

export default function AccountAudit({ user, employees = [], isAdmin = false, isVisible = true }) {
  const toast = useToast();
  const [savedList, setSavedList] = useState(() => getCached('account-audits') || []);
  const [loadingList, setLoadingList] = useState(() => !getCached('account-audits'));
  const [saving, setSaving] = useState(false);
  const [loadingAuditId, setLoadingAuditId] = useState('');

  // Active audit state
  const [activeId, setActiveId] = useState(null);
  const [accountName, setAccountName] = useState(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw).accountName || '' : '';
    } catch {
      return '';
    }
  });
  const [auditorName, setAuditorName] = useState(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return (raw ? JSON.parse(raw).auditorName : '') || user?.name || '';
    } catch {
      return user?.name || '';
    }
  });
  const [channels, setChannels] = useState(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw && JSON.parse(raw).channels ? JSON.parse(raw).channels : { ecom: true, quick: false, social: false };
    } catch {
      return { ecom: true, quick: false, social: false };
    }
  });
  const [sectionData, setSectionData] = useState(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw && JSON.parse(raw).sectionData ? JSON.parse(raw).sectionData : {};
    } catch {
      return {};
    }
  });

  const [step, setStep] = useState(() => (accountName.trim() ? 'audit' : 'setup'));
  const [sectionFilter, setSectionFilter] = useState('all'); // 'all' | 'issues' | 'unrated'
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  // Sync draft to localStorage while working on unsaved/new audit
  useEffect(() => {
    if (activeId) return;
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ accountName, auditorName, channels, sectionData }),
      );
    } catch {
      // ignore quota errors from large pasted screenshots in localStorage
    }
  }, [activeId, accountName, auditorName, channels, sectionData]);

  async function fetchSavedList(silent = false) {
    if (!silent) setLoadingList(true);
    try {
      const { data } = await api.get('/account-audits');
      const arr = Array.isArray(data) ? data : [];
      setSavedList(arr);
      setCached('account-audits', arr);
    } catch {
      // keep cached view
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    if (!isVisible) return;
    fetchSavedList(Boolean(getCached('account-audits')));
  }, [isVisible]);

  // Suggest quick brand pills from user/employees department or existing saved brands
  const quickBrandSuggestions = useMemo(() => {
    const set = new Set();
    savedList.forEach(a => a.accountName && set.add(a.accountName));
    employees.forEach(e => e.assignedTopic && set.add(e.assignedTopic));
    return [...set].slice(0, 8);
  }, [savedList, employees]);

  function updateSection(title, updater) {
    setSectionData(prev => {
      const cur = prev[title] || {};
      return { ...prev, [title]: { ...cur, ...updater(cur) } };
    });
  }

  async function addShots(secTitle, group, files) {
    const imgs = [...(files || [])].filter(f => f.type?.startsWith('image/'));
    if (!imgs.length) return;
    const encoded = await Promise.all(imgs.map(compressImageFile));
    updateSection(secTitle, cur => ({
      shots: {
        ...(cur.shots || {}),
        [group]: [...(cur.shots?.[group] || []), ...encoded].slice(0, 8),
      },
    }));
    toast?.success(`Added ${encoded.length} screenshot${encoded.length > 1 ? 's' : ''} to ${secTitle}`);
  }

  function removeShot(secTitle, group, idx) {
    updateSection(secTitle, cur => ({
      shots: {
        ...(cur.shots || {}),
        [group]: (cur.shots?.[group] || []).filter((_, i) => i !== idx),
      },
    }));
  }

  // Metrics summary
  const summary = useMemo(() => {
    let good = 0;
    let needsWork = 0;
    let critical = 0;
    let shots = 0;
    for (const sec of AUDIT_SECTIONS) {
      const entry = sectionData[sec.title];
      if (!entry) continue;
      if (entry.status === 'Good') good += 1;
      else if (entry.status === 'Needs work') needsWork += 1;
      else if (entry.status === 'Critical') critical += 1;
      for (const arr of Object.values(entry.shots || {})) {
        if (Array.isArray(arr)) shots += arr.length;
      }
    }
    const rated = good + needsWork + critical;
    const healthScore = rated > 0 ? Math.round((good * 100 + needsWork * 50) / rated) : null;
    return { good, needsWork, critical, rated, total: AUDIT_SECTIONS.length, healthScore, shots };
  }, [sectionData]);

  const channelsAnswered = CHANNELS.every(([k]) => channels[k] !== undefined);
  const selectedChannelNames = CHANNELS.filter(([k]) => channels[k]).map(([, label]) => label);

  const visibleSections = useMemo(() => {
    return AUDIT_SECTIONS.filter(sec => {
      const entry = sectionData[sec.title] || {};
      if (sectionFilter === 'issues') {
        return entry.status === 'Critical' || entry.status === 'Needs work' || analyzeSection(sec, entry).length > 0;
      }
      if (sectionFilter === 'unrated') {
        return !entry.status;
      }
      return true;
    });
  }, [sectionData, sectionFilter]);

  async function saveAudit() {
    if (!accountName.trim()) {
      toast?.warning('Enter an Account / Brand name before saving.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        accountName: accountName.trim(),
        auditorName: auditorName.trim() || user?.name || '',
        channels,
        sections: sectionData,
      };
      let saved;
      if (activeId) {
        const { data } = await api.put(`/account-audits/${activeId}`, payload);
        saved = data;
        toast?.success(`Updated audit for ${saved.accountName}`);
      } else {
        const { data } = await api.post('/account-audits', payload);
        saved = data;
        setActiveId(saved._id);
        toast?.success(`Saved audit for ${saved.accountName}`);
      }
      fetchSavedList(true);
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not save audit.');
    } finally {
      setSaving(false);
    }
  }

  async function openSavedAudit(id) {
    setLoadingAuditId(id);
    try {
      const { data } = await api.get(`/account-audits/${id}`);
      setActiveId(data._id);
      setAccountName(data.accountName || '');
      setAuditorName(data.auditorName || data.auditor?.name || '');
      setChannels(data.channels || { ecom: true, quick: false, social: false });
      setSectionData(data.sections || {});
      setStep('audit');
      setShowSavedDrawer(false);
      toast?.info(`Loaded audit for ${data.accountName}`);
    } catch {
      toast?.error('Failed to load audit.');
    } finally {
      setLoadingAuditId('');
    }
  }

  async function deleteSavedAudit(item) {
    if (!window.confirm(`Delete saved audit for "${item.accountName}"?`)) return;
    try {
      await api.delete(`/account-audits/${item._id}`);
      const next = savedList.filter(x => x._id !== item._id);
      setSavedList(next);
      setCached('account-audits', next);
      if (activeId === item._id) setActiveId(null);
      toast?.success('Audit deleted.');
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not delete audit.');
    }
  }

  function startNewAudit() {
    setActiveId(null);
    setAccountName('');
    setAuditorName(user?.name || '');
    setChannels({ ecom: true, quick: false, social: false });
    setSectionData({});
    localStorage.removeItem(DRAFT_KEY);
    setStep('setup');
    setShowSavedDrawer(false);
  }

  function handleExportExcel() {
    if (!accountName.trim()) {
      toast?.warning('Enter an Account / Brand name to export.');
      return;
    }
    try {
      exportAccountAuditWorkbook({
        accountName: accountName.trim(),
        auditorName: auditorName.trim() || user?.name || 'Eezylife Team',
        channels: selectedChannelNames,
        sectionsMeta: AUDIT_SECTIONS,
        sectionData,
        analyzeSection,
        recommendedActions: RECOMMENDED_ACTIONS,
      });
      toast?.success('Downloaded formatted Excel (.xlsx) Account Audit report!');
    } catch (err) {
      toast?.error(err?.message || 'Failed to generate Excel workbook.');
    }
  }

  return (
    <div className="aa-wrap">
      {/* Hero Banner */}
      <div className="aa-hero card">
        <div className="aa-hero-left">
          <div className="aa-hero-badge">Eezylife Systems · Seller Intelligence</div>
          <h1>Account Audit</h1>
          <p>Check seller account health across 16 marketplace pillars, detect gaps automatically, attach screenshots, and export formatted Excel &amp; PDF action plans.</p>
        </div>
        <div className="aa-hero-actions">
          <button
            type="button"
            className="btn btn-sm aa-hero-btn"
            onClick={() => setShowSavedDrawer(s => !s)}
          >
            Saved Audits ({savedList.length})
          </button>
          {activeId && (
            <button type="button" className="btn btn-sm aa-hero-btn" onClick={startNewAudit}>
              <IconPlus size={14} /> New Audit
            </button>
          )}
          {accountName.trim() && (
            <>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={saveAudit}
                disabled={saving}
              >
                {saving ? 'Saving...' : activeId ? 'Update Audit' : 'Save Audit'}
              </button>
              <button
                type="button"
                className="btn btn-sm aa-excel-btn"
                onClick={handleExportExcel}
              >
                <IconDownload size={14} /> Export Excel (.xlsx)
              </button>
              <button
                type="button"
                className="btn btn-sm aa-hero-btn"
                onClick={() => setShowReportModal(true)}
              >
                <IconEye size={14} /> Preview / PDF
              </button>
            </>
          )}
        </div>
      </div>

      {/* Saved Audits Drawer */}
      {showSavedDrawer && (
        <div className="card aa-saved-panel">
          <div className="aa-saved-head">
            <div>
              <h3>Saved Brand Account Audits</h3>
              <p className="muted">Reopen, update, or export formatted Excel reports for any brand audit saved by the team.</p>
            </div>
            <button type="button" className="btn btn-sm" onClick={() => setShowSavedDrawer(false)}>
              <IconX size={14} /> Close
            </button>
          </div>
          {loadingList ? (
            <p className="muted" style={{ padding: '12px 0' }}>Loading saved audits...</p>
          ) : savedList.length === 0 ? (
            <p className="muted" style={{ padding: '12px 0' }}>No saved audits yet. Fill an audit below and click Save Audit.</p>
          ) : (
            <div className="aa-saved-grid">
              {savedList.map(item => {
                const canDelete = isAdmin || String(item.auditor?._id || item.auditor) === String(user?._id);
                const scoreColor = item.healthScore >= 75 ? '#15803d' : item.healthScore >= 45 ? '#b45309' : '#b91c1c';
                return (
                  <div key={item._id} className={`aa-saved-card ${activeId === item._id ? 'active' : ''}`}>
                    <div className="aa-saved-top">
                      <strong>{item.accountName}</strong>
                      <span className="aa-score-pill" style={{ color: scoreColor, borderColor: scoreColor }}>
                        {item.healthScore !== null && item.healthScore !== undefined ? `${item.healthScore}/100` : 'Draft'}
                      </span>
                    </div>
                    <div className="aa-saved-meta">
                      <span>By {item.auditorName || item.auditor?.name || 'Team'}</span>
                      <span>{item.ratedCount || 0}/{item.totalSections || 16} rated</span>
                      <span>{new Date(item.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                    </div>
                    <div className="aa-saved-pills">
                      <span className="aa-mini-pill good">{item.counts?.good || 0} Good</span>
                      <span className="aa-mini-pill warn">{item.counts?.needsWork || 0} Needs work</span>
                      <span className="aa-mini-pill crit">{item.counts?.critical || 0} Critical</span>
                    </div>
                    <div className="aa-saved-actions">
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        disabled={loadingAuditId === item._id}
                        onClick={() => openSavedAudit(item._id)}
                      >
                        <IconEdit size={13} /> {loadingAuditId === item._id ? 'Loading...' : 'Open'}
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => deleteSavedAudit(item)}
                          title="Delete saved audit"
                        >
                          <IconTrash size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Setup Card */}
      {step === 'setup' && (
        <div className="card aa-setup-card">
          <div className="aa-setup-grid">
            <div>
              <label className="aa-label">
                Account / Brand Name *
                <input
                  className="aa-input"
                  placeholder="e.g. Hira Sweets, Fanovation, Longway"
                  value={accountName}
                  onChange={e => setAccountName(e.target.value)}
                />
              </label>
              {quickBrandSuggestions.length > 0 && (
                <div className="aa-chip-row">
                  <span className="muted" style={{ fontSize: 12 }}>Quick pick:</span>
                  {quickBrandSuggestions.map(b => (
                    <button
                      key={b}
                      type="button"
                      className={`aa-chip ${accountName === b ? 'on' : ''}`}
                      onClick={() => setAccountName(b)}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="aa-label">
                Auditor Name
                <input
                  className="aa-input"
                  placeholder="Your name"
                  value={auditorName}
                  onChange={e => setAuditorName(e.target.value)}
                />
              </label>
            </div>
          </div>

          <div className="aa-channel-list">
            {CHANNELS.map(([key, label]) => (
              <div key={key} className="aa-channel-q">
                <span>Do you want to be live on <strong>{label}</strong>?</span>
                <div className="aa-yn-group">
                  {[true, false].map(val => (
                    <button
                      key={String(val)}
                      type="button"
                      className={`aa-pill-btn ${channels[key] === val ? 'on' : ''}`}
                      onClick={() => setChannels(prev => ({ ...prev, [key]: val }))}
                    >
                      {val ? 'Yes' : 'No'}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {channelsAnswered && (channels.quick || channels.social) && (
            <div className="aa-note">
              Note: Quick Commerce and Social Media checklists are marked for your roadmap; the 16-section E-Commerce marketplace checklist is ready below.
            </div>
          )}
          {channelsAnswered && !channels.ecom && (
            <div className="aa-note">
              Choose <strong>Yes</strong> for E-Commerce to run the marketplace account audit checklist.
            </div>
          )}

          <div className="aa-setup-footer">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!accountName.trim() || !channelsAnswered || !channels.ecom}
              onClick={() => setStep('audit')}
            >
              Start Account Audit &rarr;
            </button>
          </div>
        </div>
      )}

      {/* Main Audit Workspace */}
      {step === 'audit' && (
        <>
          {/* Sticky Summary & Progress Bar */}
          <div className="card aa-progress-bar">
            <div className="aa-progress-top">
              <div className="aa-account-info">
                <button type="button" className="btn btn-sm" onClick={() => setStep('setup')}>
                  &larr; Account Details
                </button>
                <div>
                  <h2 style={{ margin: 0, fontSize: 18 }}>{accountName}</h2>
                  <div className="muted" style={{ fontSize: 12 }}>
                    Auditor: <strong>{auditorName || user?.name || 'Team'}</strong> · Channels: {selectedChannelNames.join(', ') || 'E-Commerce'}
                  </div>
                </div>
              </div>

              <div className="aa-kpi-strip">
                <div className="aa-kpi-box">
                  <small>Health Score</small>
                  <strong style={{
                    color: summary.healthScore === null ? '#64748b' : summary.healthScore >= 75 ? '#15803d' : summary.healthScore >= 45 ? '#b45309' : '#b91c1c',
                  }}>
                    {summary.healthScore !== null ? `${summary.healthScore}/100` : '—'}
                  </strong>
                </div>
                <div className="aa-kpi-box good">
                  <small>Good</small>
                  <strong>{summary.good}</strong>
                </div>
                <div className="aa-kpi-box warn">
                  <small>Needs work</small>
                  <strong>{summary.needsWork}</strong>
                </div>
                <div className="aa-kpi-box crit">
                  <small>Critical</small>
                  <strong>{summary.critical}</strong>
                </div>
              </div>
            </div>

            <div className="aa-meter-row">
              <span><strong>{summary.rated}</strong> of <strong>{summary.total}</strong> sections rated · {summary.shots} screenshots attached</span>
              <div className="aa-filter-pills">
                {[
                  ['all', `All (${AUDIT_SECTIONS.length})`],
                  ['issues', `Gaps (${summary.needsWork + summary.critical})`],
                  ['unrated', `Unrated (${AUDIT_SECTIONS.length - summary.rated})`],
                ].map(([fKey, fLabel]) => (
                  <button
                    key={fKey}
                    type="button"
                    className={`aa-chip ${sectionFilter === fKey ? 'on' : ''}`}
                    onClick={() => setSectionFilter(fKey)}
                  >
                    {fLabel}
                  </button>
                ))}
              </div>
            </div>

            <progress className="aa-progress" value={summary.rated} max={summary.total} />

            <nav className="aa-jump-nav" aria-label="Jump to section">
              {AUDIT_SECTIONS.map(sec => {
                const st = sectionData[sec.title]?.status;
                return (
                  <button
                    key={sec.title}
                    type="button"
                    data-s={st || ''}
                    className="aa-jump-btn"
                    onClick={() => {
                      if (sectionFilter !== 'all') setSectionFilter('all');
                      setTimeout(() => {
                        document.getElementById(sectionDomId(sec.title))?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }, 40);
                    }}
                  >
                    {sec.title}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Audit Section Cards */}
          <div className="aa-sections-list">
            {visibleSections.length === 0 ? (
              <div className="card empty-state">
                <h3>No sections match this filter</h3>
                <p>Switch back to All Sections to see the full 16-pillar audit.</p>
              </div>
            ) : visibleSections.map((sec, idx) => {
              const entry = sectionData[sec.title] || {};
              const shotGroups = sec.shots || ['Screenshots'];
              const findings = analyzeSection(sec, entry);
              const recAction = RECOMMENDED_ACTIONS[sec.title];
              const showAdvice = (entry.status && entry.status !== 'Good') || findings.length > 0;

              return (
                <section
                  key={sec.title}
                  id={sectionDomId(sec.title)}
                  data-s={entry.status || ''}
                  className="card aa-sec-card"
                  onPaste={e => {
                    if (!sec.shots && e.clipboardData?.files?.length) {
                      addShots(sec.title, shotGroups[0], e.clipboardData.files);
                    }
                  }}
                >
                  <header className="aa-sec-head">
                    <div className="aa-sec-title-wrap">
                      <span className="aa-sec-num">{String(AUDIT_SECTIONS.findIndex(x => x.title === sec.title) + 1).padStart(2, '0')}</span>
                      <h3>{sec.title}</h3>
                    </div>
                    <div className="aa-status-group">
                      {RATINGS.map(rating => (
                        <button
                          key={rating}
                          type="button"
                          data-s={rating}
                          className={`aa-status-btn ${entry.status === rating ? 'on' : ''}`}
                          onClick={() => updateSection(sec.title, cur => ({
                            status: cur.status === rating ? '' : rating,
                          }))}
                        >
                          {rating === 'Good' && <IconCheckCircle size={14} />}
                          {rating === 'Needs work' && <IconAlertTriangle size={14} />}
                          {rating === 'Critical' && <IconAlertCircle size={14} />}
                          {rating}
                        </button>
                      ))}
                    </div>
                  </header>

                  {/* Parameter Grid */}
                  <div className="aa-fields-grid">
                    {sec.fields.map(([fieldName, options]) => {
                      const value = entry.values?.[fieldName] || '';
                      const onChange = e => {
                        const v = e.target.value;
                        updateSection(sec.title, cur => ({
                          values: { ...(cur.values || {}), [fieldName]: v },
                        }));
                      };
                      return (
                        <label key={fieldName} className="aa-field-label">
                          <span>{fieldName}</span>
                          {options ? (
                            <select className="aa-input" value={value} onChange={onChange}>
                              <option value="">Select</option>
                              {options.map(opt => (
                                <option key={opt} value={opt}>{opt}</option>
                              ))}
                            </select>
                          ) : (
                            <input
                              className="aa-input"
                              placeholder="Enter observation / metric"
                              value={value}
                              onChange={onChange}
                            />
                          )}
                        </label>
                      );
                    })}
                  </div>

                  {/* Auto-detected Gap Warning */}
                  {showAdvice && (
                    <div className={`aa-insight-box ${entry.status === 'Critical' ? 'crit' : 'warn'}`}>
                      {findings.length > 0 && (
                        <div>
                          <strong>Auto-detected flags:</strong> {findings.join(' · ')}
                        </div>
                      )}
                      {recAction && (
                        <div>
                          <strong>Recommended action:</strong> {recAction}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Remarks & Owner / Priority / Target Date */}
                  <div className="aa-action-meta">
                    <label className="aa-field-label aa-remarks-col">
                      <span>Remarks &amp; Action Plan</span>
                      <textarea
                        rows={2}
                        className="aa-input"
                        placeholder="Write concrete next steps, ASINs to fix, or observations..."
                        value={entry.remarks || ''}
                        onChange={e => {
                          const v = e.target.value;
                          updateSection(sec.title, () => ({ remarks: v }));
                        }}
                      />
                    </label>
                    <label className="aa-field-label">
                      <span>Priority</span>
                      <select
                        className="aa-input"
                        value={entry.priority || ''}
                        onChange={e => updateSection(sec.title, () => ({ priority: e.target.value }))}
                      >
                        <option value="">Auto ({entry.status === 'Critical' ? 'High' : entry.status === 'Needs work' ? 'Medium' : 'Low'})</option>
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </label>
                    <label className="aa-field-label">
                      <span>Owner</span>
                      <input
                        className="aa-input"
                        placeholder="Assignee name"
                        value={entry.owner || ''}
                        onChange={e => updateSection(sec.title, () => ({ owner: e.target.value }))}
                      />
                    </label>
                    <label className="aa-field-label">
                      <span>Target Date</span>
                      <input
                        type="date"
                        className="aa-input"
                        value={entry.dueDate || ''}
                        onChange={e => updateSection(sec.title, () => ({ dueDate: e.target.value }))}
                      />
                    </label>
                  </div>

                  {/* Screenshot Dropzones */}
                  <div className="aa-shots-grid">
                    {shotGroups.map(group => (
                      <div key={group}>
                        <label
                          className="aa-dropzone"
                          onDragOver={e => e.preventDefault()}
                          onDrop={e => {
                            e.preventDefault();
                            addShots(sec.title, group, e.dataTransfer.files);
                          }}
                        >
                          <IconUpload size={14} />
                          <span>
                            + Upload {sec.shots ? `${group} screenshot` : 'screenshots (or Ctrl+V inside card)'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            hidden
                            onChange={e => {
                              addShots(sec.title, group, e.target.files);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {(entry.shots?.[group]?.length || 0) > 0 && (
                          <div className="aa-thumbs">
                            {entry.shots[group].map((src, sIdx) => (
                              <button
                                key={sIdx}
                                type="button"
                                className="aa-thumb-btn"
                                title="Click to remove screenshot"
                                onClick={() => removeShot(sec.title, group, sIdx)}
                              >
                                <img src={src} alt={`${group} ${sIdx + 1}`} />
                                <span className="aa-thumb-remove">&times;</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Sticky Bottom Export Bar */}
          <div className="card aa-bottom-bar">
            <div className="muted" style={{ fontSize: 13 }}>
              <strong>{accountName}</strong> · Health Score: <strong>{summary.healthScore ?? '—'}/100</strong> ({summary.rated}/{summary.total} rated)
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={saveAudit} disabled={saving}>
                {saving ? 'Saving...' : activeId ? 'Update Audit' : 'Save Audit'}
              </button>
              <button type="button" className="btn aa-excel-btn" onClick={handleExportExcel}>
                <IconDownload size={15} /> Export Formatted Excel (.xlsx)
              </button>
              <button type="button" className="btn" onClick={() => setShowReportModal(true)}>
                <IconEye size={15} /> Preview / Print PDF Report
              </button>
            </div>
          </div>
        </>
      )}

      {/* Printable Report Preview Portal */}
      {showReportModal && createPortal(
        <div className="aa-report-overlay">
          <div className="aa-report-toolbar noprint">
            <button type="button" className="btn btn-sm" onClick={() => setShowReportModal(false)}>
              &larr; Back to Audit Editor
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-sm aa-excel-btn" onClick={handleExportExcel}>
                <IconDownload size={14} /> Export Excel (.xlsx)
              </button>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => window.print()}>
                Print / Save PDF
              </button>
            </div>
          </div>

          <div className="aa-report-sheet">
            <div className="aa-report-header">
              <div>
                <div className="aa-report-brand">EEZYLIFE SYSTEMS</div>
                <h1>{accountName}: Account Audit Report</h1>
                <p>
                  {new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })} · Auditor: {auditorName || user?.name || 'Eezylife Team'} · Channels: {selectedChannelNames.join(', ')}
                </p>
              </div>
              <div className="aa-report-scorebox">
                <small>HEALTH SCORE</small>
                <strong>{summary.healthScore !== null ? `${summary.healthScore}/100` : 'N/A'}</strong>
                <span>{summary.good} Good · {summary.needsWork} Needs work · {summary.critical} Critical</span>
              </div>
            </div>

            {AUDIT_SECTIONS.map(sec => {
              const entry = sectionData[sec.title] || {};
              const findings = analyzeSection(sec, entry);
              return (
                <section key={sec.title} className="aa-report-sec" data-s={entry.status || ''}>
                  <div className="aa-report-sec-head">
                    <h2>{sec.title}</h2>
                    <span className="aa-report-status" data-s={entry.status || ''}>
                      {entry.status || 'Not rated'}
                    </span>
                  </div>
                  <div className="aa-report-fields">
                    {sec.fields.map(([fName]) => (
                      <div key={fName}>
                        <strong>{fName}:</strong> {entry.values?.[fName] || 'Not filled'}
                      </div>
                    ))}
                  </div>
                  {findings.length > 0 && (
                    <p className="aa-report-flags"><strong>Findings:</strong> {findings.join(' ')}</p>
                  )}
                  {(entry.remarks || (entry.status && entry.status !== 'Good')) && (
                    <p className="aa-report-action">
                      <strong>Action Plan:</strong> {entry.remarks || RECOMMENDED_ACTIONS[sec.title]}
                      {entry.owner ? ` (Owner: ${entry.owner}` : ''}
                      {entry.dueDate ? `${entry.owner ? ', ' : ' ('}Due: ${entry.dueDate})` : entry.owner ? ')' : ''}
                    </p>
                  )}
                  <div className="aa-report-shots">
                    {Object.entries(entry.shots || {}).map(([group, arr]) =>
                      (arr || []).map((src, i) => (
                        <figure key={`${group}-${i}`}>
                          <img src={src} alt={`${group} ${i + 1}`} />
                          <figcaption>{group} #{i + 1}</figcaption>
                        </figure>
                      )),
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
