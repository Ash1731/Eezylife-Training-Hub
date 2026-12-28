function baseLayout({ preheader, heading, bodyHtml, ctaLabel, ctaUrl }) {
  const safeUrl = ctaUrl || process.env.CLIENT_URL || 'http://localhost:5173';
  const buttonHtml = ctaLabel
    ? `<tr>
         <td style="padding: 20px 0 8px;">
           <a href="${safeUrl}" target="_blank" style="display:inline-block;padding:12px 24px;background:#2f86c3;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;border-radius:6px;">
             ${ctaLabel}
           </a>
         </td>
       </tr>`
    : '';

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${heading}</title>
  </head>
  <body style="margin:0;padding:0;background:#f2f7fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111110;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader || heading}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f2f7fb;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #d7e5f0;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="background:#0e2436;padding:20px 28px;border-bottom:4px solid #2f86c3;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="color:#ffffff;font-size:18px;font-weight:700;letter-spacing:-0.01em;">
                      Eezylife Systems
                    </td>
                    <td align="right" style="color:#9fd0f2;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">
                      Training Hub
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="font-size:20px;font-weight:700;color:#0e2436;padding-bottom:12px;">
                      ${heading}
                    </td>
                  </tr>
                  <tr>
                    <td style="font-size:14px;line-height:1.6;color:#374151;">
                      ${bodyHtml}
                    </td>
                  </tr>
                  ${buttonHtml}
                </table>
              </td>
            </tr>
            <tr>
              <td style="background:#f8fafc;border-top:1px solid #e4edf5;padding:16px 28px;font-size:12px;color:#6b7280;line-height:1.5;">
                This is an automated message from <strong>Eezylife Training Hub</strong>.
                Monthly trainings are scheduled between the <strong>1st and 15th</strong> of each month.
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
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;background:#f2f7fb;border:1px solid #cde2f3;border-left:4px solid #2f86c3;border-radius:8px;">
    <tr>
      <td style="padding:14px 16px;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#185c8c;margin-bottom:4px;">Login Email</div>
        <div style="font-size:14px;font-weight:600;color:#0e2436;margin-bottom:12px;">${email}</div>
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#185c8c;margin-bottom:4px;">Temporary Password</div>
        <div style="font-size:15px;font-weight:700;color:#0e2436;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:0.04em;">${tempPassword}</div>
      </td>
    </tr>
  </table>`;
}

export function welcomeEmail({ name, email, tempPassword, topic, trainingDate, portalUrl }) {
  const details = [];
  if (topic) details.push(`<li><strong>Assigned Topic:</strong> ${topic}</li>`);
  if (trainingDate) details.push(`<li><strong>Training Date:</strong> ${new Date(trainingDate).toLocaleString()}</li>`);
  const detailsHtml = details.length
    ? `<ul style="margin:12px 0;padding-left:18px;color:#374151;">${details.join('')}</ul>`
    : '';

  return baseLayout({
    preheader: `Welcome to Eezylife Training Hub — your login details are inside.`,
    heading: `Welcome to Training Hub, ${name}`,
    bodyHtml: `
      <p style="margin:0 0 12px;">Your employee account has been created by the administrator. Use the credentials below to sign in:</p>
      ${credsBox(email, tempPassword)}
      ${detailsHtml}
      <p style="margin:12px 0 0;">For security, you will be asked to set your own password immediately on your first sign-in.</p>
    `,
    ctaLabel: 'Sign in to Training Hub',
    ctaUrl: portalUrl,
  });
}

export function resetPasswordEmail({ name, email, tempPassword, portalUrl }) {
  return baseLayout({
    preheader: 'Your temporary password for Eezylife Training Hub has been reset.',
    heading: 'Your password has been reset',
    bodyHtml: `
      <p style="margin:0 0 12px;">Hi ${name}, your administrator generated a new temporary password for your Eezylife Training Hub account.</p>
      ${credsBox(email, tempPassword)}
      <p style="margin:12px 0 0;">Please sign in using this temporary password and choose a new password when prompted.</p>
    `,
    ctaLabel: 'Sign in now',
    ctaUrl: portalUrl,
  });
}

export function reminderEmail({ name, title, topic, scheduledAt, whenText, portalUrl }) {
  return baseLayout({
    preheader: `Reminder: "${title}" is due ${whenText}.`,
    heading: `Training reminder: due ${whenText}`,
    bodyHtml: `
      <p style="margin:0 0 12px;">Hi ${name}, this is a quick reminder to complete your upcoming training session:</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;background:#fef7e6;border:1px solid #f5d89a;border-left:4px solid #b45309;border-radius:8px;">
        <tr>
          <td style="padding:14px 16px;">
            <div style="font-size:15px;font-weight:700;color:#78350f;margin-bottom:4px;">${title}</div>
            <div style="font-size:13px;color:#92400e;">Topic: <strong>${topic}</strong></div>
            <div style="font-size:13px;color:#92400e;">Scheduled: <strong>${new Date(scheduledAt).toLocaleString()}</strong></div>
          </td>
        </tr>
      </table>
      <p style="margin:12px 0 0;">Please watch the training video and complete it before the deadline.</p>
    `,
    ctaLabel: 'Open Training Hub',
    ctaUrl: portalUrl,
  });
}

export function meetingReminderEmail({ name, brandName, frequency, meetingDate, agenda, meetingLink, slotLabel, doneUrl, notDoneUrl, portalUrl }) {
  const freqLabel = frequency === 'monthly' ? 'Monthly Review' : 'Weekly Sync';
  const dateText = meetingDate ? new Date(meetingDate).toLocaleString() : 'Scheduled soon';
  const reminderTag = slotLabel ? ` (${slotLabel})` : '';
  const accent = frequency === 'monthly' ? '#6d28d9' : '#2f86c3';
  const agendaHtml = agenda
    ? `<div style="font-size:13px;color:#374151;margin-top:8px;"><strong>Agenda:</strong> ${agenda}</div>`
    : '';
  const joinHtml = meetingLink
    ? `<div style="font-size:13px;margin-top:10px;"><a href="${meetingLink}" target="_blank" style="display:inline-block;padding:8px 14px;background:${accent};color:#ffffff;font-weight:600;text-decoration:none;border-radius:6px;">Join Client Meeting &rarr;</a></div>`
    : '';
  const emailResponseBtns = doneUrl && notDoneUrl
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:14px 0 4px;">
        <tr>
          <td style="padding-right:10px;">
            <a href="${doneUrl}" target="_blank" style="display:inline-block;padding:11px 20px;background:#059669;color:#ffffff;text-decoration:none;font-size:13.5px;font-weight:700;border-radius:6px;">
              &#10003; Mark as Done
            </a>
          </td>
          <td>
            <a href="${notDoneUrl}" target="_blank" style="display:inline-block;padding:11px 20px;background:#dc2626;color:#ffffff;text-decoration:none;font-size:13.5px;font-weight:700;border-radius:6px;">
              &#10005; Not Done (Add Reason)
            </a>
          </td>
        </tr>
      </table>`
    : '';

  return baseLayout({
    preheader: `Please connect with ${brandName} for your ${freqLabel}, and mark Done or Not Done with reason.`,
    heading: `Client Meeting Reminder: ${brandName}${reminderTag}`,
    bodyHtml: `
      <p style="margin:0 0 12px;">Hi <strong>${name}</strong>,</p>
      <p style="margin:0 0 14px;">This is a friendly reminder to <strong>connect with the client (${brandName}) and complete your ${freqLabel.toLowerCase()}</strong>.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:14px 0;background:#f2f7fb;border:1px solid #cde2f3;border-left:4px solid ${accent};border-radius:8px;">
        <tr>
          <td style="padding:14px 16px;">
            <div style="font-size:16px;font-weight:700;color:#0e2436;margin-bottom:4px;">${brandName}</div>
            <div style="font-size:13px;color:#185c8c;">Meeting Type: <strong>${freqLabel}</strong></div>
            <div style="font-size:13px;color:#185c8c;">Scheduled Date &amp; Time: <strong>${dateText}</strong></div>
            ${agendaHtml}
            ${joinHtml}
          </td>
        </tr>
      </table>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;background:#fffbeb;border:1px solid #fde68a;border-left:4px solid #d97706;border-radius:8px;">
        <tr>
          <td style="padding:14px 16px;color:#78350f;font-size:13px;line-height:1.55;">
            <div style="font-weight:700;font-size:13.5px;margin-bottom:6px;color:#92400e;">Respond Directly From This Email:</div>
            <div style="margin-bottom:4px;">1. <strong>Connect with the client</strong> and conduct the meeting as scheduled.</div>
            <div style="margin-bottom:4px;">2. Click <strong>Mark as Done</strong> if completed (optional note).</div>
            <div>3. Click <strong>Not Done (Add Reason)</strong> if missed or pending (reason required).</div>
            ${emailResponseBtns}
          </td>
        </tr>
      </table>
      <p style="margin:12px 0 0;color:#4b5563;font-size:13px;">Or open the portal below to view all your assigned brand meetings.</p>
    `,
    ctaLabel: 'Open Brand Meetings',
    ctaUrl: portalUrl,
  });
}
