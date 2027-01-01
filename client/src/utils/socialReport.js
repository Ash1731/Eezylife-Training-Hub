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
import { SOCIAL_SECTIONS } from './socialConfig';

const n = (v) => parseFloat(String(v ?? '').replace(/[^0-9.-]/g, '')) || 0;
const rs = (v) => '₹' + Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : '-');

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

const METRICS = {
  growth: ['Growth', (r) => pct(n(r['Followers now']) - n(r['Followers 30 days ago']), n(r['Followers 30 days ago']))],
  content: ['Engagement rate', (r) => pct(n(r.Engagements), n(r.Reach))],
  ads: ['ROAS', (r) => (n(r['Spend (₹)']) ? (n(r['Revenue (₹)']) / n(r['Spend (₹)'])).toFixed(2) : '-')],
};

export function buildSocialReportData({ brand, data }) {
  const rows = Object.fromEntries(
    SOCIAL_SECTIONS.map(([k]) => [k, (data[k]?.rows || []).filter((r) => Object.values(r || {}).some(Boolean))]),
  );
  const sum = (k, f) => rows[k].reduce((a, r) => a + n(r[f]), 0);
  const followers = sum('growth', 'Followers now');
  const reach = sum('content', 'Reach');
  const spend = sum('ads', 'Spend (₹)');

  const actions = [];
  const act = (text, when) => actions.push([actions.length + 1, text, when]);
  for (const r of rows.profile) {
    if (r['Bio complete'] === 'No' || r['Link in bio'] === 'No') {
      act(`Complete the bio and link on ${r.Platform || 'the profile'}`, 'This week');
    }
  }
  for (const r of rows.content) {
    const name = r.Platform || 'the account';
    if (r.Posts && n(r.Posts) + n(r['Reels / videos']) < 12) {
      act(`Post more often on ${name}: aim for 3 or more a week`, 'This month');
    }
    if (n(r.Reach) && n(r.Engagements) / n(r.Reach) < 0.03) {
      act(`Lift engagement on ${name} (below 3% of reach): test new formats and hooks`, 'This month');
    }
  }
  for (const r of rows.community) {
    if (n(r.Unanswered) > 0 || n(r['Average reply time (hours)']) > 24) {
      act(`Reply to pending comments and messages on ${r.Platform || 'social'}`, 'Immediately');
    }
  }
  for (const r of rows.ads) {
    if (n(r['Spend (₹)']) && n(r['Revenue (₹)']) / n(r['Spend (₹)']) < 3) {
      act(`Review targeting and creatives for ${r.Platform || ''} ads (ROAS below 3)`, 'This week');
    }
  }

  const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const executiveRows = [
    ['Platforms reviewed', new Set(Object.values(rows).flat().map((r) => r.Platform).filter(Boolean)).size],
    ['Total followers', rows.growth.length ? followers.toLocaleString('en-IN') : 'Not provided'],
    ['Engagement rate', reach ? pct(sum('content', 'Engagements'), reach) : 'Not provided'],
    ['Ad spend', spend ? rs(spend) : 'Not provided'],
    ['Ad ROAS', spend ? (sum('ads', 'Revenue (₹)') / spend).toFixed(2) : 'Not provided'],
  ];

  const sectionDetails = SOCIAL_SECTIONS.map(([key, title, cols]) => {
    const list = rows[key];
    let tables = [];
    let chartData = null;

    if (list.length) {
      const head = cols.map((c) => c.split(':')[0]);
      const m = METRICS[key];
      const finalHead = m ? [...head, m[0]] : head;
      const cells = list.map((r) => [...head.map((h) => r[h]), ...(m ? [m[1](r)] : [])]);
      tables = [{ head: finalHead, rows: cells }];
    }

    if (key === 'growth') {
      const items = list.map((r) => [r.Platform || '-', n(r['Followers now'])]).filter(([, v]) => v > 0);
      if (items.length) chartData = { title: 'Followers by platform', items };
    }

    return {
      key,
      title,
      tables,
      chartData,
      remarks: data[key]?.remarks || '',
      shots: data[key]?.shots || [],
    };
  });

  const missing = SOCIAL_SECTIONS.filter(([k]) => !rows[k].length).map(([, t]) => t);

  return {
    brand,
    date,
    executiveRows,
    sectionDetails,
    actions,
    missing,
  };
}

// Preserves the exact final .docx report template from social-audit.zip
export async function buildSocialReport({ brand, data }) {
  const { date, executiveRows, sectionDetails, actions, missing } = buildSocialReportData({ brand, data });

  const body = [
    P(`${brand} Social Media Audit Report`, { bold: true, size: 40 }),
    P(`Brand: ${brand}  |  Report date: ${date}`, { bold: true }),
    H('1. Executive summary'),
    table(['Area', 'Position'], executiveRows),
  ];

  sectionDetails.forEach((sec, i) => {
    body.push(H(`${i + 2}. ${sec.title}`));
    if (sec.tables.length) {
      sec.tables.forEach((t) => body.push(table(t.head, t.rows)));
    } else {
      body.push(P('Not provided'));
    }
    if (sec.chartData) body.push(...chart(sec.chartData.title, sec.chartData.items));
    if (sec.remarks) body.push(P(`Auditor note: ${sec.remarks}`));
  });

  body.push(
    H('11. Action plan'),
    actions.length ? table(['Priority', 'Action', 'When'], actions) : P('No actions flagged from the details provided.'),
  );
  body.push(
    H('12. Information still needed'),
    ...(missing.length ? missing.map(B) : [P('All sections have been filled.')]),
  );

  const withShots = sectionDetails.filter((s) => s.shots?.length);
  if (withShots.length) body.push(H('Annexure: Screenshots'));
  for (const sec of withShots) {
    body.push(new Paragraph({ children: [new TextRun({ text: sec.title, bold: true })], keepNext: true }));
    for (const src of sec.shots) {
      try {
        body.push(await shot(src));
      } catch {
        // skip unreadable shot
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
