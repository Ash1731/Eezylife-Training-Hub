import cron from 'node-cron';
import Assignment from '../models/Assignment.js';
import Training from '../models/Training.js';
import { sendMail } from '../utils/mailer.js';
import { reminderEmail } from '../utils/emailTemplates.js';

const DAY = 24 * 60 * 60 * 1000;

export async function sendReminderEmail(a) {
  const when = a.training.scheduledAt;
  const diffDays = Math.max(0, Math.ceil((new Date(when) - Date.now()) / DAY));
  const whenText = diffDays === 0 ? 'today' : `in ${diffDays} day${diffDays === 1 ? '' : 's'}`;
  await sendMail(
    a.user.email,
    `Reminder: "${a.training.title}" is due ${whenText}`,
    reminderEmail({
      name: a.user.name,
      title: a.training.title,
      topic: a.training.topic,
      scheduledAt: when,
      whenText,
      portalUrl: process.env.CLIENT_URL,
    })
  );
  a.reminderSentAt = new Date();
  await a.save();
}

// Remind employees whose training starts within the next 3 days and who have not completed it
async function sendReminders() {
  const now = new Date();
  const soon = new Date(now.getTime() + 3 * DAY);

  const due = await Assignment.find({
    status: 'pending',
    reminderSentAt: { $exists: false },
  }).populate('training user');

  for (const a of due) {
    if (!a.training || !a.user) continue;
    const when = a.training.scheduledAt;
    if (when < now || when > soon) continue;
    try {
      await sendReminderEmail(a);
    } catch (err) {
      console.error('Reminder failed for', a.user.email, err.message);
    }
  }
}

// Mark pending assignments as missed once their training window has ended
async function markMissed() {
  const expired = await Training.find({ windowEnd: { $lt: new Date() } }).select('_id').lean();
  if (!expired.length) return;
  const res = await Assignment.updateMany(
    { status: 'pending', training: { $in: expired.map(t => t._id) } },
    { $set: { status: 'missed' } },
  );
  if (res.modifiedCount) console.log(`Marked ${res.modifiedCount} assignments as missed`);
}

export function startJobs() {
  const tz = process.env.APP_TZ || 'UTC';
  cron.schedule('0 9 * * *', sendReminders, { timezone: tz });  // daily 09:00
  cron.schedule('30 0 * * *', markMissed, { timezone: tz });    // daily 00:30
}
