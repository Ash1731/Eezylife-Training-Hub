import nodemailer from 'nodemailer';

const user = (process.env.GMAIL_USER || process.env.SMTP_USER || '').trim();
const pass = (process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS || '').replace(/\s+/g, '');
const from = process.env.MAIL_FROM || (user ? `Eezylife Training Hub <${user}>` : undefined);

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user, pass },
});

export function sendMail(to, subject, html) {
  if (!user || !pass || pass === 'your_16_char_app_password') {
    return Promise.reject(new Error('Set GMAIL_USER and GMAIL_APP_PASSWORD in server/.env'));
  }
  return transporter.sendMail({ from, to, subject, html });
}
