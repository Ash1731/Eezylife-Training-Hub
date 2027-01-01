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

const font = (o = {}) => ({ name: 'Arial', size: 10, ...o });
const headerRowStyle = (row) =>
  row.eachCell((c) => {
    c.font = font({ bold: true, color: { argb: 'FFFFFFFF' } });
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2E1A2E' } };
  });

export async function buildCompetitorExcel({ ranked, insights, items, weights = { price: 35, rating: 35, reviews: 30 } }) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Competitor Analysis', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = [16, 36, 14, 10, 12, 10, 8, 14].map((width) => ({ width, style: { font: font() } }));
  headerRowStyle(ws.addRow(['ASIN', 'Product name', 'Price (₹)', 'Rating', 'Reviews', 'Score', 'Rank', 'Type']));

  const last = ranked.length + 1;
  const w = last + 3;
  const range = (col) => `$${col}$2:$${col}$${last}`;
  ranked.forEach((p, i) => {
    const r = i + 2;
    const row = ws.addRow([
      p.asin,
      p.name,
      p.price,
      p.rating,
      p.reviews,
      {
        formula: `ROUND($B$${w}*MIN(${range('C')})/C${r}+$B$${w + 1}*D${r}/5+$B$${w + 2}*LN(E${r}+1)/LN(MAX(MAX(${range('E')}),1)+1),0)`,
        result: p.score,
      },
      { formula: `RANK(F${r},${range('F')})`, result: ranked.filter((x) => x.score > p.score).length + 1 },
      p.mine ? 'Your product' : 'Competitor',
    ]);
    [1, 2, 3, 4, 5].forEach((c) => {
      row.getCell(c).font = font({ color: { argb: 'FF0000FF' } });
    });
    row.getCell(3).numFmt = '₹#,##0';
    row.getCell(5).numFmt = '#,##0';
    if (p.mine) {
      row.eachCell((c) => {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5EAF6' } };
      });
    }
  });

  ws.getCell(`A${w - 1}`).value = 'Score weights (editable)';
  ws.getCell(`A${w - 1}`).font = font({ bold: true });
  [
    ['Price', weights.price ?? 35],
    ['Rating', weights.rating ?? 35],
    ['Reviews', weights.reviews ?? 30],
  ].forEach(([name, value], i) => {
    ws.getCell(`A${w + i}`).value = name;
    ws.getCell(`B${w + i}`).value = value;
    ws.getCell(`B${w + i}`).font = font({ color: { argb: 'FF0000FF' } });
  });
  ws.getCell(`A${w + 4}`).value = 'Blue cells are editable. Lower price scores higher; reviews use a log scale.';

  const f = wb.addWorksheet('Findings');
  f.columns = [{ width: 110, style: { font: font(), alignment: { wrapText: true, vertical: 'top' } } }];
  headerRowStyle(f.addRow([`Findings as of ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}`]));
  insights.forEach((t) => f.addRow([t]));

  if (items.some((p) => (p.shots || []).length)) {
    const s = wb.addWorksheet('Screenshots');
    s.getColumn(1).width = 100;
    let row = 1;
    for (const p of items) {
      for (const src of p.shots || []) {
        try {
          const img = await toPng(src);
          const k = Math.min(1, 700 / img.width);
          s.getCell(`A${row}`).value = p.asin || p.name || 'Product';
          s.getCell(`A${row}`).font = font({ bold: true });
          s.addImage(wb.addImage({ base64: img.base64, extension: 'png' }), {
            tl: { col: 0, row },
            ext: { width: img.width * k, height: img.height * k },
          });
          row += Math.ceil((img.height * k) / 20) + 3;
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
  const first = head.length > 4 ? 2000 : 3200;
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

export async function buildCompetitorWordReport({ brandName, ranked, insights, items }) {
  const dateStr = new Date().toLocaleDateString('en-IN', { dateStyle: 'long' });
  const titleText = brandName ? `${brandName} Competitor Analysis Report` : 'Competitor Analysis Report';

  const body = [
    P(titleText, { bold: true, size: 40 }),
    P(`Report date: ${dateStr}`, { bold: true }),
    H('1. Key Findings'),
    ...(insights.length ? insights.map(B) : [P('No insights generated yet.')]),
    H('2. Competitive Ranking'),
    wordTable(
      ['Rank', 'ASIN', 'Product', 'Price', 'Rating', 'Reviews', 'Score'],
      ranked.map((p, idx) => [`#${idx + 1}`, p.asin, `${p.mine ? '(Yours) ' : ''}${p.name || p.asin}`, rs(p.price), p.rating, p.reviews, `${p.score}/100`]),
    ),
    H('3. Side-by-Side Comparison'),
    ...[['price', 'Price (₹)'], ['rating', 'Rating'], ['reviews', 'Reviews']].flatMap(([k, t]) =>
      wordChart(t, ranked.map((p) => [`${p.label}${p.mine ? ' (You)' : ''}`, p[k]])),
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
