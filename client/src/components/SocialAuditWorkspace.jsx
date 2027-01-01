import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  computeSocialSummary,
  createEmptySocialData,
  SOCIAL_SECTIONS,
} from '../utils/socialConfig';
import { buildSocialReport, buildSocialReportData } from '../utils/socialReport';
import { IconDownload, IconEye, IconPlus, IconX } from './Icons.jsx';

const readFileAsDataUrl = (file) =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });

function SocialPreviewModal({
  open,
  onClose,
  accountName,
  auditorName,
  portalLabel,
  data,
  onDownloadWord,
  busyDocx,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const report = useMemo(
    () => (open ? buildSocialReportData({ brand: accountName, data }) : null),
    [open, accountName, data],
  );

  if (!open || !report) return null;

  return createPortal(
    <div className="aa-report-overlay" onClick={onClose}>
      <div className="aa-report-toolbar noprint" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            &larr; Back to Editor
          </button>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#2e1a2e' }}>
            Social Media Audit Report Preview
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={() => window.print()}>
            Print / Save as PDF
          </button>
          <button type="button" className="btn btn-sm btn-primary" disabled={busyDocx} onClick={onDownloadWord}>
            <IconDownload size={14} /> {busyDocx ? 'Creating Word Report…' : 'Download Word Report (.docx)'}
          </button>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close preview">
            <IconX size={14} />
          </button>
        </div>
      </div>

      <div className="aa-report-sheet aa-bk-preview-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="aa-report-banner aa-bk-preview-banner">
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', opacity: 0.85, textTransform: 'uppercase' }}>
              Eezylife Systems · Social Media Audit Report
            </div>
            <h1 style={{ margin: '4px 0 6px', fontSize: 24 }}>{accountName} Social Media Audit Report</h1>
            <div style={{ fontSize: 13, opacity: 0.92 }}>
              <strong>Brand:</strong> {accountName}
              {auditorName ? <> &nbsp;|&nbsp; <strong>Auditor:</strong> {auditorName}</> : null}
              &nbsp;|&nbsp; <strong>Report Date:</strong> {report.date}
            </div>
          </div>
          <div className="aa-bk-preview-meta-pill">{portalLabel}</div>
        </div>

        <div className="aa-bk-preview-sec">
          <h3>1. Executive summary</h3>
          <div className="aa-bk-preview-table-wrap">
            <table className="aa-bk-preview-table">
              <thead>
                <tr>
                  <th>Area</th>
                  <th>Position</th>
                </tr>
              </thead>
              <tbody>
                {report.executiveRows.map(([k, v]) => (
                  <tr key={k}>
                    <td><strong>{k}</strong></td>
                    <td>{String(v === 0 ? 0 : v || '-')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {report.sectionDetails.map((sec, idx) => (
          <div className="aa-bk-preview-sec" key={sec.key}>
            <h3>{idx + 2}. {sec.title}</h3>

            {sec.tables.length > 0 ? (
              sec.tables.map((tbl, tIdx) => (
                <div className="aa-bk-preview-table-wrap" key={tIdx}>
                  <table className="aa-bk-preview-table">
                    <thead>
                      <tr>
                        {tbl.head.map((h) => <th key={h}>{h}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {tbl.rows.map((cells, rIdx) => (
                        <tr key={rIdx}>
                          {cells.map((c, cIdx) => (
                            <td key={cIdx}>{String(c === 0 ? 0 : c || '-')}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))
            ) : (
              <p className="aa-bk-preview-analysis">Not provided</p>
            )}

            {sec.chartData && (() => {
              const maxVal = Math.max(...sec.chartData.items.map(([, val]) => val), 1);
              return (
                <div className="aa-bk-preview-chart">
                  <strong>{sec.chartData.title}</strong>
                  <div className="aa-bk-preview-bars">
                    {sec.chartData.items.map(([lbl, val], bIdx) => (
                      <div className="aa-bk-preview-bar-row" key={bIdx}>
                        <span className="aa-bk-bar-lbl">{lbl}</span>
                        <div className="aa-bk-bar-track">
                          <div className="aa-bk-bar-fill" style={{ width: `${Math.max(4, (val / maxVal) * 100)}%` }} />
                        </div>
                        <span className="aa-bk-bar-val">{val.toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {sec.remarks && (
              <p style={{ margin: 0, fontSize: 13, color: '#2e1a2e' }}>
                <strong>Auditor note:</strong> {sec.remarks}
              </p>
            )}
          </div>
        ))}

        <div className="aa-bk-preview-sec">
          <h3>11. Action plan</h3>
          {report.actions.length > 0 ? (
            <div className="aa-bk-preview-table-wrap">
              <table className="aa-bk-preview-table">
                <thead>
                  <tr>
                    <th>Priority</th>
                    <th>Action</th>
                    <th>When</th>
                  </tr>
                </thead>
                <tbody>
                  {report.actions.map(([p, txt, when]) => (
                    <tr key={p}>
                      <td>#{p}</td>
                      <td>{txt}</td>
                      <td><strong>{when}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="aa-bk-preview-analysis">No actions flagged from the details provided.</p>
          )}
        </div>

        <div className="aa-bk-preview-sec">
          <h3>12. Information still needed</h3>
          {report.missing.length > 0 ? (
            <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, display: 'grid', gap: 4 }}>
              {report.missing.map((m) => <li key={m}>{m}</li>)}
            </ul>
          ) : (
            <p className="aa-bk-preview-analysis">All sections have been filled.</p>
          )}
        </div>

        {report.sectionDetails.some((s) => s.shots?.length > 0) && (
          <div className="aa-bk-preview-sec">
            <h3>Annexure: Screenshots</h3>
            {report.sectionDetails
              .filter((s) => s.shots?.length > 0)
              .map((s) => (
                <div key={s.key} style={{ display: 'grid', gap: 8 }}>
                  <strong style={{ fontSize: 13.5 }}>{s.title}</strong>
                  <div className="aa-bk-preview-shots">
                    {s.shots.map((src, sIdx) => (
                      <img key={sIdx} src={src} alt={`${s.title} screenshot ${sIdx + 1}`} />
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

export default function SocialAuditWorkspace({
  accountName,
  auditorName,
  portalName = 'Instagram',
  socialData,
  onChangeSocialData,
  onSaveAudit,
  onBackToSetup,
  onNewAudit,
  saving,
  activeId,
  showPreview,
  onOpenPreview,
  onClosePreview,
  toast,
}) {
  const [busyDocx, setBusyDocx] = useState(false);
  const [activeKey, setActiveKey] = useState('all');
  const [localPreview, setLocalPreview] = useState(false);

  const previewOpen = showPreview !== undefined ? showPreview : localPreview;
  const openPreviewModal = () => (onOpenPreview ? onOpenPreview() : setLocalPreview(true));
  const closePreviewModal = () => (onClosePreview ? onClosePreview() : setLocalPreview(false));

  const safeData = useMemo(() => {
    const base = createEmptySocialData();
    SOCIAL_SECTIONS.forEach(([k]) => {
      if (socialData && socialData[k]) {
        const s = socialData[k];
        base[k] = {
          rows: Array.isArray(s.rows) && s.rows.length ? s.rows : [{}],
          shots: Array.isArray(s.shots) ? s.shots : [],
          remarks: String(s.remarks || ''),
        };
      }
    });
    return base;
  }, [socialData]);

  const summary = useMemo(() => computeSocialSummary(safeData), [safeData]);

  function updateSection(key, updater) {
    const prev = safeData[key] || { rows: [{}], shots: [], remarks: '' };
    const nextSec = { ...prev, ...updater(prev) };
    onChangeSocialData({ ...safeData, [key]: nextSec });
  }

  async function addShots(key, fileList) {
    const imgs = [...(fileList || [])].filter((f) => f.type?.startsWith('image/'));
    if (!imgs.length) return;
    const urls = await Promise.all(imgs.map(readFileAsDataUrl));
    updateSection(key, (s) => ({ shots: [...(s.shots || []), ...urls].slice(0, 12) }));
  }

  async function handleDownloadWord() {
    setBusyDocx(true);
    try {
      const blob = await buildSocialReport({
        brand: accountName,
        data: safeData,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${accountName.replace(/[^\w -]/g, '').trim() || 'Brand'} Social Media Audit Report.docx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
      toast?.success('Social Media Word report (.docx) downloaded!');
    } catch (err) {
      toast?.error(err?.message || 'Could not generate Social Media Word report.');
    } finally {
      setBusyDocx(false);
    }
  }

  const visibleSections = activeKey === 'all'
    ? SOCIAL_SECTIONS
    : SOCIAL_SECTIONS.filter(([k]) => k === activeKey);

  return (
    <div className="aa-bk-workspace">
      {/* Live Social Media Executive Scorecard matching Blinkit & Amazon theme */}
      <div className="card aa-bk-hero-card">
        <div className="aa-bk-hero-top">
          <div className="aa-bk-brand-block">
            <div className="aa-bk-pill-badge">
              <span className="aa-bk-dot" />
              {portalName.toUpperCase()} · SOCIAL MEDIA AUDIT
            </div>
            <div className="aa-bk-title-row">
              <h2>{accountName}</h2>
              {summary.platformsReviewed > 0 && (
                <span className="badge info">{summary.platformsReviewed} Platform{summary.platformsReviewed > 1 ? 's' : ''}</span>
              )}
            </div>
            <p className="muted" style={{ margin: '2px 0 0', fontSize: 12.5 }}>
              Auditor: <strong>{auditorName || 'Team'}</strong> · {summary.completedModules}/{summary.totalModules} modules filled · {summary.shotsCount} screenshots
            </p>
          </div>

          <div className="aa-bk-actions">
            <div className="aa-bk-btn-row">
              <button type="button" className="btn btn-sm" onClick={onBackToSetup}>
                ← Change Portal
              </button>
              <button type="button" className="btn btn-sm" onClick={onNewAudit}>
                <IconPlus size={13} /> New Audit
              </button>
              <button type="button" className="btn btn-sm" onClick={openPreviewModal}>
                <IconEye size={14} /> Preview / PDF Report
              </button>
              <button type="button" className="btn btn-sm aa-excel-btn" disabled={busyDocx} onClick={handleDownloadWord}>
                <IconDownload size={14} /> {busyDocx ? 'Building .docx…' : 'Word Report (.docx)'}
              </button>
              <button type="button" className="btn btn-sm btn-primary" disabled={saving} onClick={onSaveAudit}>
                {saving ? 'Saving…' : activeId ? 'Update Audit' : 'Save Audit'}
              </button>
            </div>
          </div>
        </div>

        {/* KPI Metric Strip */}
        <div className="aa-bk-kpi-grid">
          <div className="aa-bk-kpi">
            <span>Platforms</span>
            <strong>{summary.platformsReviewed}</strong>
            <small>Reviewed in audit</small>
          </div>
          <div className="aa-bk-kpi">
            <span>Total Followers</span>
            <strong>{summary.totalFollowers.toLocaleString('en-IN')}</strong>
            <small>Current follower base</small>
          </div>
          <div className="aa-bk-kpi">
            <span>Engagement Rate</span>
            <strong>{summary.engagementRate !== null ? `${summary.engagementRate.toFixed(1)}%` : '—'}</strong>
            <small>{summary.totalReach ? `${summary.totalReach.toLocaleString('en-IN')} reach` : 'No reach logged'}</small>
          </div>
          <div className="aa-bk-kpi">
            <span>Paid Ad Spend</span>
            <strong>₹{summary.adSpend.toLocaleString('en-IN')}</strong>
            <small>{summary.adRevenue ? `₹${summary.adRevenue.toLocaleString('en-IN')} rev` : 'No ad data'}</small>
          </div>
          <div className="aa-bk-kpi">
            <span>Ad ROAS</span>
            <strong>{summary.adRoas !== null ? `${summary.adRoas.toFixed(2)}x` : '—'}</strong>
            <small>Return on ad spend</small>
          </div>
          <div className="aa-bk-kpi">
            <span>Completed</span>
            <strong>{summary.completedModules} / {summary.totalModules}</strong>
            <small>{summary.shotsCount} screenshots</small>
          </div>
        </div>

        {/* Quick Module Filter Tabs */}
        <div className="aa-bk-nav">
          <button
            type="button"
            className={`aa-bk-nav-pill ${activeKey === 'all' ? 'active' : ''}`}
            onClick={() => setActiveKey('all')}
          >
            All 9 Modules ({summary.completedModules}/9)
          </button>
          {SOCIAL_SECTIONS.map(([k, title], idx) => {
            const cnt = summary.sectionCounts[k] || 0;
            return (
              <button
                key={k}
                type="button"
                className={`aa-bk-nav-pill ${activeKey === k ? 'active' : ''} ${cnt > 0 ? 'filled' : ''}`}
                onClick={() => setActiveKey(activeKey === k ? 'all' : k)}
              >
                {idx + 1}. {title} {cnt > 0 ? `(${cnt})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* 9 Social Media Audit Modules */}
      <div className="aa-bk-sections-list">
        {visibleSections.map(([key, title, cols]) => {
          const s = safeData[key] || { rows: [{}], shots: [], remarks: '' };
          const setCell = (rowIdx, col, value) =>
            updateSection(key, (prev) => ({
              rows: prev.rows.map((r, i) => (i === rowIdx ? { ...r, [col]: value } : r)),
            }));
          const modNumber = SOCIAL_SECTIONS.findIndex(([k2]) => k2 === key) + 1;
          const isFilled = (summary.sectionCounts[key] || 0) > 0;

          return (
            <section
              className={`card aa-bk-section-card ${isFilled ? 'is-filled' : ''}`}
              key={key}
              onPaste={(e) => addShots(key, e.clipboardData?.files)}
            >
              <div className="aa-bk-sec-head">
                <div>
                  <span className="aa-bk-sec-num">Module {modNumber} of 9</span>
                  <h3>{title}</h3>
                </div>
                {isFilled && <span className="aa-bk-hint-pill">{s.rows.length} row{s.rows.length > 1 ? 's' : ''}</span>}
              </div>

              <div className="aa-bk-rows">
                {s.rows.map((row, i) => (
                  <div className="aa-bk-row" key={i}>
                    <div className="aa-bk-grid">
                      {cols.map((c) => {
                        const [name, options] = c.split(':');
                        return (
                          <label className="aa-bk-field" key={name}>
                            {name}
                            {options ? (
                              <select value={row[name] || ''} onChange={(e) => setCell(i, name, e.target.value)}>
                                <option value="">Select</option>
                                {options.split('|').map((o) => (
                                  <option key={o} value={o}>{o}</option>
                                ))}
                              </select>
                            ) : (
                              <input
                                value={row[name] || ''}
                                onChange={(e) => setCell(i, name, e.target.value)}
                                placeholder={`Enter ${name.toLowerCase()}`}
                              />
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="aa-bk-row-controls">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => updateSection(key, (p) => ({ rows: [...p.rows, {}] }))}
                >
                  + Add row
                </button>
                {s.rows.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => updateSection(key, (p) => ({ rows: p.rows.slice(0, -1) }))}
                  >
                    Remove last row
                  </button>
                )}
              </div>

              <div className="aa-bk-notes-shots">
                <label className="aa-bk-field">
                  Auditor Remarks
                  <textarea
                    rows={2}
                    placeholder="Add observations, hooks, or campaign recommendations…"
                    value={s.remarks || ''}
                    onChange={(e) => {
                      const remarks = e.target.value;
                      updateSection(key, () => ({ remarks }));
                    }}
                  />
                </label>

                <div>
                  <label className="aa-bk-drop">
                    + Upload screenshots (or click section &amp; press Ctrl+V)
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      hidden
                      onChange={(e) => {
                        addShots(key, e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {(s.shots || []).length > 0 && (
                    <div className="aa-bk-thumbs">
                      {s.shots.map((src, shotIdx) => (
                        <button
                          type="button"
                          key={shotIdx}
                          title="Click to remove screenshot"
                          onClick={() =>
                            updateSection(key, (p) => ({
                              shots: p.shots.filter((_, nIdx) => nIdx !== shotIdx),
                            }))
                          }
                        >
                          <img src={src} alt={`${title} screenshot ${shotIdx + 1}`} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Bottom Action Bar */}
      <div className="card aa-bk-footer-bar">
        <div className="muted" style={{ fontSize: 13 }}>
          <strong>{summary.completedModules} / {summary.totalModules} modules populated</strong> · Ready to preview report, save to database, or export Word (.docx) report.
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={openPreviewModal}>
            <IconEye size={15} /> Preview / Print PDF Report
          </button>
          <button type="button" className="btn aa-excel-btn" disabled={busyDocx} onClick={handleDownloadWord}>
            <IconDownload size={15} /> {busyDocx ? 'Creating Word Report…' : 'Download Word Report (.docx)'}
          </button>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={onSaveAudit}>
            {saving ? 'Saving…' : activeId ? 'Update Saved Audit' : 'Save Audit'}
          </button>
        </div>
      </div>

      {/* Live Social Preview Modal */}
      <SocialPreviewModal
        open={previewOpen}
        onClose={closePreviewModal}
        accountName={accountName}
        auditorName={auditorName}
        portalLabel={`${portalName} · Social Media`}
        data={safeData}
        onDownloadWord={handleDownloadWord}
        busyDocx={busyDocx}
      />
    </div>
  );
}
