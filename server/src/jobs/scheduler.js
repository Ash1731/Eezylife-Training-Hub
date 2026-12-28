import cron from 'node-cron';
import jwt from 'jsonwebtoken';
import Assignment from '../models/Assignment.js';
import Training from '../models/Training.js';
import BrandMeeting from '../models/BrandMeeting.js';
import { sendMail } from '../utils/mailer.js';
import { reminderEmail, meetingReminderEmail } from '../utils/emailTemplates.js';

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

function getLocalDateParts(dateVal, tz) {
  const d = new Date(dateVal);
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(d);
  const map = {};
  for (const p of parts) map[p.type] = p.value;
  return {
    ymd: `${map.year}-${map.month}-${map.day}`,
    hour: Number(map.hour === '24' ? 0 : map.hour),
  };
}

export async function sendMeetingReminderEmail(meeting, opts = {}) {
  const recipients = Array.from(new Set([
    meeting?.owner?.email,
    meeting?.secondaryEmail,
  ].map(e => String(e || '').trim().toLowerCase()).filter(Boolean)));
  if (recipients.length === 0) {
    throw new Error('Employee registered email is missing');
  }
  const freqLabel = meeting.frequency === 'monthly' ? 'Monthly' : 'Weekly';
  const slotLabel = opts.slotLabel || '';
  const subject = slotLabel
    ? `${freqLabel} Meeting Reminder (${slotLabel}): ${meeting.brandName}`
    : `${freqLabel} Meeting Reminder: ${meeting.brandName}`;

  const token = jwt.sign(
    {
      purpose: 'meeting_remark',
      meetingId: String(meeting._id),
      ownerId: String(meeting.owner._id),
    },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );
  const apiBase = (process.env.API_PUBLIC_URL || process.env.API_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/+$/, '');
  const doneUrl = `${apiBase}/api/meetings/respond/${encodeURIComponent(token)}?choice=done`;
  const notDoneUrl = `${apiBase}/api/meetings/respond/${encodeURIComponent(token)}?choice=not_done`;

  await sendMail(
    recipients,
    subject,
    meetingReminderEmail({
      name: meeting.owner.name || 'Team Member',
      brandName: meeting.brandName,
      frequency: meeting.frequency,
      meetingDate: meeting.meetingDate,
      agenda: meeting.agenda,
      meetingLink: meeting.meetingLink,
      slotLabel,
      doneUrl,
      notDoneUrl,
      portalUrl: process.env.CLIENT_URL,
    })
  );
  meeting.reminderSentAt = new Date();
  meeting.reminderCount = (meeting.reminderCount || 0) + 1;
  if (opts.slot === 1) meeting.dayBeforeSlot1SentAt = new Date();
  if (opts.slot === 2) meeting.dayBeforeSlot2SentAt = new Date();
  await meeting.save();
}

// Auto-reminder engine: sends TWO reminders ONE DAY BEFORE every pending meeting
// Slot 1: Morning (~09:00 APP_TZ) | Slot 2: Evening (~18:00 APP_TZ)
async function sendMeetingReminders() {
  const tz = process.env.APP_TZ || 'Asia/Kolkata';
  const now = new Date();
  const todayLocal = getLocalDateParts(now, tz);
  const tomorrow = new Date(now.getTime() + DAY);
  const tomorrowYmd = getLocalDateParts(tomorrow, tz).ymd;

  const meetings = await BrandMeeting.find({
    status: { $ne: 'completed' },
    remarkStatus: { $ne: 'done' },
  }).populate('owner', 'name email active');

  for (const m of meetings) {
    if (!m.owner || !m.owner.email || m.owner.active === false) continue;
    const dueMs = new Date(m.meetingDate).getTime();
    if (Number.isNaN(dueMs)) continue;

    const meetingYmd = getLocalDateParts(m.meetingDate, tz).ymd;

    // 1 day before meeting: send 2 reminders (09:00 Morning & 18:00 Evening)
    if (meetingYmd === tomorrowYmd) {
      if (todayLocal.hour >= 9 && !m.dayBeforeSlot1SentAt) {
        try {
          await sendMeetingReminderEmail(m, { slot: 1, slotLabel: '1/2 · Tomorrow Morning' });
        } catch (err) {
          console.error('Meeting 1st day-before reminder failed for', m.owner.email, err.message);
        }
      }
      if (todayLocal.hour >= 18 && !m.dayBeforeSlot2SentAt) {
        try {
          await sendMeetingReminderEmail(m, { slot: 2, slotLabel: '2/2 · Tomorrow Evening' });
        } catch (err) {
          console.error('Meeting 2nd day-before reminder failed for', m.owner.email, err.message);
        }
      }
    }
  }
}

export function startJobs() {
  const tz = process.env.APP_TZ || 'Asia/Kolkata';
  cron.schedule('0 9 * * *', sendReminders, { timezone: tz });        // daily 09:00 training reminders
  cron.schedule('0 * * * *', sendMeetingReminders, { timezone: tz }); // hourly check so 09:00 & 18:00 2x day-before reminders never miss
  cron.schedule('30 0 * * *', markMissed, { timezone: tz });          // daily 00:30
  console.log(`Scheduler active (${tz}): training 09:00, meetings 2x day-before (09:00 & 18:00)`);
}
