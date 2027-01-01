import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import {
  BLINKIT_CLUSTERS,
  BLINKIT_SECTIONS,
  calculateBlinkitFees,
  FULFILMENT_FEE,
  INWARD_FEE,
} from './blinkitConfig';

const n = (v) => parseFloat(String(v ?? '').replace(/[^0-9.-]/g, '')) || 0;
const rs = (v) => '₹' + Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const sum = (rows, k) => rows.reduce((a, r) => a + n(r[k]), 0);
const uniq = (rows, k) => [...new Set(rows.map((r) => r[k]?.trim()).filter(Boolean))];

const P = (text, o = {}) => new Paragraph({ children: [new TextRun({ text, ...o })], spacing: { after: 120 } });
const H = (text) =>
  new Paragraph({
    children: [new TextRun({ text, bold: true, size: 26 })],
    keepNext: true,
    shading: { type: ShadingType.CLEAR, fill: 'FFE599' },
    spacing: { before: 240, after: 140 },
  });
const B = (text) => new Paragraph({ text, bullet: { level: 0 } });

const table = (head, rows) => {
  const first = head.length > 4 ? 2200 : 3400;
  const widths = head.map((_, i) => (i ? Math.floor((9600 - first) / (head.length - 1)) : first));
  return new Table({
    columnWidths: widths,
    width: { size: widths.reduce((a, b) => a + b), type: WidthType.DXA },
    rows: [head, ...rows].map(
      (cells, r) =>
        new TableRow({
          tableHeader: r === 0,
          cantSplit: true,
          children: cells.map(
            (c, i) =>
              new TableCell({
                width: { size: widths[i], type: WidthType.DXA },
                margins: { top: 50, bottom: 50, left: 90, right: 90 },
                shading: { type: ShadingType.CLEAR, fill: r === 0 ? '1F2937' : r % 2 ? 'FFFFFF' : 'F3F4F6' },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: String(c === 0 ? 0 : c || '-'),
                        bold: r === 0,
                        color: r === 0 ? 'FFFFFF' : '111111',
                        size: 18,
                      }),
                    ],
                  }),
                ],
              }),
          ),
        }),
    ),
  });
};

const picture = (canvas, maxW = 560) => {
  const data = Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]), (c) => c.charCodeAt(0));
  const k = Math.min(1, maxW / canvas.width, 650 / canvas.height);
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 140, after: 140 },
    children: [
      new ImageRun({
        type: 'png',
        data,
        transformation: { width: Math.round(canvas.width * k), height: Math.round(canvas.height * k) },
      }),
    ],
  });
};

const chart = (title, items) => {
  const list = items.filter(([, v]) => v > 0);
  if (!list.length) return [];
  const c = document.createElement('canvas');
  c.width = 1000;
  c.height = 70 + list.length * 38;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#111';
  g.textAlign = 'center';
  g.font = 'bold 24px Arial';
  g.fillText(title, 500, 34);
  const max = Math.max(...list.map(([, v]) => v));
  g.font = '18px Arial';
  list.forEach(([label, v], i) => {
    const y = 60 + i * 38;
    const w = (v / max) * 520;
    g.fillStyle = '#1F2937';
    g.fillRect(330, y, w, 24);
    g.textAlign = 'right';
    g.fillText(label.slice(0, 34), 318, y + 19);
    g.textAlign = 'left';
    g.fillText(v.toLocaleString('en-IN'), 338 + w, y + 19);
  });
  return [picture(c)];
};

const shot = (src) =>
  new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      ok(picture(c, 600));
    };
    img.onerror = fail;
    img.src = src;
  });

export function buildBlinkitReportData({ brand, seller, data }) {
  const rows = Object.fromEntries(
    BLINKIT_SECTIONS.map(([k]) => [k, (data[k]?.rows || []).filter((r) => Object.values(r || {}).some(Boolean))]),
  );

  rows.cities = (data.cities?.rows || []).flatMap((r) =>
    Object.entries(r.stores || {}).map(([store, m]) => ({
      Product: r.Product || '',
      City: BLINKIT_CLUSTERS[r.Cluster]?.city || '',
      Warehouse: BLINKIT_CLUSTERS[r.Cluster]?.warehouse || '',
      'Dark store': store,
      ...m,
    })),
  );

  const { listing, sales, complaints, ro, tier, levels, cities, charges, payments } = rows;
  const count = (s) => listing.filter((r) => r.Status === s).length;
  const pending = count('Pending Pay & Submit');
  const drafts = count('Draft');
  const total = sum(sales, 'Sales (₹)');
  const units = sum(sales, 'Units');
  const cCount = sum(complaints, 'Complaints');
  const returns = sum(complaints, 'Returns');
  const rate = units ? (cCount / units) * 100 : null;
  const paid = sum(payments, 'Amount received (₹)');
  const tierName = tier[0]?.['Current tier'];
  const cityNames = uniq(cities, 'City');
  const old = charges.filter((r) => calculateBlinkitFees(r).days > 30);
  const has = (k, v) => (rows[k].length ? v : 'Not provided');

  const actions = [];
  const act = (text, when) => actions.push([actions.length + 1, text, when]);
  if (rate !== null && rate >= 7) act(`Reduce complaints (${rate.toFixed(2)}% of units sold): check quality and packing`, 'Immediately');
  if (pending) act(`Complete Pay & Submit for ${pending} pending listing(s) after confirming the fee`, 'This week');
  if (drafts) act(`Finish ${drafts} draft listing(s)`, 'This week');
  if (ro.some((r) => r.Status === 'Open')) act('Deliver open ROs before their expiry date', 'Before expiry');
  if (old.length) act(`Clear ageing stock: ${old.map((r) => r.Product).join(', ')}`, 'This month');
  if (!payments.length) act('Download payout details and match them with sales', 'This week');

  const analysis = {
    listing: has('listing', `${listing.length} listing requests: ${count('Active') + count('Created (Trial)')} active, ${drafts} draft and ${pending} pending payment.`),
    sales: has('sales', `Total sales are ${rs(total)} from ${units} units.`),
    complaints: has('complaints', `${cCount} complaints and ${returns} returns${rate === null ? '' : `, a complaint rate of ${rate.toFixed(2)}% of units sold`}.`),
    ro: has('ro', `${ro.length} RO(s) created.${sum(ro, 'RO qty') ? ` Fill rate ${((sum(ro, 'GRN qty') / sum(ro, 'RO qty')) * 100).toFixed(0)}%.` : ''}`),
    tier: has('tier', tierName ? `Current seller tier is ${tierName}.` : 'Tier progress against targets:'),
    levels: has('levels', `${levels.filter((r) => /^L\d/.test(r.Level)).length} of ${levels.length} product(s) have reached L1 or higher.`),
    cities: has('cities', `${uniq(cities, 'Dark store').length} dark stores. Cities covered: ${cityNames.length}. ${cityNames.map((c) => `${c} (${uniq(cities.filter((r) => r.City?.trim() === c), 'Dark store').length})`).join(', ')}.`),
    charges: has('charges', `Pre sale: inwarding fee ₹${INWARD_FEE} per quantity received; storage ₹1.00/day up to 30 days, ₹1.25/day for days 31-60 and ₹1.50/day above 60. Post sale: fulfilment fee ₹${FULFILMENT_FEE} per order and category commission by selling price.`),
    payments: payments.length ? `Amount received till now: ${rs(paid)}.` : 'Amount received till now: not provided.',
  };

  const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const executiveRows = [
    ['Listing requests', has('listing', listing.length)],
    ['Active listings', has('listing', count('Active') + count('Created (Trial)'))],
    ['Draft listings', has('listing', drafts)],
    ['Pending Pay & Submit', has('listing', pending)],
    ['Total sales', has('sales', `${rs(total)} / ${units} units`)],
    ['Complaints / returns', has('complaints', `${cCount} / ${returns}`)],
    ['ROs created', has('ro', ro.length)],
    ['Seller tier', tierName || 'Not provided'],
    ['Live dark stores / cities', has('cities', `${uniq(cities, 'Dark store').length} / ${cityNames.length}`)],
    ['Payment received', has('payments', rs(paid))],
  ];

  const sectionDetails = BLINKIT_SECTIONS.map(([key, title, cols]) => {
    const list = rows[key];
    let tables = [];
    let chartData = null;

    if (list.length && key === 'charges') {
      tables = [
        {
          caption: 'Pre sale charges',
          head: ['Product', 'Qty received', 'Inwarding total', 'Storage days', 'Storage per unit'],
          rows: list.map((r) => {
            const f = calculateBlinkitFees(r);
            return [r.Product, f.qty, rs(f.inward), f.days, rs(f.storage)];
          }),
        },
        {
          caption: 'Post sale charges and total per unit',
          head: ['Product', 'Selling price', 'Fulfilment', 'Commission', 'Total per unit', '% of SP'],
          rows: list.map((r) => {
            const f = calculateBlinkitFees(r);
            return [r.Product, rs(f.price), rs(f.fulfilment), `${rs(f.commission)} (${f.rate}%)`, rs(f.total), f.price ? `${f.share.toFixed(1)}%` : '-'];
          }),
        },
      ];
    } else if (list.length) {
      let head = key === 'cities' ? ['Product', 'City', 'Warehouse', 'Dark store', 'Daily units', 'Daily value (₹)', 'Complaints %'] : cols.map((c) => c.split(':')[0]);
      let cells = list.map((r) => head.map((h) => r[h]));
      if (key === 'sales') {
        head = [...head, 'Share'];
        cells = list.map((r, j) => [...cells[j], total ? `${((n(r['Sales (₹)']) / total) * 100).toFixed(1)}%` : '-']);
      }
      tables = [{ caption: '', head, rows: cells }];
    }

    if (key === 'listing') {
      const items = uniq(list, 'Status').map((s) => [s, count(s)]).filter(([, v]) => v > 0);
      if (items.length) chartData = { title: 'Listings by status', items };
    }
    if (key === 'cities') {
      const items = list.map((r) => [r['Dark store'] || r.City || '-', n(r['Daily value (₹)'])]).filter(([, v]) => v > 0);
      if (items.length) chartData = { title: 'Daily sales value per dark store (₹)', items };
    }
    if (key === 'charges') {
      const items = list.map((r) => [r.Product || '-', Math.round(calculateBlinkitFees(r).total * 100) / 100]).filter(([, v]) => v > 0);
      if (items.length) chartData = { title: 'Total fee per unit sold (₹)', items };
    }

    return {
      key,
      title,
      analysis: analysis[key],
      tables,
      chartData,
      remarks: data[key]?.remarks || '',
      shots: data[key]?.shots || [],
    };
  });

  const missing = BLINKIT_SECTIONS.filter(([k]) => !rows[k].length).map(([, t]) => t);

  return {
    brand,
    seller: seller || brand,
    date,
    rows,
    executiveRows,
    sectionDetails,
    actions,
    missing,
    analysis,
    count,
    total,
    listing,
    charges,
  };
}

// Preserves the exact final .docx report template from blinkit-audit.zip unchanged
export async function buildBlinkitReport({ brand, seller, data }) {
  const { date, executiveRows, sectionDetails, actions, missing } = buildBlinkitReportData({ brand, seller, data });

  const label = (a, b) => [new TextRun({ text: a, bold: true }), new TextRun(b)];
  const body = [
    P(`${brand} Blinkit Account Audit Report`, { bold: true, size: 40 }),
    new Paragraph({
      children: [...label('Seller: ', `${seller || brand}  |  `), ...label('Brand: ', `${brand}  |  `), ...label('Report date: ', date)],
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: 'F5B700', space: 6 } },
    }),
    P('Source: Blinkit seller panel screenshots and details shared by the seller', { italics: true, color: '595959' }),
    H('1. Executive summary'),
    table(['Area', 'Position'], executiveRows),
  ];

  sectionDetails.forEach((sec, i) => {
    body.push(H(`${i + 2}. ${sec.title}`), P(sec.analysis));
    sec.tables.forEach((tbl) => {
      if (tbl.caption) body.push(P(tbl.caption, { bold: true }));
      body.push(table(tbl.head, tbl.rows));
    });
    if (sec.chartData) body.push(...chart(sec.chartData.title, sec.chartData.items));
    if (sec.remarks) body.push(new Paragraph({ children: label('Auditor note: ', sec.remarks), spacing: { before: 120 } }));
  });

  body.push(H('11. Action plan'), actions.length ? table(['Priority', 'Action', 'When'], actions) : P('No actions flagged from the details provided.'));
  body.push(H('12. Information still needed'), ...(missing.length ? missing.map(B) : [P('All sections have been filled.')]));

  const shots = sectionDetails.filter((sec) => sec.shots?.length);
  if (shots.length) {
    body.push(H('Annexure: Screenshots'));
    for (const sec of shots) {
      body.push(new Paragraph({ children: [new TextRun({ text: sec.title, bold: true })], keepNext: true }));
      for (const src of sec.shots) {
        try {
          body.push(await shot(src));
        } catch {
          // skip unreadable shot
        }
      }
    }
  }

  const small = (children) =>
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      children: children.map((c) => new TextRun({ ...c, size: 16, color: '595959' })),
    });

  return Packer.toBlob(
    new Document({
      styles: { default: { document: { run: { font: 'Calibri', size: 20, color: '111111' } } } },
      sections: [
        {
          properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1100, bottom: 1100, left: 1100, right: 1100 } } },
          headers: { default: new Header({ children: [small([{ text: `${seller || brand} · ${brand} Blinkit Audit` }])] }) },
          footers: { default: new Footer({ children: [small([{ children: ['Page ', PageNumber.CURRENT, ' of ', PageNumber.TOTAL_PAGES] }])] }) },
          children: body,
        },
      ],
    }),
  );
}
