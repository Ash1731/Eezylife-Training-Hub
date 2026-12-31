import XLSX from 'xlsx-js-style';

const BORDER_THIN = {
  top: { style: 'thin', color: { rgb: 'CBD5E1' } },
  bottom: { style: 'thin', color: { rgb: 'CBD5E1' } },
  left: { style: 'thin', color: { rgb: 'CBD5E1' } },
  right: { style: 'thin', color: { rgb: 'CBD5E1' } },
};

const BORDER_HEADER = {
  top: { style: 'thin', color: { rgb: '0E2436' } },
  bottom: { style: 'medium', color: { rgb: '6D28D9' } },
  left: { style: 'thin', color: { rgb: '334155' } },
  right: { style: 'thin', color: { rgb: '334155' } },
};

const BORDER_TOTAL = {
  top: { style: 'medium', color: { rgb: '4C1D95' } },
  bottom: { style: 'double', color: { rgb: '4C1D95' } },
  left: { style: 'thin', color: { rgb: 'CBD5E1' } },
  right: { style: 'thin', color: { rgb: 'CBD5E1' } },
};

const STATUS_STYLES = {
  good: { fill: 'DCFCE7', text: '166534' },
  completed: { fill: 'DCFCE7', text: '166534' },
  optimized: { fill: 'DCFCE7', text: '166534' },
  'in stock': { fill: 'DCFCE7', text: '166534' },
  active: { fill: 'DCFCE7', text: '166534' },
  done: { fill: 'DCFCE7', text: '166534' },
  yes: { fill: 'DCFCE7', text: '166534' },
  low: { fill: 'DCFCE7', text: '166534' },
  'needs work': { fill: 'FEF3C7', text: '92400E' },
  partly: { fill: 'FEF3C7', text: '92400E' },
  moderate: { fill: 'FEF3C7', text: '92400E' },
  pending: { fill: 'FEF3C7', text: '92400E' },
  scheduled: { fill: 'FEF3C7', text: '92400E' },
  rescheduled: { fill: 'FEF3C7', text: '92400E' },
  medium: { fill: 'FEF3C7', text: '92400E' },
  critical: { fill: 'FEE2E2', text: '991B1B' },
  'out of stock': { fill: 'FEE2E2', text: '991B1B' },
  'no buy box': { fill: 'FEE2E2', text: '991B1B' },
  missed: { fill: 'FEE2E2', text: '991B1B' },
  no: { fill: 'FEE2E2', text: '991B1B' },
  poor: { fill: 'FEE2E2', text: '991B1B' },
  inactive: { fill: 'FEE2E2', text: '991B1B' },
  high: { fill: 'FEE2E2', text: '991B1B' },
  'not rated': { fill: 'F1F5F9', text: '475569' },
};

function sanitizeSheetName(name = 'Sheet1') {
  const cleaned = String(name || 'Sheet1').replace(/[\\/?*[\]:]/g, ' ').trim();
  return (cleaned || 'Sheet1').slice(0, 31);
}

function getStatusStyle(value) {
  const key = String(value ?? '').trim().toLowerCase();
  return STATUS_STYLES[key] || null;
}

function estimateRowHeight(rowValues, colWidths) {
  let maxLines = 1;
  rowValues.forEach((val, idx) => {
    const str = String(val ?? '');
    if (!str) return;
    const width = Math.max(8, (colWidths[idx]?.wch || 14) - 2);
    const lines = str.split(/\r?\n/).reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / width)), 0);
    if (lines > maxLines) maxLines = lines;
  });
  return Math.min(140, Math.max(21, maxLines * 15 + 6));
}

/**
 * Build a formatted XLSX worksheet from banner + structured columns & rows.
 * columnDefs: Array<{ header, width?, numFmt?, align?, statusBadge?, bold?, isPositiveNegative? }>
 */
export function buildFormattedSheet({
  title,
  subtitle = '',
  bannerColor = '1E1035',
  columns = [],
  rows = [],
  totalsRow = null,
}) {
  const colCount = Math.max(1, columns.length);
  const aoa = [];
  const merges = [];
  let headerRowIdx = 0;

  if (title) {
    aoa.push([title, ...Array(colCount - 1).fill('')]);
    if (colCount > 1) merges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: colCount - 1 } });
    headerRowIdx += 1;
  }

  if (subtitle) {
    const subIdx = aoa.length;
    aoa.push([subtitle, ...Array(colCount - 1).fill('')]);
    if (colCount > 1) merges.push({ s: { r: subIdx, c: 0 }, e: { r: subIdx, c: colCount - 1 } });
    headerRowIdx += 1;
  }

  // Blank spacer row before table headers if banner exists
  if (headerRowIdx > 0) {
    aoa.push(Array(colCount).fill(''));
    headerRowIdx += 1;
  }

  aoa.push(columns.map(c => c.header));
  const dataStartRow = aoa.length;

  rows.forEach(r => {
    aoa.push(columns.map((_, i) => (r[i] === undefined || r[i] === null ? '' : r[i])));
  });

  const totalsRowIdx = totalsRow ? aoa.length : -1;
  if (totalsRow) {
    aoa.push(columns.map((_, i) => (totalsRow[i] === undefined || totalsRow[i] === null ? '' : totalsRow[i])));
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  if (merges.length) ws['!merges'] = merges;

  // Compute smart column widths
  const colWidths = columns.map((col, idx) => {
    if (col.width) return { wch: col.width };
    let maxLen = String(col.header || '').length + 4;
    rows.forEach(r => {
      const str = String(r[idx] ?? '');
      const longestLine = str.split(/\r?\n/).reduce((m, l) => Math.max(m, l.length), 0);
      if (longestLine + 3 > maxLen) maxLen = longestLine + 3;
    });
    return { wch: Math.max(col.minWidth || 10, Math.min(col.maxWidth || 46, maxLen)) };
  });
  ws['!cols'] = colWidths;

  // Style banner & subtitle rows
  let rowCursor = 0;
  const rowHeights = [];
  if (title) {
    for (let c = 0; c < colCount; c++) {
      const ref = XLSX.utils.encode_cell({ r: rowCursor, c });
      if (!ws[ref]) ws[ref] = { t: 's', v: '' };
      ws[ref].s = {
        font: { name: 'Calibri', sz: 14, bold: true, color: { rgb: 'FFFFFF' } },
        fill: { fgColor: { rgb: bannerColor } },
        alignment: { vertical: 'center', horizontal: 'left', indent: 1 },
      };
    }
    rowHeights[rowCursor] = { hpt: 30 };
    rowCursor += 1;
  }

  if (subtitle) {
    for (let c = 0; c < colCount; c++) {
      const ref = XLSX.utils.encode_cell({ r: rowCursor, c });
      if (!ws[ref]) ws[ref] = { t: 's', v: '' };
      ws[ref].s = {
        font: { name: 'Calibri', sz: 10, italic: true, color: { rgb: '3B0764' } },
        fill: { fgColor: { rgb: 'F2E9FF' } },
        alignment: { vertical: 'center', horizontal: 'left', indent: 1 },
        border: { bottom: { style: 'thin', color: { rgb: 'D1B8FF' } } },
      };
    }
    rowHeights[rowCursor] = { hpt: 22 };
    rowCursor += 1;
  }

  if (headerRowIdx > rowCursor) {
    rowHeights[rowCursor] = { hpt: 10 };
  }

  // Style table header row
  for (let c = 0; c < colCount; c++) {
    const ref = XLSX.utils.encode_cell({ r: headerRowIdx, c });
    if (!ws[ref]) ws[ref] = { t: 's', v: '' };
    ws[ref].s = {
      font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: 'FFFFFF' } },
      fill: { fgColor: { rgb: '0E2436' } },
      alignment: { vertical: 'center', horizontal: columns[c]?.align || 'center', wrapText: true },
      border: BORDER_HEADER,
    };
  }
  rowHeights[headerRowIdx] = { hpt: 28 };

  // Style data rows
  rows.forEach((rawRow, rIdx) => {
    const absRow = dataStartRow + rIdx;
    const zebraFill = rIdx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
    for (let c = 0; c < colCount; c++) {
      const col = columns[c] || {};
      const ref = XLSX.utils.encode_cell({ r: absRow, c });
      const rawVal = rawRow[c];

      // Allow formula object { f: 'SUM(D5:D10)', t: 'n' }
      if (rawVal && typeof rawVal === 'object' && rawVal.f) {
        ws[ref] = { t: rawVal.t || 'n', f: rawVal.f };
      } else if (!ws[ref]) {
        ws[ref] = { t: 's', v: '' };
      }

      if (col.numFmt && typeof rawVal === 'number') {
        ws[ref].z = col.numFmt;
      }

      let fillRgb = zebraFill;
      let fontRgb = '0F172A';
      let isBold = Boolean(col.bold);

      if (col.statusBadge) {
        const badge = getStatusStyle(rawVal);
        if (badge) {
          fillRgb = badge.fill;
          fontRgb = badge.text;
          isBold = true;
        }
      } else if (col.isPositiveNegative && typeof rawVal === 'number') {
        if (rawVal > 0) {
          fillRgb = 'ECFDF5';
          fontRgb = '047857';
          isBold = true;
        } else if (rawVal < 0) {
          fillRgb = 'FEF2F2';
          fontRgb = 'B91C1C';
          isBold = true;
        }
      }

      ws[ref].s = {
        font: { name: 'Calibri', sz: 10, bold: isBold, color: { rgb: fontRgb } },
        fill: { fgColor: { rgb: fillRgb } },
        alignment: {
          vertical: 'center',
          horizontal: col.statusBadge ? 'center' : (col.align || (typeof rawVal === 'number' ? 'right' : 'left')),
          wrapText: true,
        },
        border: BORDER_THIN,
      };
    }
    rowHeights[absRow] = { hpt: estimateRowHeight(rawRow, colWidths) };
  });

  // Style Totals row
  if (totalsRowIdx >= 0 && totalsRow) {
    for (let c = 0; c < colCount; c++) {
      const col = columns[c] || {};
      const ref = XLSX.utils.encode_cell({ r: totalsRowIdx, c });
      const rawVal = totalsRow[c];
      if (rawVal && typeof rawVal === 'object' && rawVal.f) {
        ws[ref] = { t: rawVal.t || 'n', f: rawVal.f };
      } else if (!ws[ref]) {
        ws[ref] = { t: 's', v: '' };
      }
      if (col.numFmt && (typeof rawVal === 'number' || (rawVal && rawVal.f))) {
        ws[ref].z = col.numFmt;
      }
      ws[ref].s = {
        font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: '1E1035' } },
        fill: { fgColor: { rgb: 'EDE9FE' } },
        alignment: {
          vertical: 'center',
          horizontal: col.align || (typeof rawVal === 'number' || (rawVal && rawVal.f) ? 'right' : 'left'),
          wrapText: true,
        },
        border: BORDER_TOTAL,
      };
    }
    rowHeights[totalsRowIdx] = { hpt: 25 };
  }

  ws['!rows'] = rowHeights;

  // Enable AutoFilter on header row across all data rows
  if (rows.length > 0) {
    const startCol = XLSX.utils.encode_cell({ r: headerRowIdx, c: 0 });
    const endCol = XLSX.utils.encode_cell({ r: headerRowIdx + rows.length, c: colCount - 1 });
    ws['!autofilter'] = { ref: `${startCol}:${endCol}` };
  }

  return ws;
}

export function saveWorkbook(sheets, filename) {
  const wb = XLSX.utils.book_new();
  sheets.forEach(({ name, worksheet }) => {
    XLSX.utils.book_append_sheet(wb, worksheet, sanitizeSheetName(name));
  });
  const safeName = String(filename || 'export.xlsx').endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(wb, safeName);
}

/**
 * Simple helper to export any tabular report as a formatted single-sheet XLSX workbook
 */
export function exportStyledTableWorkbook({
  filename,
  sheetName = 'Data',
  title,
  subtitle = '',
  bannerColor = '1E1035',
  columns,
  rows,
  totalsRow = null,
}) {
  const ws = buildFormattedSheet({ title, subtitle, bannerColor, columns, rows, totalsRow });
  saveWorkbook([{ name: sheetName, worksheet: ws }], filename);
}

/**
 * Export Settlement Sheet in formatted Excel matching Eezylife / Amazon.in Settlement layout
 * Includes real Excel SUM formulas in the Totals row & INR currency formatting.
 */
export function exportSettlementWorkbook({ rows = [], computeProfit, filename }) {
  const today = new Date().toLocaleDateString('en-IN', { dateStyle: 'medium' });
  const dataStartExcelRow = 5; // Row 1 title, Row 2 subtitle, Row 3 spacer, Row 4 header, Row 5..N data
  const dataEndExcelRow = dataStartExcelRow + rows.length - 1;

  const columns = [
    { header: 'S.No', width: 7, align: 'center' },
    { header: 'Products', width: 34, bold: true },
    { header: 'Source / ASIN', width: 15, align: 'center' },
    { header: 'Product Yield (₹)', width: 17, numFmt: '₹#,##0', align: 'right' },
    { header: 'MRP (₹)', width: 14, numFmt: '₹#,##0', align: 'right' },
    { header: 'Selling Price (₹)', width: 16, numFmt: '₹#,##0', align: 'right', bold: true },
    { header: 'Referral Fee (₹)', width: 16, numFmt: '₹#,##0', align: 'right' },
    { header: 'Closing Fee (₹)', width: 15, numFmt: '₹#,##0', align: 'right' },
    { header: 'Shipping (₹)', width: 14, numFmt: '₹#,##0', align: 'right' },
    { header: 'Total Charges (₹)', width: 16, numFmt: '₹#,##0', align: 'right' },
    { header: '18% GST on Fee (₹)', width: 17, numFmt: '₹#,##0', align: 'right' },
    { header: 'Total Amazon Fee (₹)', width: 18, numFmt: '₹#,##0', align: 'right', bold: true },
    { header: 'Bank Settlement (inc GST)', width: 21, numFmt: '₹#,##0', align: 'right', bold: true },
    { header: 'Ads Spend (₹)', width: 15, numFmt: '₹#,##0', align: 'right' },
    { header: 'Net Settlement (₹)', width: 18, numFmt: '₹#,##0', align: 'right', bold: true },
    { header: 'Net Profit vs Yield (₹)', width: 20, numFmt: '₹#,##0;[Red]-₹#,##0', align: 'right', isPositiveNegative: true },
    { header: 'Margin %', width: 12, numFmt: '0.0"%"', align: 'right' },
  ];

  const sheetRows = rows.map((r, i) => {
    const c = computeProfit(r);
    return [
      i + 1,
      r.title || 'Untitled Product',
      r.source || 'Custom',
      Number(c.cogs) || 0,
      Number(r.mrp) || Number(c.price) || 0,
      Number(c.price) || 0,
      Math.round(c.referralFee || 0),
      Math.round(c.misc || 0),
      Math.round(c.shipping || 0),
      Math.round(c.amazonFeesExclGst || 0),
      Math.round(c.feeGst || 0),
      Math.round(c.totalAmazonFee || 0),
      Math.round(c.amazonSettlement || 0),
      Math.round(c.adFee || 0),
      Math.round(c.netSettlement || 0),
      Math.round(c.netProfit || 0),
      Number(c.marginPct) || 0,
    ];
  });

  const colLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q'];
  const totalsRow = rows.length
    ? [
        '',
        `TOTAL (${rows.length} Products)`,
        '',
        ...colLetters.slice(3, 16).map(col => ({ t: 'n', f: `SUM(${col}${dataStartExcelRow}:${col}${dataEndExcelRow})` })),
        { t: 'n', f: `IF(F${dataEndExcelRow + 1}>0, (P${dataEndExcelRow + 1}/F${dataEndExcelRow + 1})*100, 0)` },
      ]
    : null;

  const ws = buildFormattedSheet({
    title: 'PRICE LIST & AMAZON.IN SETTLEMENT SHEET — EEZYLIFE SYSTEMS',
    subtitle: `Generated: ${today}  |  Products: ${rows.length}  |  Amazon.in 2026 Referral Slab (<₹1,000 = 0% Referral) + 18% GST on Fees`,
    bannerColor: '1E1035',
    columns,
    rows: sheetRows,
    totalsRow,
  });

  saveWorkbook(
    [{ name: 'Settlement Sheet', worksheet: ws }],
    filename || `eezylife-settlement-sheet-${new Date().toISOString().slice(0, 10)}.xlsx`,
  );
}

/**
 * Multi-sheet formatted Account Audit workbook:
 *  Sheet 1: Executive Summary (KPIs + Section Scorecard)
 *  Sheet 2: Detailed Audit (All fields, observations, auto-diagnosis, action plans)
 *  Sheet 3: Action Plan (Prioritized Gaps — Critical & Needs work first)
 */
export function exportAccountAuditWorkbook({
  accountName,
  auditorName = '',
  channels = [],
  sectionsMeta = [],
  sectionData = {},
  analyzeSection,
  recommendedActions = {},
  pillarsMeta = [],
  brandSnapshot = null,
}) {
  const dateStr = new Date().toLocaleDateString('en-IN', { dateStyle: 'long' });
  const channelLabel = channels.length ? channels.join(', ') : 'E-Commerce';
  const rated = sectionsMeta.filter(s => sectionData[s.title]?.status);
  const countOf = st => rated.filter(s => sectionData[s.title]?.status === st).length;
  const goodCount = countOf('Good');
  const needsCount = countOf('Needs work');
  const critCount = countOf('Critical');
  const score = rated.length ? Math.round((goodCount * 100 + needsCount * 50) / rated.length) : null;

  // Sheet 1: Executive Summary (16-section Scorecard)
  const summaryRows = sectionsMeta.map((sec, idx) => {
    const entry = sectionData[sec.title] || {};
    const findings = analyzeSection ? analyzeSection(sec, entry) : [];
    const filledFields = sec.fields.filter(([k]) => String(entry.values?.[k] || '').trim()).length;
    const shotCount = Object.values(entry.shots || {}).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0);
    return [
      idx + 1,
      sec.pillar || 'General',
      sec.title,
      entry.status || 'Not rated',
      entry.priority || (entry.status === 'Critical' ? 'High' : entry.status === 'Needs work' ? 'Medium' : 'Low'),
      `${filledFields} / ${sec.fields.length}`,
      shotCount,
      findings.length ? findings.join(' ') : (entry.status === 'Good' ? 'No issues flagged' : 'Review observations'),
      entry.remarks || (entry.status && entry.status !== 'Good' ? (recommendedActions[sec.title] || '') : ''),
      entry.owner || '',
      entry.dueDate || '',
    ];
  });

  const wsSummary = buildFormattedSheet({
    title: `EEZYLIFE SYSTEMS · ACCOUNT AUDIT — ${String(accountName || 'Brand').toUpperCase()}`,
    subtitle: `Date: ${dateStr}  |  Auditor: ${auditorName || 'Eezylife Team'}  |  Channels: ${channelLabel}  |  Health Score: ${score !== null ? `${score}/100` : 'Not rated'} (${rated.length}/${sectionsMeta.length} rated · Good: ${goodCount}, Needs work: ${needsCount}, Critical: ${critCount})`,
    bannerColor: '1E1035',
    columns: [
      { header: '#', width: 5, align: 'center' },
      { header: 'Pillar', width: 22, bold: true },
      { header: 'Audit Section', width: 25, bold: true },
      { header: 'Status', width: 15, statusBadge: true },
      { header: 'Priority', width: 12, statusBadge: true },
      { header: 'Fields Filled', width: 13, align: 'center' },
      { header: 'Screenshots', width: 12, align: 'center' },
      { header: 'Auto-Diagnosis Findings', width: 40 },
      { header: 'Auditor Remarks & Action Plan', width: 44 },
      { header: 'Owner', width: 16 },
      { header: 'Target Date', width: 14, align: 'center' },
    ],
    rows: summaryRows,
  });

  // Pillar Breakdown sheet (when pillarsMeta is supplied)
  const pillarRows = (pillarsMeta || []).map(p => {
    const secs = sectionsMeta.filter(s => s.pillar === p.key);
    const rSecs = secs.filter(s => sectionData[s.title]?.status);
    const pGood = rSecs.filter(s => sectionData[s.title]?.status === 'Good').length;
    const pWarn = rSecs.filter(s => sectionData[s.title]?.status === 'Needs work').length;
    const pCrit = rSecs.filter(s => sectionData[s.title]?.status === 'Critical').length;
    const pScore = rSecs.length ? Math.round((pGood * 100 + pWarn * 50) / rSecs.length) : 0;
    const pillarBadge = !rSecs.length ? 'Not rated' : pScore >= 75 ? 'Good' : pScore >= 45 ? 'Needs work' : 'Critical';
    return [
      p.label,
      `${rSecs.length} / ${secs.length}`,
      pGood,
      pWarn,
      pCrit,
      rSecs.length ? `${pScore}%` : '—',
      pillarBadge,
      secs.map(s => s.title).join(', '),
    ];
  });
  if (brandSnapshot && brandSnapshot.totalAsins > 0) {
    pillarRows.push([
      `Live Amazon.in Hub Snapshot (${brandSnapshot.totalAsins} ASINs)`,
      `${brandSnapshot.totalAsins} Tracked`,
      brandSnapshot.inStockCount,
      brandSnapshot.lowLqsCount,
      brandSnapshot.stockIssueCount,
      `Avg LQS ${brandSnapshot.avgLqs}/100`,
      brandSnapshot.stockIssueCount > 0 ? 'Needs work' : 'Good',
      `Avg Rating ${brandSnapshot.avgRating}★ (${brandSnapshot.totalReviews} reviews) · FBA ${brandSnapshot.fbaSharePct}% · A+ ${brandSnapshot.aPlusPct}% · Video ${brandSnapshot.videoPct}%`,
    ]);
  }

  const wsPillars = pillarRows.length
    ? buildFormattedSheet({
        title: `PILLAR HEALTH SCORECARD — ${String(accountName || 'Brand').toUpperCase()}`,
        subtitle: `Departmental health summary across Compliance, Catalog Quality, Fulfilment & CX, and Growth`,
        bannerColor: '4C1D95',
        columns: [
          { header: 'Health Pillar / Metric', width: 32, bold: true },
          { header: 'Sections Rated', width: 15, align: 'center' },
          { header: 'Good', width: 10, align: 'right' },
          { header: 'Needs Work', width: 12, align: 'right' },
          { header: 'Critical', width: 10, align: 'right' },
          { header: 'Pillar Score', width: 14, align: 'center', bold: true },
          { header: 'Health Status', width: 14, statusBadge: true },
          { header: 'Included Sections / Live Notes', width: 52 },
        ],
        rows: pillarRows,
      })
    : null;

  // Sheet 2: Detailed Field-Level Audit
  const detailRows = [];
  sectionsMeta.forEach((sec, idx) => {
    const entry = sectionData[sec.title] || {};
    const findings = analyzeSection ? analyzeSection(sec, entry).join(' ') : '';
    const recAction = entry.status && entry.status !== 'Good' ? (recommendedActions[sec.title] || '') : '';
    sec.fields.forEach(([fieldName], fIdx) => {
      detailRows.push([
        idx + 1,
        sec.title,
        entry.status || 'Not rated',
        fieldName,
        entry.values?.[fieldName] || 'Not reviewed',
        fIdx === 0 ? findings : '',
        fIdx === 0 ? (entry.remarks || recAction) : '',
      ]);
    });
  });

  const wsDetails = buildFormattedSheet({
    title: `DETAILED CHECKLIST — ${String(accountName || 'Brand').toUpperCase()}`,
    subtitle: `Every parameter audited across all ${sectionsMeta.length} account health pillars  |  Channels: ${channelLabel}`,
    bannerColor: '0E2436',
    columns: [
      { header: 'Sec #', width: 7, align: 'center' },
      { header: 'Section', width: 24, bold: true },
      { header: 'Status', width: 14, statusBadge: true },
      { header: 'Audit Parameter', width: 32, bold: true },
      { header: 'Observation / Value', width: 34 },
      { header: 'System Flagged Gap', width: 38 },
      { header: 'Recommended / Auditor Action', width: 42 },
    ],
    rows: detailRows,
  });

  // Sheet 3: Prioritized Action Plan (Critical first, then Needs work, then any with remarks/findings)
  const prioritized = [
    ...sectionsMeta.filter(s => sectionData[s.title]?.status === 'Critical'),
    ...sectionsMeta.filter(s => sectionData[s.title]?.status === 'Needs work'),
    ...sectionsMeta.filter(s => {
      const st = sectionData[s.title]?.status;
      if (st === 'Critical' || st === 'Needs work') return false;
      const findings = analyzeSection ? analyzeSection(s, sectionData[s.title] || {}) : [];
      return Boolean(sectionData[s.title]?.remarks || findings.length);
    }),
  ];

  const actionRows = prioritized.map((sec, idx) => {
    const entry = sectionData[sec.title] || {};
    const findings = analyzeSection ? analyzeSection(sec, entry).join(' ') : '';
    const priority = entry.priority || (entry.status === 'Critical' ? 'High' : entry.status === 'Needs work' ? 'Medium' : 'Low');
    return [
      idx + 1,
      priority,
      sec.title,
      entry.status || 'Not rated',
      findings || 'Manual auditor finding',
      recommendedActions[sec.title] || '',
      entry.remarks || '',
      entry.owner || 'Unassigned',
      entry.dueDate || '',
    ];
  });

  const wsActions = buildFormattedSheet({
    title: `PRIORITY ACTION PLAN — ${String(accountName || 'Brand').toUpperCase()}`,
    subtitle: `Critical & Needs Work items sorted by urgency  |  Total Action Items: ${actionRows.length}`,
    bannerColor: '7C2D12',
    columns: [
      { header: 'Step', width: 7, align: 'center' },
      { header: 'Priority', width: 12, statusBadge: true },
      { header: 'Focus Area', width: 25, bold: true },
      { header: 'Current Status', width: 15, statusBadge: true },
      { header: 'Detected Issues', width: 38 },
      { header: 'Recommended Standard Action', width: 42 },
      { header: 'Custom Auditor Notes', width: 38 },
      { header: 'Owner', width: 18 },
      { header: 'Target Date', width: 14, align: 'center' },
    ],
    rows: actionRows.length ? actionRows : [[1, 'Low', 'All Areas', 'Good', 'No critical or pending gaps flagged.', 'Continue regular monitoring.', '', '', '']],
  });

  const slug = String(accountName || 'brand').trim().replace(/[^\w -]/g, '').replace(/\s+/g, '-') || 'brand';
  const sheets = [
    { name: 'Executive Summary', worksheet: wsSummary },
    ...(wsPillars ? [{ name: 'Pillar Scorecard', worksheet: wsPillars }] : []),
    { name: 'Detailed Audit', worksheet: wsDetails },
    { name: 'Action Plan', worksheet: wsActions },
  ];
  saveWorkbook(
    sheets,
    `${slug}-Account-Audit-${new Date().toISOString().slice(0, 10)}.xlsx`,
  );
}
