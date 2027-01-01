import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { buildCompetitorExcel, buildCompetitorWordReport } from '../utils/competitorReport';
import { IconDownload, IconEye, IconPlus, IconTrash, IconX } from './Icons.jsx';

const makeBlankItem = () => ({
  id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  asin: '',
  name: '',
  price: '',
  rating: '',
  reviews: '',
  shots: [],
});

const readAsDataUrl = (file) =>
  new Promise((ok) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.readAsDataURL(file);
  });

const num = (v) => parseFloat(String(v ?? '').replace(/[^0-9.-]/g, '')) || 0;
const rs = (v) => '₹' + Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const avg = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

const METRICS = [
  ['price', 'Price (₹)'],
  ['rating', 'Rating'],
  ['reviews', 'Reviews'],
];

function analyseCompetitors(items, weights = { price: 35, rating: 35, reviews: 30 }) {
  const wP = Number(weights.price) || 0;
  const wR = Number(weights.rating) || 0;
  const wV = Number(weights.reviews) || 0;

  const list = items
    .map((p, i) => ({
      ...p,
      mine: i === 0,
      label: p.asin || p.name || `Product ${i + 1}`,
      price: num(p.price),
      rating: num(p.rating),
      reviews: num(p.reviews),
    }))
    .filter((p) => p.price > 0 && p.rating > 0 && p.rating <= 5 && p.reviews >= 0 && p.asin);

  if (!list.length) return { ranked: [], insights: [] };

  const lowPrice = Math.min(...list.map((p) => p.price));
  const maxReviews = Math.max(...list.map((p) => p.reviews), 1);

  const ranked = list
    .map((p) => {
      const score = Math.round(
        (wP * lowPrice) / p.price +
          (wR * p.rating) / 5 +
          (wV * Math.log(p.reviews + 1)) / Math.log(maxReviews + 1),
      );
      return { ...p, score };
    })
    .sort((a, b) => b.score - a.score);

  const me = ranked.find((p) => p.mine);
  const others = ranked.filter((p) => !p.mine);
  if (!me || !others.length) return { ranked, insights: [] };

  const avgCompPrice = avg(others.map((p) => p.price));
  const avgCompRating = avg(others.map((p) => p.rating));
  const maxCompReviews = Math.max(...others.map((p) => p.reviews));
  const priceGapPct = ((me.price - avgCompPrice) / avgCompPrice) * 100;

  const insights = [
    `Your product ranks #${ranked.indexOf(me) + 1} of ${ranked.length} with a competitiveness score of ${me.score}/100.`,
    `Price is ${Math.abs(priceGapPct).toFixed(1)}% ${priceGapPct > 0 ? 'above' : 'below'} the competitor average of ${rs(Math.round(avgCompPrice))}.` +
      (priceGapPct > 10 ? ' Consider testing a coupon, deal badge, or strengthening image/A+ value justification.' : ''),
    `Rating is ${me.rating}★ vs competitor average ${avgCompRating.toFixed(1)}★.` +
      (me.rating < avgCompRating ? ' Audit 1–3 star reviews and resolve recurring product or packaging complaints.' : ' Highlight strong buyer rating in main visual & A+ comparison.'),
    me.reviews < maxCompReviews
      ? `You need ${(maxCompReviews - me.reviews).toLocaleString('en-IN')} more reviews to match the category leader — use Amazon Request a Review & Vine where eligible.`
      : 'You lead or match every tracked competitor in total review volume.',
  ];

  return { ranked, insights, avgCompPrice, avgCompRating, maxCompReviews };
}

export default function CompetitorAnalysisWorkspace({
  products = [],
  selectedBrand = null,
  toast,
}) {
  const [items, setItems] = useState([makeBlankItem(), makeBlankItem()]);
  const [weights, setWeights] = useState({ price: 35, rating: 35, reviews: 30 });
  const [busyXlsx, setBusyXlsx] = useState(false);
  const [busyDocx, setBusyDocx] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const scopedProducts = useMemo(() => {
    if (!selectedBrand) return products;
    const match = products.filter(
      (p) => String(p.brandName || '').trim().toLowerCase() === selectedBrand.trim().toLowerCase(),
    );
    return match.length ? match : products;
  }, [products, selectedBrand]);

  const updateItem = (id, fn) => {
    setItems((all) => all.map((p) => (p.id === id ? { ...p, ...fn(p) } : p)));
  };

  function fillFromTrackedAsin(id, productId) {
    const found = products.find((p) => p._id === productId);
    if (!found) return;
    updateItem(id, () => ({
      asin: found.asin || '',
      name: found.title || found.brandName || '',
      price: found.sellingPrice > 0 ? String(found.sellingPrice) : found.mrp > 0 ? String(found.mrp) : '',
      rating: found.rating > 0 ? String(found.rating) : '',
      reviews: found.reviewCount >= 0 ? String(found.reviewCount) : '',
    }));
    toast?.success(`Loaded ${found.asin} metrics from Seller Hub`);
  }

  async function addShots(id, fileList) {
    const imgs = [...(fileList || [])].filter((f) => f.type?.startsWith('image/'));
    if (!imgs.length) return;
    const urls = await Promise.all(imgs.map(readAsDataUrl));
    updateItem(id, (p) => ({ shots: [...(p.shots || []), ...urls].slice(0, 8) }));
  }

  const { ranked, insights } = useMemo(() => analyseCompetitors(items, weights), [items, weights]);
  const myRanked = ranked.find((p) => p.mine);
  const myRankPos = myRanked ? ranked.indexOf(myRanked) + 1 : null;

  useEffect(() => {
    if (!previewOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setPreviewOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewOpen]);

  async function handleDownloadExcel() {
    if (!ranked.length) return toast?.warning('Enter ASIN, Price, Rating, and Reviews first.');
    setBusyXlsx(true);
    try {
      const blob = await buildCompetitorExcel({ ranked, insights, items, weights });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selectedBrand ? `${selectedBrand.replace(/[^\w -]/g, '')} ` : ''}Competitor Analysis.xlsx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
      toast?.success('Downloaded Competitor Analysis Excel workbook (.xlsx)!');
    } catch (err) {
      toast?.error(err?.message || 'Could not generate Excel workbook.');
    } finally {
      setBusyXlsx(false);
    }
  }

  async function handleDownloadWord() {
    if (!ranked.length) return toast?.warning('Enter ASIN, Price, Rating, and Reviews first.');
    setBusyDocx(true);
    try {
      const blob = await buildCompetitorWordReport({ brandName: selectedBrand || '', ranked, insights, items });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selectedBrand ? `${selectedBrand.replace(/[^\w -]/g, '')} ` : ''}Competitor Analysis Report.docx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
      toast?.success('Downloaded Competitor Analysis Word report (.docx)!');
    } catch (err) {
      toast?.error(err?.message || 'Could not generate Word report.');
    } finally {
      setBusyDocx(false);
    }
  }

  return (
    <div className="aa-bk-workspace">
      {/* Top Scorecard Card matching Eezylife Berry Plum UI */}
      <div className="card aa-bk-hero-card">
        <div className="aa-bk-hero-top">
          <div className="aa-bk-brand-block">
            <div className="aa-bk-pill-badge">
              <span className="aa-bk-dot" />
              COMPETITOR BENCHMARKING · AMAZON.IN
            </div>
            <div className="aa-bk-title-row">
              <h2>{selectedBrand ? `${selectedBrand} — Competitor Analysis` : 'Competitor Analysis Matrix'}</h2>
              {myRankPos && (
                <span className={`badge ${myRankPos === 1 ? 'completed' : 'info'}`}>
                  Your Rank: #{myRankPos} of {ranked.length}
                </span>
              )}
            </div>
            <p className="muted" style={{ margin: '2px 0 0', fontSize: 12.5 }}>
              Compare your ASIN against direct competitors by Price, Rating &amp; Reviews — auto-loads tracked ASINs or paste screenshots (`Ctrl+V`).
            </p>
          </div>

          <div className="aa-bk-actions">
            <div className="aa-bk-btn-row">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setItems((prev) => [...prev, makeBlankItem()])}
              >
                <IconPlus size={13} /> Add Competitor
              </button>
              <button
                type="button"
                className="btn btn-sm"
                disabled={!ranked.length}
                onClick={() => setPreviewOpen(true)}
              >
                <IconEye size={14} /> Preview / PDF Report
              </button>
              <button
                type="button"
                className="btn btn-sm aa-excel-btn"
                disabled={!ranked.length || busyDocx}
                onClick={handleDownloadWord}
              >
                <IconDownload size={14} /> {busyDocx ? 'Building .docx…' : 'Word Report (.docx)'}
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={!ranked.length || busyXlsx}
                onClick={handleDownloadExcel}
              >
                <IconDownload size={14} /> {busyXlsx ? 'Building .xlsx…' : 'Excel Workbook (.xlsx)'}
              </button>
            </div>
          </div>
        </div>

        {/* KPI Summary Strip */}
        <div className="aa-bk-kpi-grid">
          <div className="aa-bk-kpi">
            <span>Products Compared</span>
            <strong>{items.length}</strong>
            <small>{ranked.length} valid ASINs scored</small>
          </div>
          <div className="aa-bk-kpi">
            <span>Your Score</span>
            <strong>{myRanked ? `${myRanked.score}/100` : '—'}</strong>
            <small>{myRankPos ? `Rank #${myRankPos} overall` : 'Add your ASIN & 1+ competitor'}</small>
          </div>
          <div className="aa-bk-kpi">
            <span>Lowest Price</span>
            <strong>{ranked.length ? rs(Math.min(...ranked.map((r) => r.price))) : '—'}</strong>
            <small>Price weight: {weights.price}%</small>
          </div>
          <div className="aa-bk-kpi">
            <span>Top Rating</span>
            <strong>{ranked.length ? `${Math.max(...ranked.map((r) => r.rating)).toFixed(1)}★` : '—'}</strong>
            <small>Rating weight: {weights.rating}%</small>
          </div>
          <div className="aa-bk-kpi">
            <span>Leader Reviews</span>
            <strong>{ranked.length ? Math.max(...ranked.map((r) => r.reviews)).toLocaleString('en-IN') : '—'}</strong>
            <small>Reviews weight: {weights.reviews}%</small>
          </div>
        </div>

        {/* Adjustable Score Weights */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', fontSize: 12.5, color: '#563054' }}>
          <strong>Score Weights:</strong>
          {[
            ['price', 'Price'],
            ['rating', 'Rating'],
            ['reviews', 'Reviews'],
          ].map(([k, lbl]) => (
            <label key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
              {lbl}
              <input
                type="number"
                min="0"
                max="100"
                value={weights[k]}
                onChange={(e) => setWeights((w) => ({ ...w, [k]: Number(e.target.value) || 0 }))}
                style={{ width: 60, padding: '4px 6px', borderRadius: 7, border: '1px solid #d8bfd9', fontSize: 12 }}
              />
            </label>
          ))}
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setWeights({ price: 35, rating: 35, reviews: 30 })}
          >
            Reset (35/35/30)
          </button>
        </div>
      </div>

      {/* Product & Competitor Entry Cards */}
      <div className="aa-bk-sections-list">
        {items.map((p, idx) => {
          const isMine = idx === 0;
          const validAsin = /^[A-Z0-9]{10}$/.test(p.asin);
          return (
            <section
              className={`card aa-bk-section-card ${validAsin && p.price && p.rating ? 'is-filled' : ''}`}
              key={p.id}
              onPaste={(e) => addShots(p.id, e.clipboardData?.files)}
            >
              <div className="aa-bk-sec-head">
                <div>
                  <span className="aa-bk-sec-num">{isMine ? 'Benchmark Baseline' : `Competitor #${idx}`}</span>
                  <h3>{isMine ? 'Your Product (Baseline)' : `Competitor ${idx}`}</h3>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {scopedProducts.length > 0 && (
                    <select
                      className="audit-limit-select"
                      value=""
                      onChange={(e) => {
                        if (e.target.value) fillFromTrackedAsin(p.id, e.target.value);
                      }}
                      title="Auto-fill from Seller Hub tracked ASIN"
                    >
                      <option value="">Import tracked ASIN…</option>
                      {scopedProducts.map((sp) => (
                        <option key={sp._id} value={sp._id}>
                          {sp.asin} · {sp.brandName} ({sp.sellingPrice > 0 ? `₹${sp.sellingPrice}` : 'No SP'})
                        </option>
                      ))}
                    </select>
                  )}
                  {validAsin && (
                    <a
                      href={`https://www.amazon.in/dp/${p.asin}`}
                      target="_blank"
                      rel="noreferrer"
                      className="badge amz-asin-pill"
                    >
                      Open {p.asin} ↗
                    </a>
                  )}
                  {idx > 1 && (
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => setItems((prev) => prev.filter((x) => x.id !== p.id))}
                      title="Remove competitor"
                    >
                      <IconTrash size={13} /> Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="aa-bk-grid">
                {[
                  ['asin', 'ASIN (10 chars)', 'B09...'],
                  ['name', 'Product Title / Name', 'Enter product name'],
                  ['price', 'Selling Price (₹)', '499'],
                  ['rating', 'Rating (out of 5)', '4.3'],
                  ['reviews', 'Total Reviews', '250'],
                ].map(([k, label, ph]) => (
                  <label className="aa-bk-field" key={k}>
                    {label}
                    <input
                      value={p[k]}
                      placeholder={ph}
                      onChange={(e) => {
                        const v = e.target.value;
                        updateItem(p.id, () => ({ [k]: k === 'asin' ? v.toUpperCase().trim() : v }));
                      }}
                    />
                  </label>
                ))}
              </div>

              <div className="aa-bk-notes-shots" style={{ gridTemplateColumns: '1fr' }}>
                <div>
                  <label className="aa-bk-drop">
                    + Upload screenshots (or click card &amp; press Ctrl+V)
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      hidden
                      onChange={(e) => {
                        addShots(p.id, e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {(p.shots || []).length > 0 && (
                    <div className="aa-bk-thumbs">
                      {p.shots.map((src, sIdx) => (
                        <button
                          type="button"
                          key={sIdx}
                          title="Click to remove screenshot"
                          onClick={() => updateItem(p.id, (x) => ({ shots: x.shots.filter((_, j) => j !== sIdx) }))}
                        >
                          <img src={src} alt={`Screenshot ${sIdx + 1}`} />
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

      {/* Analysis Findings & Comparison Visuals */}
      {insights.length === 0 ? (
        <div className="card" style={{ padding: 18, borderColor: '#dec7e0', background: '#faf5fa', color: '#563054', fontSize: 13.5 }}>
          Enter <strong>ASIN, Price (₹), Rating, and Reviews</strong> for your product and at least one competitor above (or select from your tracked Seller Hub ASINs) to generate live competitive rankings and insights.
        </div>
      ) : (
        <>
          <div className="card aa-bk-section-card is-filled">
            <div className="aa-bk-sec-head">
              <div>
                <span className="aa-bk-sec-num">Competitive Intelligence</span>
                <h3>Automated Actionable Findings</h3>
              </div>
            </div>
            <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 6, fontSize: 13.5, color: '#2e1a2e' }}>
              {insights.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>

          <div className="aa-bk-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
            {METRICS.map(([k, title]) => {
              const maxVal = Math.max(...ranked.map((x) => x[k]), 1);
              return (
                <div className="card" key={k} style={{ padding: 18, display: 'grid', gap: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 15, color: '#2e1a2e' }}>{title}</h3>
                  {ranked.map((p) => (
                    <div key={p.id} style={{ display: 'grid', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                        <span style={{ fontWeight: p.mine ? 700 : 500, color: p.mine ? '#563054' : '#475569' }}>
                          {p.label}{p.mine ? ' (You)' : ''}
                        </span>
                        <strong>{k === 'price' ? rs(p[k]) : p[k].toLocaleString('en-IN')}</strong>
                      </div>
                      <div style={{ height: 9, borderRadius: 999, background: '#f2e4f3', overflow: 'hidden' }}>
                        <div
                          style={{
                            height: '100%',
                            borderRadius: 999,
                            width: `${Math.max(4, (p[k] / maxVal) * 100)}%`,
                            background: p.mine ? 'linear-gradient(90deg, #563054, #9d71e8)' : '#94a3b8',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          <div className="card" style={{ padding: 18, display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 16, color: '#2e1a2e' }}>Overall Ranking</h3>
              <span className="muted" style={{ fontSize: 12 }}>
                Weights: Price {weights.price} · Rating {weights.rating} · Reviews {weights.reviews}
              </span>
            </div>
            <div className="aa-bk-preview-table-wrap">
              <table className="aa-bk-preview-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>ASIN</th>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Rating</th>
                    <th>Reviews</th>
                    <th>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {ranked.map((p, i) => (
                    <tr key={p.id} style={p.mine ? { background: '#faf5fa', fontWeight: 700 } : undefined}>
                      <td><strong>#{i + 1}</strong></td>
                      <td>{p.asin}</td>
                      <td>{p.name || p.label} {p.mine ? '(You)' : ''}</td>
                      <td>{rs(p.price)}</td>
                      <td>{p.rating}★</td>
                      <td>{p.reviews.toLocaleString('en-IN')}</td>
                      <td><strong>{p.score}/100</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card aa-bk-footer-bar">
            <div className="muted" style={{ fontSize: 13 }}>
              <strong>{ranked.length} ASINs compared</strong> · Export live Excel formula workbook, Word report, or PDF preview.
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn" onClick={() => setPreviewOpen(true)}>
                <IconEye size={15} /> Preview / Print PDF Report
              </button>
              <button type="button" className="btn aa-excel-btn" disabled={busyDocx} onClick={handleDownloadWord}>
                <IconDownload size={15} /> {busyDocx ? 'Creating Word…' : 'Word Report (.docx)'}
              </button>
              <button type="button" className="btn btn-primary" disabled={busyXlsx} onClick={handleDownloadExcel}>
                <IconDownload size={15} /> {busyXlsx ? 'Creating Excel…' : 'Excel Workbook (.xlsx)'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Preview / PDF Modal */}
      {previewOpen && ranked.length > 0 && createPortal(
        <div className="aa-report-overlay" onClick={() => setPreviewOpen(false)}>
          <div className="aa-report-toolbar noprint" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-sm" onClick={() => setPreviewOpen(false)}>
                &larr; Back to Editor
              </button>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#2e1a2e' }}>
                Competitor Analysis Report Preview
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-sm" onClick={() => window.print()}>
                Print / Save as PDF
              </button>
              <button type="button" className="btn btn-sm aa-excel-btn" disabled={busyDocx} onClick={handleDownloadWord}>
                <IconDownload size={14} /> Word (.docx)
              </button>
              <button type="button" className="btn btn-sm btn-primary" disabled={busyXlsx} onClick={handleDownloadExcel}>
                <IconDownload size={14} /> Excel (.xlsx)
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setPreviewOpen(false)} aria-label="Close">
                <IconX size={14} />
              </button>
            </div>
          </div>

          <div className="aa-report-sheet aa-bk-preview-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="aa-report-banner aa-bk-preview-banner">
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', opacity: 0.85, textTransform: 'uppercase' }}>
                  Eezylife Systems · Competitive Intelligence
                </div>
                <h1 style={{ margin: '4px 0 6px', fontSize: 24 }}>
                  {selectedBrand ? `${selectedBrand} Competitor Analysis Report` : 'Amazon.in Competitor Analysis Report'}
                </h1>
                <div style={{ fontSize: 13, opacity: 0.92 }}>
                  <strong>Report Date:</strong> {new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })} &nbsp;|&nbsp; <strong>ASINs Scored:</strong> {ranked.length}
                </div>
              </div>
              <div className="aa-bk-preview-meta-pill">Amazon.in Benchmarking</div>
            </div>

            {insights.length > 0 && (
              <div className="aa-bk-preview-sec">
                <h3>1. Key Findings</h3>
                <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13.5, display: 'grid', gap: 5 }}>
                  {insights.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </div>
            )}

            <div className="aa-bk-preview-sec">
              <h3>2. Competitive Ranking</h3>
              <div className="aa-bk-preview-table-wrap">
                <table className="aa-bk-preview-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>ASIN</th>
                      <th>Product</th>
                      <th>Price</th>
                      <th>Rating</th>
                      <th>Reviews</th>
                      <th>Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ranked.map((p, idx) => (
                      <tr key={p.id}>
                        <td><strong>#{idx + 1}</strong></td>
                        <td>{p.asin}</td>
                        <td>{p.mine ? '(Yours) ' : ''}{p.name || p.label}</td>
                        <td>{rs(p.price)}</td>
                        <td>{p.rating}</td>
                        <td>{p.reviews.toLocaleString('en-IN')}</td>
                        <td><strong>{p.score}/100</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {items.some((p) => (p.shots || []).length > 0) && (
              <div className="aa-bk-preview-sec">
                <h3>Annexure: Screenshots</h3>
                {items.filter((p) => (p.shots || []).length > 0).map((p) => (
                  <div key={p.id} style={{ display: 'grid', gap: 8 }}>
                    <strong style={{ fontSize: 13.5 }}>{p.asin || p.name || 'Product'}</strong>
                    <div className="aa-bk-preview-shots">
                      {p.shots.map((src, idx) => (
                        <img key={idx} src={src} alt={`Screenshot ${idx + 1}`} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
