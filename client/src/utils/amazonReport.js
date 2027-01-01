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
  const first = head.length > 3 ? 2400 : 3600;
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

// Matching Word (.docx) template style used by Blinkit & Social audits
export async function buildAmazonAuditWordReport({
  accountName,
  auditorName,
  portalLabel = 'Amazon · E-Commerce',
  sectionsMeta = [],
  sectionData = {},
  summary = {},
  analyzeSection,
  recommendedActions = {},
}) {
  const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const body = [
    P(`${accountName} ${portalLabel.split('·')[0].trim()} Account Audit Report`, { bold: true, size: 40 }),
    P(`Brand: ${accountName}  |  Auditor: ${auditorName || 'Eezylife Team'}  |  Report date: ${date}`, { bold: true }),
    H('1. Executive summary'),
    table(
      ['Area', 'Position'],
      [
        ['Portal', portalLabel],
        ['Overall Health Score', summary.healthScore !== null && summary.healthScore !== undefined ? `${summary.healthScore} / 100` : 'Not rated yet'],
        ['Sections Rated', `${summary.rated || 0} / ${summary.total || sectionsMeta.length}`],
        ['Good', summary.good || 0],
        ['Needs work', summary.needsWork || 0],
        ['Critical', summary.critical || 0],
        ['Screenshots attached', summary.shots || 0],
      ],
    ),
  ];

  const actions = [];
  const missing = [];

  sectionsMeta.forEach((sec, idx) => {
    const entry = sectionData[sec.title] || {};
    const fieldRows = sec.fields
      .map(([f]) => [f, entry.values?.[f] || ''])
      .filter(([, val]) => String(val).trim() !== '');
    const findings = typeof analyzeSection === 'function' ? analyzeSection(sec, entry) : [];
    const hasContent = Boolean(entry.status || fieldRows.length > 0 || entry.remarks?.trim());
    if (!hasContent) missing.push(sec.title);

    if (entry.status === 'Critical' || entry.status === 'Needs work' || findings.length > 0) {
      actions.push([
        actions.length + 1,
        sec.title,
        entry.status || 'Needs review',
        entry.remarks?.trim() || findings.join('; ') || recommendedActions[sec.title] || 'Review and fix gaps',
        entry.status === 'Critical' ? 'Immediately' : 'This week',
      ]);
    }

    body.push(H(`${idx + 2}. ${sec.title}${entry.status ? ` — ${entry.status}` : ''}`));
    if (fieldRows.length > 0) {
      body.push(table(['Check / Metric', 'Observation'], fieldRows));
    } else if (!entry.status && !entry.remarks?.trim()) {
      body.push(P('Not provided'));
    }
    if (findings.length > 0) {
      body.push(P(`Flags: ${findings.join(' · ')}`));
    }
    if (entry.remarks?.trim()) {
      body.push(P(`Auditor note: ${entry.remarks.trim()}`));
    }
  });

  const actionSecNum = sectionsMeta.length + 2;
  body.push(
    H(`${actionSecNum}. Action plan`),
    actions.length
      ? table(['#', 'Section', 'Status', 'Recommended Fix', 'When'], actions)
      : P('No critical or needs-work actions flagged.'),
  );
  body.push(
    H(`${actionSecNum + 1}. Information still needed`),
    ...(missing.length ? missing.map(B) : [P('All sections have been filled.')]),
  );

  const shotGroups = [];
  sectionsMeta.forEach((sec) => {
    const shotsObj = sectionData[sec.title]?.shots || {};
    const urls = Object.values(shotsObj).flat().filter(Boolean);
    if (urls.length) shotGroups.push({ title: sec.title, urls });
  });

  if (shotGroups.length) {
    body.push(H('Annexure: Screenshots'));
    for (const grp of shotGroups) {
      body.push(new Paragraph({ children: [new TextRun({ text: grp.title, bold: true })], keepNext: true }));
      for (const src of grp.urls) {
        try {
          body.push(await shot(src));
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
