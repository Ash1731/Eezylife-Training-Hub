import ExcelJS from 'exceljs';
import {
  AlignmentType,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

const n = (v) => parseFloat(String(v ?? '').replace(/[^0-9.-]/g, '')) || 0;
const rs = (v) => '₹' + Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

export function productLinkForItem(item = {}) {
  const custom = String(item.productUrl || '').trim();
  if (/^https?:\/\//i.test(custom)) return custom;
  const asin = String(item.asin || '').trim().toUpperCase();
  if (/^[A-Z0-9]{10}$/.test(asin)) return `https://www.amazon.in/dp/${asin}`;
  return '';
}

const toPng = (src) =>
  new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      ok({ base64: c.toDataURL('image/png'), width: img.width, height: img.height });
    };
    img.onerror = fail;
    img.src = src;
  });

const font = (o = {}) => ({ name: 'Calibri', size: 10.5, ...o });
const headerRowStyle = (row) => {
  row.height = 24;
  row.eachCell((c) => {
    c.font = font({ bold: true, size: 10, color: { argb: 'FFFFFFFF' } });
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2E1A2E' } };
    c.alignment = { vertical: 'middle', horizontal: 'left' };
    c.border = {
      top: { style: 'thin', color: { argb: 'FF2E1A2E' } },
      bottom: { style: 'thin', color: { argb: 'FF2E1A2E' } },
    };
  });
};

export async function buildCompetitorExcel({
  rows = [],
  insights = [],
  items = [],
  customCols = [],
  weights = { price: 35, rating: 35, reviews: 30 },
}) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Competitor Analysis', { views: [{ state: 'frozen', ySplit: 1 }] });

  const baseHeaders = ['S.No.', 'ASIN', 'Product', 'Product Link', 'Price (₹)', 'Rating', 'Reviews'];
  const allHeaders = [...baseHeaders, ...customCols, 'Score', 'Type'];

  const colWidths = [
    8,  // S.No.
    15, // ASIN
    32, // Product
    40, // Product Link
    14, // Price
    11, // Rating
    13, // Reviews
    ...customCols.map(() => 18),
    12, // Score
    16, // Type
  ];
  ws.columns = colWidths.map((width) => ({ width, style: { font: font() } }));
  headerRowStyle(ws.addRow(allHeaders));

  const last = rows.length + 1;
  const w = last + 3;
  // Price is column E (col 5), Rating is column F (col 6), Reviews is column G (col 7)
  const priceCol = 'E';
  const ratingCol = 'F';
  const reviewsCol = 'G';
  const range = (col) => `$${col}$2:$${col}$${last}`;

  rows.forEach((p, i) => {
    const r = i + 2;
    const linkUrl = productLinkForItem(p);
    const customValues = customCols.map((colName) => p.custom?.[colName] || '—');
    const scoreFormula = {
      formula: `ROUND($B$${w}*MIN(${range(priceCol)})/${priceCol}${r}+$B$${w + 1}*${ratingCol}${r}/5+$B$${w + 2}*LN(${reviewsCol}${r}+1)/LN(MAX(MAX(${range(reviewsCol)}),1)+1),0)`,
      result: p.score,
    };

    const row = ws.addRow([
      i + 1,
      p.asin,
      `${p.name || p.label}${p.mine ? ' (You)' : ''}`,
      linkUrl ? { text: linkUrl, hyperlink: linkUrl } : '—',
      p.price,
      p.rating,
      p.reviews,
      ...customValues,
      scoreFormula,
      p.mine ? 'Your product' : 'Competitor',
    ]);
    row.height = 22;

    const bgArgb = p.mine ? 'FFFAF5FA' : r % 2 ? 'FFFFFFFF' : 'FFFCF9FC';
    row.eachCell((c, colIdx) => {
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
      c.border = {
        bottom: { style: 'thin', color: { argb: 'FFECD9EE' } },
      };
      c.alignment = { vertical: 'middle', horizontal: colIdx === 1 ? 'center' : 'left' };
      c.font = font({ bold: p.mine, color: { argb: p.mine ? 'FF2E1A2E' : 'FF334155' } });
    });

    // Style S.No., Link, Price, Rating, Reviews, Score cleanly matching Image 1
    row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
    if (linkUrl) {
      row.getCell(4).font = font({ bold: p.mine, underline: true, color: { argb: 'FF7D4A78' } });
    }
    row.getCell(5).numFmt = '₹#,##0';
    row.getCell(6).numFmt = '0.0"★"';
    row.getCell(7).numFmt = '#,##0';
    const scoreColIdx = 8 + customCols.length;
    row.getCell(scoreColIdx).font = font({ bold: true, color: { argb: 'FF2E1A2E' } });
    row.getCell(scoreColIdx).numFmt = '0"/100"';
  });

  ws.getCell(`A${w - 1}`).value = 'Score weights (editable)';
  ws.getCell(`A${w - 1}`).font = font({ bold: true, color: { argb: 'FF2E1A2E' } });
  [
    ['Price', weights.price ?? 35],
    ['Rating', weights.rating ?? 35],
    ['Reviews', weights.reviews ?? 30],
  ].forEach(([name, value], i) => {
    ws.getCell(`A${w + i}`).value = name;
    ws.getCell(`B${w + i}`).value = value;
    ws.getCell(`B${w + i}`).font = font({ bold: true, color: { argb: 'FF563054' } });
  });
  ws.getCell(`A${w + 4}`).value = 'Weights use Price (lower = better), Rating, and log-scaled Reviews.';
  ws.getCell(`A${w + 4}`).font = font({ italic: true, size: 9.5, color: { argb: 'FF6B4C69' } });

  const f = wb.addWorksheet('Findings');
  f.columns = [{ width: 110, style: { font: font(), alignment: { wrapText: true, vertical: 'top' } } }];
  headerRowStyle(f.addRow([`Key Competitive Findings (${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })})`]));
  insights.forEach((t) => f.addRow([t]));

  if (items.some((p) => (p.shots || []).length)) {
    const s = wb.addWorksheet('Screenshots');
    s.getColumn(1).width = 100;
    let rowIdx = 1;
    for (const p of items) {
      for (const src of p.shots || []) {
        try {
          const img = await toPng(src);
          const k = Math.min(1, 700 / img.width);
          s.getCell(`A${rowIdx}`).value = p.asin || p.name || 'Product';
          s.getCell(`A${rowIdx}`).font = font({ bold: true, color: { argb: 'FF2E1A2E' } });
          s.addImage(wb.addImage({ base64: img.base64, extension: 'png' }), {
            tl: { col: 0, row: rowIdx },
            ext: { width: img.width * k, height: img.height * k },
          });
          rowIdx += Math.ceil((img.height * k) / 20) + 3;
        } catch {
          // skip unreadable shot
        }
      }
    }
  }

  const buffer = await wb.xlsx.writeBuffer();
  return new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

const P = (text, o = {}) => new Paragraph({ children: [new TextRun({ text, ...o })], spacing: { after: 120 } });
const H = (text) =>
  new Paragraph({
    children: [new TextRun({ text, bold: true, size: 26 })],
    keepNext: true,
    shading: { type: ShadingType.CLEAR, fill: 'FFE599' },
    spacing: { before: 240, after: 140 },
  });
const B = (text) => new Paragraph({ text, bullet: { level: 0 } });

const wordTable = (head, rows) => {
  const first = head.length > 5 ? 900 : 1200;
  const widths = head.map((_, i) => (i === 0 ? first : Math.floor((9600 - first) / (head.length - 1))));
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
                margins: { top: 50, bottom: 50, left: 80, right: 80 },
                shading: { type: ShadingType.CLEAR, fill: r === 0 ? '1F2937' : r % 2 ? 'FFFFFF' : 'F3F4F6' },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: String(c === 0 ? 0 : c || '-'),
                        bold: r === 0,
                        color: r === 0 ? 'FFFFFF' : '111111',
                        size: 17,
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

const wordChart = (title, items) => {
  const list = items.filter(([, v]) => n(v) > 0);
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
  const max = Math.max(...list.map(([, v]) => n(v)));
  g.font = '18px Arial';
  list.forEach(([label, v], i) => {
    const y = 60 + i * 38;
    const w = (n(v) / max) * 520;
    g.fillStyle = '#1F2937';
    g.fillRect(330, y, w, 24);
    g.textAlign = 'right';
    g.fillText(String(label).slice(0, 34), 318, y + 19);
    g.textAlign = 'left';
    g.fillText(n(v).toLocaleString('en-IN'), 338 + w, y + 19);
  });
  return [picture(c)];
};

const wordShot = (src) =>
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

export async function buildCompetitorWordReport({ brandName, rows = [], insights = [], items = [], customCols = [] }) {
  const dateStr = new Date().toLocaleDateString('en-IN', { dateStyle: 'long' });
  const titleText = brandName ? `${brandName} Competitor Analysis Report` : 'Competitor Analysis Report';

  const tableHead = ['S.No.', 'ASIN', 'Product', 'Product Link', 'Price', 'Rating', 'Reviews', ...customCols, 'Score'];
  const tableRows = rows.map((p, idx) => [
    idx + 1,
    p.asin,
    `${p.mine ? '(Yours) ' : ''}${p.name || p.asin}`,
    productLinkForItem(p) || '-',
    rs(p.price),
    p.rating,
    p.reviews,
    ...customCols.map((c) => p.custom?.[c] || '-'),
    `${p.score}/100`,
  ]);

  const body = [
    P(titleText, { bold: true, size: 40 }),
    P(`Report date: ${dateStr}`, { bold: true }),
    H('1. Key Findings'),
    ...(insights.length ? insights.map(B) : [P('No insights generated yet.')]),
    H('2. Competitive Comparison'),
    wordTable(tableHead, tableRows),
    H('3. Side-by-Side Metrics'),
    ...[['price', 'Price (₹)'], ['rating', 'Rating'], ['reviews', 'Reviews']].flatMap(([k, t]) =>
      wordChart(t, rows.map((p) => [`${p.label}${p.mine ? ' (You)' : ''}`, p[k]])),
    ),
  ];

  if (items.some((p) => (p.shots || []).length)) {
    body.push(H('Annexure: Screenshots'));
    for (const p of items) {
      if (!(p.shots || []).length) continue;
      body.push(new Paragraph({ children: [new TextRun({ text: p.asin || p.name || 'Product', bold: true })], keepNext: true }));
      for (const src of p.shots) {
        try {
          body.push(await wordShot(src));
        } catch {
          // skip unreadable shot
        }
      }
    }
  }

  return Packer.toBlob(
    new Document({
      styles: { default: { document: { run: { font: 'Calibri', size: 20, color: '111111' } } } },
      sections: [
        {
          properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1100, bottom: 1100, left: 1100, right: 1100 } } },
          children: body,
        },
      ],
    }),
  );
}
