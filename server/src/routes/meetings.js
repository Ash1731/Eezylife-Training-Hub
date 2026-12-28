import { Router } from 'express';
import jwt from 'jsonwebtoken';
import BrandMeeting from '../models/BrandMeeting.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';
import { sendMeetingReminderEmail } from '../jobs/scheduler.js';

const router = Router();

function escapeHtml(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderEmailResponsePage({ title, subtitle, bodyHtml }) {
  const portalUrl = escapeHtml(process.env.CLIENT_URL || 'http://localhost:5173');
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)} · Eezylife Training Hub</title>
    <style>
      body{margin:0;padding:24px 16px;background:#eef5fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0e2436;min-height:100vh;display:flex;align-items:center;justify-content:center;box-sizing:border-box}
      .card{width:100%;max-width:480px;background:#fff;border:1px solid #d7e5f0;border-radius:14px;overflow:hidden;box-shadow:0 18px 40px -22px rgba(14,36,54,.35)}
      .head{background:#0e2436;color:#fff;padding:20px 24px;border-bottom:4px solid #2f86c3}
      .head small{display:block;color:#9fd0f2;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px}
      .head h1{margin:0;font-size:19px}
      .head p{margin:4px 0 0;color:#cbd5e1;font-size:13px}
      .body{padding:24px}
      .meta{background:#f2f7fb;border:1px solid #cde2f3;border-radius:9px;padding:12px 14px;font-size:13px;line-height:1.5;margin-bottom:16px}
      .choice-row{display:flex;gap:10px;margin:10px 0 16px}
      .choice{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;padding:11px;border-radius:8px;border:2px solid #d7e5f0;font-weight:700;font-size:13.5px;cursor:pointer;background:#f8fafc;color:#334155}
      .choice input{margin:0}
      .choice.done:has(input:checked){background:#ecfdf5;border-color:#059669;color:#047857}
      .choice.notdone:has(input:checked){background:#fef2f2;border-color:#dc2626;color:#b91c1c}
      label.lbl{display:block;font-size:13px;font-weight:700;margin-bottom:6px}
      textarea{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;font:inherit;font-size:13.5px;min-height:92px;resize:vertical}
      textarea:focus{outline:none;border-color:#2f86c3;box-shadow:0 0 0 3px rgba(47,134,195,.15)}
      .btn{width:100%;margin-top:14px;padding:12px;border:0;border-radius:8px;background:#2f86c3;color:#fff;font-weight:700;font-size:14px;cursor:pointer}
      .btn:hover{background:#236fa4}
      .ok-box{background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;padding:14px;border-radius:10px;font-size:14px;line-height:1.5}
      .err-box{background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:14px;border-radius:10px;font-size:14px;line-height:1.5}
      .link{display:inline-block;margin-top:14px;color:#2f86c3;font-weight:600;text-decoration:none;font-size:13px}
    </style>
  </head>
  <body>
    <div class="card">
      <div class="head">
        <small>Eezylife Training Hub · Brand Meetings</small>
        <h1>${escapeHtml(title)}</h1>
        ${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ''}
      </div>
      <div class="body">
        ${bodyHtml}
        <a class="link" href="${portalUrl}">Open Eezylife Portal &rarr;</a>
      </div>
    </div>
  </body>
</html>`;
}

// Public email-link response form (token-signed, no login required)
router.get('/respond/:token', async (req, res) => {
  try {
    const payload = jwt.verify(req.params.token, process.env.JWT_SECRET);
    if (payload.purpose !== 'meeting_remark') {
      return res.status(400).send(renderEmailResponsePage({
        title: 'Invalid Link',
        bodyHtml: '<div class="err-box">This response link is invalid.</div>',
      }));
    }
    const meeting = await BrandMeeting.findById(payload.meetingId).populate('owner', 'name email role');
    if (!meeting || String(meeting.owner?._id) !== String(payload.ownerId)) {
      return res.status(404).send(renderEmailResponsePage({
        title: 'Meeting Not Found',
        bodyHtml: '<div class="err-box">This meeting no longer exists or the link is no longer valid.</div>',
      }));
    }

    const choice = req.query.choice === 'not_done' ? 'not_done' : 'done';
    const dateText = meeting.meetingDate ? new Date(meeting.meetingDate).toLocaleString() : '—';
    const existingReason = escapeHtml(meeting.remarkReason || '');
    const freqLabel = meeting.frequency === 'monthly' ? 'Monthly Review' : 'Weekly Sync';

    // True 1-click "Mark as Done" straight from email
    if (choice === 'done') {
      meeting.remarkStatus = 'done';
      meeting.status = 'completed';
      meeting.remarkUpdatedAt = new Date();
      meeting.lastCompletedAt = new Date();
      await meeting.save();

      try {
        await logAudit({
          req,
          user: meeting.owner,
          action: 'MEETING_REMARK_SUBMITTED',
          category: 'meeting',
          targetType: 'BrandMeeting',
          targetLabel: meeting.brandName,
          details: `${meeting.owner?.name || 'Employee'} marked "${meeting.brandName}" as Done (1-click from email)`,
        });
      } catch (logErr) {
        console.error('Audit log error for 1-click email done:', logErr.message);
      }

      return res.send(renderEmailResponsePage({
        title: 'Marked as Done!',
        subtitle: `${meeting.brandName} · ${freqLabel}`,
        bodyHtml: `
          <div class="ok-box" style="margin-bottom:16px;">
            <strong>&#10003; Thank you, ${escapeHtml(meeting.owner?.name || 'Team Member')}!</strong><br/>
            Your meeting for <strong>${escapeHtml(meeting.brandName)}</strong> (${escapeHtml(dateText)}) has been marked <strong>Done</strong> automatically.
          </div>
          <form method="POST" action="/api/meetings/respond/${encodeURIComponent(req.params.token)}">
            <input type="hidden" name="remarkStatus" value="done" />
            <label class="lbl" for="reason">Optional: Add meeting summary / note</label>
            <textarea id="reason" name="remarkReason" placeholder="Add any quick outcome or next step (optional)...">${existingReason}</textarea>
            <button type="submit" class="btn">Save Optional Note</button>
          </form>
        `,
      }));
    }

    res.send(renderEmailResponsePage({
      title: `Not Done Reason: ${meeting.brandName}`,
      subtitle: `${freqLabel} · ${meeting.owner?.name || 'Employee'}`,
      bodyHtml: `
        <div class="meta">
          <div><strong>Brand:</strong> ${escapeHtml(meeting.brandName)}</div>
          <div><strong>Scheduled:</strong> ${escapeHtml(dateText)}</div>
          ${meeting.agenda ? `<div><strong>Agenda:</strong> ${escapeHtml(meeting.agenda)}</div>` : ''}
        </div>
        <form method="POST" action="/api/meetings/respond/${encodeURIComponent(req.params.token)}">
          <div class="choice-row">
            <label class="choice done">
              <input type="radio" name="remarkStatus" value="done" />
              &#10003; Done
            </label>
            <label class="choice notdone">
              <input type="radio" name="remarkStatus" value="not_done" checked />
              &#10005; Not Done
            </label>
          </div>
          <label class="lbl" for="reason">Reason why Not Done (required) *</label>
          <textarea id="reason" name="remarkReason" required placeholder="e.g. Client rescheduled to Friday, brand team unavailable...">${existingReason}</textarea>
          <button type="submit" class="btn" style="background:#dc2626;">Submit Not Done Reason</button>
        </form>
      `,
    }));
  } catch {
    res.status(400).send(renderEmailResponsePage({
      title: 'Link Expired',
      bodyHtml: '<div class="err-box">This meeting response link has expired or is invalid. Please log in to the portal to update your remark.</div>',
    }));
  }
});

// Handle submission directly from the email response form
router.post('/respond/:token', async (req, res) => {
  try {
    const payload = jwt.verify(req.params.token, process.env.JWT_SECRET);
    if (payload.purpose !== 'meeting_remark') {
      return res.status(400).send(renderEmailResponsePage({
        title: 'Invalid Link',
        bodyHtml: '<div class="err-box">This response link is invalid.</div>',
      }));
    }
    const meeting = await BrandMeeting.findById(payload.meetingId).populate('owner', 'name email role');
    if (!meeting || String(meeting.owner?._id) !== String(payload.ownerId)) {
      return res.status(404).send(renderEmailResponsePage({
        title: 'Meeting Not Found',
        bodyHtml: '<div class="err-box">This meeting no longer exists.</div>',
      }));
    }

    const nextRemark = req.body.remarkStatus === 'not_done' ? 'not_done' : 'done';
    const reason = String(req.body.remarkReason || '').trim();
    if (nextRemark === 'not_done' && !reason) {
      return res.status(400).send(renderEmailResponsePage({
        title: 'Reason Required',
        subtitle: meeting.brandName,
        bodyHtml: `
          <div class="err-box" style="margin-bottom:14px;">Please provide a reason when marking a meeting as <strong>Not Done</strong>.</div>
          <a class="btn" style="display:block;text-align:center;text-decoration:none;box-sizing:border-box;" href="/api/meetings/respond/${encodeURIComponent(req.params.token)}?choice=not_done">Go Back &amp; Add Reason</a>
        `,
      }));
    }

    meeting.remarkStatus = nextRemark;
    meeting.remarkReason = reason;
    meeting.remarkUpdatedAt = new Date();
    meeting.status = nextRemark === 'done' ? 'completed' : 'missed';
    if (nextRemark === 'done') meeting.lastCompletedAt = new Date();
    await meeting.save();

    try {
      await logAudit({
        req,
        user: meeting.owner,
        action: 'MEETING_REMARK_SUBMITTED',
        category: 'meeting',
        targetType: 'BrandMeeting',
        targetLabel: meeting.brandName,
        details: `${meeting.owner?.name || 'Employee'} marked "${meeting.brandName}" as ${nextRemark === 'done' ? 'Done' : 'Not Done'} via email${reason ? ` — Reason: ${reason}` : ''}`,
      });
    } catch (logErr) {
      console.error('Audit log error for email remark:', logErr.message);
    }

    const statusText = nextRemark === 'done' ? 'Done' : 'Not Done';
    res.send(renderEmailResponsePage({
      title: 'Response Saved!',
      subtitle: meeting.brandName,
      bodyHtml: `
        <div class="${nextRemark === 'done' ? 'ok-box' : 'err-box'}">
          <strong>Thank you, ${escapeHtml(meeting.owner?.name || 'Team Member')}!</strong><br/>
          Your remark for <strong>${escapeHtml(meeting.brandName)}</strong> has been recorded as <strong>${statusText}</strong>.
          ${reason ? `<br/><br/><strong>Remark / Reason:</strong> ${escapeHtml(reason)}` : ''}
        </div>
      `,
    }));
  } catch {
    res.status(400).send(renderEmailResponsePage({
      title: 'Link Expired',
      bodyHtml: '<div class="err-box">This meeting response link has expired. Please log in to the portal to update your remark.</div>',
    }));
  }
});

router.use(requireAuth);

const ALLOWED_FREQ = new Set(['weekly', 'monthly']);
const ALLOWED_STATUS = new Set(['scheduled', 'completed', 'rescheduled', 'missed']);

function cleanMeetingLink(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return `https://${s}`;
}

function cleanActionItems(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map(item => ({
      text: String(item?.text || '').trim(),
      done: !!item?.done,
    }))
    .filter(item => item.text.length > 0)
    .slice(0, 30);
}

// List meetings (Admin sees all; Employee sees their own assigned meetings)
router.get('/', async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { owner: req.user.id };
  const items = await BrandMeeting.find(filter)
    .populate('owner', 'name department designation role email')
    .populate('createdBy', 'name role')
    .sort({ meetingDate: 1, createdAt: -1 })
    .lean();
  res.json(items);
});

// Create a brand meeting — ADMIN ONLY
router.post('/', async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only admin can schedule brand meetings.' });
  }
  try {
    const brandName = String(req.body.brandName || '').trim();
    if (!brandName) return res.status(400).json({ message: 'Brand / Account name is required' });

    const meetingDate = req.body.meetingDate ? new Date(req.body.meetingDate) : null;
    if (!meetingDate || Number.isNaN(meetingDate.getTime())) {
      return res.status(400).json({ message: 'Valid meeting date and time is required' });
    }

    const frequency = ALLOWED_FREQ.has(req.body.frequency) ? req.body.frequency : 'weekly';
    const status = ALLOWED_STATUS.has(req.body.status) ? req.body.status : 'scheduled';
    const ownerId = req.body.ownerId || req.user.id;

    const ownerUser = await User.findById(ownerId).select('name email role').lean();
    if (!ownerUser) return res.status(404).json({ message: 'Selected employee not found' });

    const doc = await BrandMeeting.create({
      brandName,
      owner: ownerUser._id,
      createdBy: req.user.id,
      frequency,
      meetingDate,
      status,
      meetingLink: cleanMeetingLink(req.body.meetingLink),
      secondaryEmail: String(req.body.secondaryEmail || '').trim().toLowerCase(),
      agenda: String(req.body.agenda || '').trim(),
      notes: String(req.body.notes || '').trim(),
      actionItems: cleanActionItems(req.body.actionItems),
      lastCompletedAt: status === 'completed' ? new Date() : null,
      remarkStatus: status === 'completed' ? 'done' : status === 'missed' ? 'not_done' : 'pending',
    });

    const populated = await BrandMeeting.findById(doc._id)
      .populate('owner', 'name department designation role email')
      .populate('createdBy', 'name role')
      .lean();

    const actor = await User.findById(req.user.id).select('name email role').lean();
    await logAudit({
      req,
      user: actor,
      action: 'MEETING_CREATED',
      category: 'meeting',
      targetType: 'BrandMeeting',
      targetLabel: brandName,
      details: `Scheduled ${frequency} meeting for ${brandName} (assigned to ${ownerUser.name})`,
    });

    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not create meeting' });
  }
});

// Employee (owner) or Admin submits Done / Not Done remark with reason
router.patch('/:id/remark', async (req, res) => {
  try {
    const meeting = await BrandMeeting.findById(req.params.id);
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' });

    const isOwner = String(meeting.owner) === String(req.user.id);
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({ message: 'You can only submit remarks for your own meetings.' });
    }

    const nextRemark = req.body.remarkStatus;
    if (nextRemark !== 'done' && nextRemark !== 'not_done') {
      return res.status(400).json({ message: 'Please choose Done or Not Done.' });
    }
    const reason = String(req.body.remarkReason || '').trim();
    if (nextRemark === 'not_done' && !reason) {
      return res.status(400).json({ message: 'Please provide a reason when marking Not Done.' });
    }

    meeting.remarkStatus = nextRemark;
    meeting.remarkReason = reason;
    meeting.remarkUpdatedAt = new Date();
    if (nextRemark === 'done') {
      meeting.status = 'completed';
      meeting.lastCompletedAt = new Date();
    } else {
      meeting.status = 'missed';
    }
    await meeting.save();

    const populated = await BrandMeeting.findById(meeting._id)
      .populate('owner', 'name department designation role email')
      .populate('createdBy', 'name role')
      .lean();

    const actor = await User.findById(req.user.id).select('name email role').lean();
    await logAudit({
      req,
      user: actor,
      action: 'MEETING_REMARK_SUBMITTED',
      category: 'meeting',
      targetType: 'BrandMeeting',
      targetLabel: meeting.brandName,
      details: `${actor?.name || 'Employee'} marked "${meeting.brandName}" as ${nextRemark === 'done' ? 'Done' : 'Not Done'}${reason ? ` — Reason: ${reason}` : ''}`,
    });

    res.json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not submit remark' });
  }
});

// Send reminder email manually — ADMIN ONLY
router.post('/:id/remind', async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only admin can send meeting reminders.' });
  }
  const meeting = await BrandMeeting.findById(req.params.id).populate('owner', 'name email department designation role');
  if (!meeting) return res.status(404).json({ message: 'Meeting not found' });
  if (!meeting.owner?.email) {
    return res.status(400).json({ message: 'Assigned employee does not have a registered email.' });
  }

  try {
    await sendMeetingReminderEmail(meeting);
    const recipients = Array.from(new Set([
      meeting.owner.email,
      ...(meeting.secondaryEmail ? [meeting.secondaryEmail] : []),
    ].filter(Boolean)));
    try {
      const actor = await User.findById(req.user.id).select('name email role').lean();
      await logAudit({
        req,
        user: actor,
        action: 'MEETING_REMINDER_SENT',
        category: 'meeting',
        targetType: 'BrandMeeting',
        targetLabel: meeting.brandName,
        details: `Sent ${meeting.frequency} reminder email for ${meeting.brandName} to ${recipients.join(', ')}`,
      });
    } catch (logErr) {
      console.error('Audit log error after sending meeting reminder:', logErr.message);
    }
    res.json({
      ok: true,
      reminderSentAt: meeting.reminderSentAt,
      reminderCount: meeting.reminderCount,
      sentTo: recipients.join(', '),
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to send reminder email' });
  }
});

// Update full meeting details — ADMIN ONLY
router.patch('/:id', async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Employees can only submit Done / Not Done remark with reason.' });
  }
  try {
    const meeting = await BrandMeeting.findById(req.params.id);
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' });

    if (req.body.brandName !== undefined) {
      const b = String(req.body.brandName || '').trim();
      if (!b) return res.status(400).json({ message: 'Brand / Account name cannot be empty' });
      meeting.brandName = b;
    }
    if (req.body.frequency !== undefined && ALLOWED_FREQ.has(req.body.frequency)) {
      meeting.frequency = req.body.frequency;
    }
    if (req.body.meetingDate !== undefined) {
      const d = new Date(req.body.meetingDate);
      if (Number.isNaN(d.getTime())) return res.status(400).json({ message: 'Invalid meeting date' });
      const prevTime = meeting.meetingDate ? new Date(meeting.meetingDate).getTime() : 0;
      if (prevTime !== d.getTime()) {
        meeting.dayBeforeSlot1SentAt = null;
        meeting.dayBeforeSlot2SentAt = null;
      }
      meeting.meetingDate = d;
    }
    if (req.body.status !== undefined && ALLOWED_STATUS.has(req.body.status)) {
      if (req.body.status === 'completed' && meeting.status !== 'completed') {
        meeting.lastCompletedAt = new Date();
        meeting.remarkStatus = 'done';
      } else if (req.body.status === 'missed') {
        meeting.remarkStatus = 'not_done';
      } else if (req.body.status === 'scheduled' || req.body.status === 'rescheduled') {
        meeting.remarkStatus = 'pending';
      }
      meeting.status = req.body.status;
    }
    if (req.body.meetingLink !== undefined) {
      meeting.meetingLink = cleanMeetingLink(req.body.meetingLink);
    }
    if (req.body.secondaryEmail !== undefined) {
      meeting.secondaryEmail = String(req.body.secondaryEmail || '').trim().toLowerCase();
    }
    if (req.body.agenda !== undefined) {
      meeting.agenda = String(req.body.agenda || '').trim();
    }
    if (req.body.notes !== undefined) {
      meeting.notes = String(req.body.notes || '').trim();
    }
    if (req.body.actionItems !== undefined) {
      meeting.actionItems = cleanActionItems(req.body.actionItems);
    }
    if (req.body.ownerId) {
      const exists = await User.findById(req.body.ownerId).select('_id').lean();
      if (!exists) return res.status(404).json({ message: 'Selected employee not found' });
      meeting.owner = exists._id;
    }

    await meeting.save();

    const populated = await BrandMeeting.findById(meeting._id)
      .populate('owner', 'name department designation role email')
      .populate('createdBy', 'name role')
      .lean();

    const actor = await User.findById(req.user.id).select('name email role').lean();
    await logAudit({
      req,
      user: actor,
      action: 'MEETING_UPDATED',
      category: 'meeting',
      targetType: 'BrandMeeting',
      targetLabel: meeting.brandName,
      details: `Updated ${meeting.frequency} meeting for ${meeting.brandName} (status: ${meeting.status})`,
    });

    res.json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not update meeting' });
  }
});

// Delete a brand meeting — ADMIN ONLY
router.delete('/:id', async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only admin can delete brand meetings.' });
  }
  const meeting = await BrandMeeting.findById(req.params.id);
  if (!meeting) return res.status(404).json({ message: 'Meeting not found' });

  const label = meeting.brandName;
  await meeting.deleteOne();

  const actor = await User.findById(req.user.id).select('name email role').lean();
  await logAudit({
    req,
    user: actor,
    action: 'MEETING_DELETED',
    category: 'meeting',
    targetType: 'BrandMeeting',
    targetLabel: label,
    details: `Deleted meeting for ${label}`,
  });

  res.json({ ok: true });
});

export default router;
