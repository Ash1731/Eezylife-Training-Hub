import nodemailer from 'nodemailer';

const user = (process.env.GMAIL_USER || process.env.SMTP_USER || '').trim();
const pass = (process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS || '').replace(/\s+/g, '');
const resendKey = (process.env.RESEND_API_KEY || '').trim();
const cc = (process.env.MAIL_CC || '').trim();
const from = process.env.MAIL_FROM || (user ? `Eezylife Training Hub <${user}>` : undefined);

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  family: 4,
  connectionTimeout: 12000,
  greetingTimeout: 12000,
  socketTimeout: 15000,
  auth: { user, pass },
});

function htmlToText(html = '') {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&rarr;/gi, '->')
    .replace(/&rsquo;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function sendViaResend({ to, subject, text, html }) {
  const payload = {
    from: from || 'Eezylife Training Hub <onboarding@resend.dev>',
    to: Array.isArray(to) ? to : [to],
    subject,
    text,
    html,
    ...(cc ? { cc: cc.split(',').map(s => s.trim()).filter(Boolean) } : {}),
  };
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || `Resend error (${res.status})`);
  }
  return { accepted: payload.to, rejected: [], messageId: data?.id || '', provider: 'resend' };
}

export async function sendMail(to, subject, html) {
  const text = htmlToText(html);

  // Best long-term delivery (Gmail + Outlook/M365): use Resend when RESEND_API_KEY is set
  if (resendKey && resendKey !== 're_your_api_key') {
    return sendViaResend({ to, subject, text, html });
  }

  // Fallback: Gmail SMTP (currently active)
  if (!user || !pass || pass === 'your_16_char_app_password') {
    return Promise.reject(new Error('Set RESEND_API_KEY or GMAIL_USER + GMAIL_APP_PASSWORD in server/.env'));
  }
  return transporter.sendMail({
    from,
    to,
    ...(cc ? { cc } : {}),
    subject,
    text,
    html,
  });
}
