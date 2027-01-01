function esc(str = '') {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtIstDate(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString('en-IN', {
    timeZone: process.env.APP_TZ || 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function safeHref(url, fallback) {
  const raw = String(url || fallback || 'https://eezylife-training-hub.vercel.app').trim();
  if (/^https?:\/\//i.test(raw)) return esc(raw);
  return esc(fallback || 'https://eezylife-training-hub.vercel.app');
}

function baseLayout({ preheader, sectionTag = 'Employee Portal', heading, bodyHtml, ctaLabel, ctaUrl }) {
  const portalUrl = (process.env.CLIENT_URL || 'https://eezylife-training-hub.vercel.app').replace(/\/+$/, '');
  const safeCtaUrl = safeHref(ctaUrl, portalUrl);
  const logoUrl = esc(`${portalUrl}/eezylife-logo.png`);

  const buttonHtml = ctaLabel
    ? `<tr>
         <td style="padding: 22px 0 4px;">
           <a href="${safeCtaUrl}" target="_blank" style="display:inline-block;padding:12px 24px;background:#563054;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;border-radius:10px;letter-spacing:0.01em;">
             ${esc(ctaLabel)} &rarr;
           </a>
         </td>
       </tr>`
    : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(heading)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f8f2f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#2e1a2e;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader || heading)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8f2f8;padding:28px 14px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#ffffff;border:1px solid #dec7e0;border-radius:16px;overflow:hidden;box-shadow:0 18px 36px -22px rgba(46,26,46,0.28);">
            <!-- Top Brand Header -->
            <tr>
              <td style="background:#2e1a2e;background-image:linear-gradient(135deg,#2e1a2e 0%,#563054 60%,#7d4a78 100%);padding:18px 26px;border-bottom:4px solid #a56b9f;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="vertical-align:middle;">
                      <span style="display:inline-block;background:#ffffff;border-radius:8px;padding:5px 10px;vertical-align:middle;margin-right:8px;">
                        <img src="${logoUrl}" alt="Eezylife" height="22" style="display:block;height:22px;width:auto;border:0;font-size:13px;font-weight:800;color:#2e1a2e;" />
                      </span>
                      <span style="color:#ffffff;font-size:15px;font-weight:800;letter-spacing:-0.01em;vertical-align:middle;">Eezylife Systems</span>
                    </td>
                    <td align="right" style="vertical-align:middle;">
                      <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.28);color:#f2e4f3;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;">
                        ${esc(sectionTag)}
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Main Content -->
            <tr>
              <td style="padding:28px 26px 24px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="font-size:21px;font-weight:800;color:#2e1a2e;line-height:1.3;padding-bottom:14px;">
                      ${esc(heading)}
                    </td>
                  </tr>
                  <tr>
                    <td style="font-size:14px;line-height:1.65;color:#4b384a;">
                      ${bodyHtml}
                    </td>
                  </tr>
                  ${buttonHtml}
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="background:#faf5fa;border-top:1px solid #ecd9ee;padding:16px 26px;font-size:12px;color:#6b4c69;line-height:1.55;">
                <div style="font-weight:700;color:#2e1a2e;margin-bottom:2px;">Eezylife Systems · Team Operations Suite</div>
                <div>Monthly trainings run between the <strong>1st and 15th</strong> of each month. Need help? Reach out to your administrator or open the <a href="${safeHref(portalUrl)}" style="color:#7d4a78;font-weight:700;text-decoration:none;">Eezylife Portal</a>.</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function credsBox(email, tempPassword) {
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;background:#faf5fa;border:1px solid #dec7e0;border-left:4px solid #7d4a78;border-radius:10px;">
    <tr>
      <td style="padding:16px 18px;">
        <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#7d4a78;margin-bottom:4px;">Work Email</div>
        <div style="font-size:14.5px;font-weight:700;color:#2e1a2e;margin-bottom:14px;">${esc(email)}</div>
        <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#7d4a78;margin-bottom:4px;">Temporary Password</div>
        <div style="display:inline-block;padding:6px 12px;background:#ffffff;border:1px dashed #a56b9f;border-radius:7px;font-size:15.5px;font-weight:800;color:#2e1a2e;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:0.05em;">${esc(tempPassword)}</div>
      </td>
    </tr>
  </table>`;
}

function detailRowsTable(rows = []) {
  const valid = rows.filter(([, v]) => v);
  if (!valid.length) return '';
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:14px 0;background:#ffffff;border:1px solid #ecd9ee;border-radius:10px;overflow:hidden;">
    ${valid
      .map(
        ([k, v], idx) => `<tr>
          <td style="padding:9px 14px;font-size:12.5px;font-weight:700;color:#6b4c69;background:#faf5fa;width:36%;border-top:${idx ? '1px solid #ecd9ee' : '0'};">${esc(k)}</td>
          <td style="padding:9px 14px;font-size:13px;font-weight:600;color:#2e1a2e;border-top:${idx ? '1px solid #ecd9ee' : '0'};">${esc(v)}</td>
        </tr>`,
      )
      .join('')}
  </table>`;
}

export function welcomeEmail({ name, email, tempPassword, topic, trainingDate, portalUrl }) {
  const onboardingTable = detailRowsTable([
    ['Assigned Topic', topic],
    ['Training Schedule', fmtIstDate(trainingDate)],
  ]);

  return baseLayout({
    preheader: `Welcome to Eezylife Systems — your account credentials and portal link are inside.`,
    sectionTag: 'Employee Onboarding',
    heading: `Welcome to Eezylife Systems, ${name}`,
    bodyHtml: `
      <p style="margin:0 0 12px;">Your employee account is ready. Use your work credentials below to sign in to the portal and Seller Audit tools:</p>
      ${credsBox(email, tempPassword)}
      ${onboardingTable}
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:14px 0 0;background:#f5eaf6;border:1px solid #dec7e0;border-radius:10px;">
        <tr>
          <td style="padding:12px 15px;font-size:13px;color:#2e1a2e;">
            <strong>Next step:</strong> On your first sign-in, you will be prompted to replace this temporary password with your own private password.
          </td>
        </tr>
      </table>
    `,
    ctaLabel: 'Sign in to Eezylife Portal',
    ctaUrl: portalUrl,
  });
}

export function resetPasswordEmail({ name, email, tempPassword, portalUrl }) {
  return baseLayout({
    preheader: 'Your temporary password for Eezylife Systems has been reset.',
    sectionTag: 'Account Security',
    heading: 'Your password has been reset',
    bodyHtml: `
      <p style="margin:0 0 12px;">Hi <strong>${esc(name)}</strong>, your administrator generated a fresh temporary password for your Eezylife Systems account:</p>
      ${credsBox(email, tempPassword)}
      <p style="margin:10px 0 0;font-size:13px;color:#5b435a;">Sign in with this temporary password and set a new personal password immediately. If you did not expect this reset, please contact your admin.</p>
    `,
    ctaLabel: 'Sign in now',
    ctaUrl: portalUrl,
  });
}

export function reminderEmail({ name, title, topic, scheduledAt, whenText, portalUrl }) {
  const dateLabel = fmtIstDate(scheduledAt);
  return baseLayout({
    preheader: `Reminder: "${title}" is due ${whenText}.`,
    sectionTag: 'Training Reminder',
    heading: `Training due ${whenText}`,
    bodyHtml: `
      <p style="margin:0 0 12px;">Hi <strong>${esc(name)}</strong>, please remember to complete your assigned training module before the window closes:</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;background:#fffbeb;border:1px solid #fde68a;border-left:4px solid #d97706;border-radius:10px;">
        <tr>
          <td style="padding:15px 18px;">
            <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#b45309;margin-bottom:4px;">Due ${esc(whenText)}</div>
            <div style="font-size:16px;font-weight:800;color:#78350f;margin-bottom:10px;">${esc(title)}</div>
            ${topic ? `<div style="font-size:13px;color:#92400e;margin-bottom:3px;">Topic: <strong>${esc(topic)}</strong></div>` : ''}
            ${dateLabel ? `<div style="font-size:13px;color:#92400e;">Scheduled: <strong>${esc(dateLabel)}</strong></div>` : ''}
          </td>
        </tr>
      </table>
      <p style="margin:8px 0 0;">Watch the training session inside the portal and complete the short quiz / confirmation to keep your record updated.</p>
    `,
    ctaLabel: 'Open My Trainings',
    ctaUrl: portalUrl,
  });
}

export function meetingReminderEmail({
  name,
  brandName,
  frequency,
  meetingDate,
  agenda,
  meetingLink,
  slotLabel,
  doneUrl,
  notDoneUrl,
  portalUrl,
}) {
  const freqLabel = frequency === 'monthly' ? 'Monthly Review' : 'Weekly Sync';
  const dateText = fmtIstDate(meetingDate) || 'Scheduled soon';
  const reminderTag = slotLabel ? ` (${slotLabel})` : '';
  const accent = frequency === 'monthly' ? '#7d4a78' : '#563054';

  const agendaHtml = agenda
    ? `<div style="font-size:13px;color:#4b384a;margin-top:8px;padding-top:8px;border-top:1px dashed #dec7e0;"><strong>Agenda:</strong> ${esc(agenda)}</div>`
    : '';

  const joinHtml = meetingLink
    ? `<div style="margin-top:12px;">
         <a href="${safeHref(meetingLink, portalUrl)}" target="_blank" style="display:inline-block;padding:9px 16px;background:${accent};color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;border-radius:8px;">
           Join Client Meeting &rarr;
         </a>
       </div>`
    : '';

  const emailResponseBtns =
    doneUrl && notDoneUrl
      ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:14px 0 2px;">
           <tr>
             <td style="padding-right:10px;padding-bottom:6px;">
               <a href="${safeHref(doneUrl, portalUrl)}" target="_blank" style="display:inline-block;padding:11px 18px;background:#059669;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;border-radius:8px;">
                 &#10003; Mark as Done
               </a>
             </td>
             <td style="padding-bottom:6px;">
               <a href="${safeHref(notDoneUrl, portalUrl)}" target="_blank" style="display:inline-block;padding:11px 18px;background:#dc2626;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;border-radius:8px;">
                 &#10005; Not Done (Add Reason)
               </a>
             </td>
           </tr>
         </table>`
      : '';

  return baseLayout({
    preheader: `Reminder for ${brandName} (${freqLabel}) — connect with the client and mark Done or Not Done.`,
    sectionTag: freqLabel,
    heading: `Client Meeting Reminder: ${brandName}${reminderTag}`,
    bodyHtml: `
      <p style="margin:0 0 12px;">Hi <strong>${esc(name)}</strong>,</p>
      <p style="margin:0 0 14px;">Please connect with <strong>${esc(brandName)}</strong> for your scheduled <strong>${esc(freqLabel.toLowerCase())}</strong> and update the meeting status below.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:14px 0;background:#faf5fa;border:1px solid #dec7e0;border-left:4px solid ${accent};border-radius:10px;">
        <tr>
          <td style="padding:15px 18px;">
            <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#7d4a78;margin-bottom:3px;">Brand Account</div>
            <div style="font-size:17px;font-weight:800;color:#2e1a2e;margin-bottom:8px;">${esc(brandName)}</div>
            <div style="font-size:13px;color:#563054;margin-bottom:3px;">Meeting Type: <strong>${esc(freqLabel)}</strong></div>
            <div style="font-size:13px;color:#563054;">Scheduled Date &amp; Time: <strong>${esc(dateText)}</strong></div>
            ${agendaHtml}
            ${joinHtml}
          </td>
        </tr>
      </table>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;background:#fffbeb;border:1px solid #fde68a;border-left:4px solid #d97706;border-radius:10px;">
        <tr>
          <td style="padding:15px 18px;color:#78350f;font-size:13px;line-height:1.55;">
            <div style="font-weight:800;font-size:13.5px;margin-bottom:6px;color:#92400e;">Update Status Directly From Email:</div>
            <div style="margin-bottom:4px;">1. <strong>Connect with the client</strong> and complete the sync.</div>
            <div style="margin-bottom:4px;">2. Click <strong>Mark as Done</strong> if completed (optional remark).</div>
            <div>3. Click <strong>Not Done</strong> if rescheduled or missed (reason required).</div>
            ${emailResponseBtns}
          </td>
        </tr>
      </table>
    `,
    ctaLabel: 'Open Brand Meetings',
    ctaUrl: portalUrl,
  });
}
