import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import User from '../models/User.js';
import Training from '../models/Training.js';
import Assignment from '../models/Assignment.js';
import AuditLog from '../models/AuditLog.js';
import Setting from '../models/Setting.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { parseVideoUrl } from '../utils/embedUrl.js';
import { sendMail } from '../utils/mailer.js';
import { welcomeEmail, resetPasswordEmail } from '../utils/emailTemplates.js';
import { sendReminderEmail } from '../jobs/scheduler.js';
import { logAudit } from '../utils/audit.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

// Organizational hierarchy resolver (Admin -> Director -> Manager -> TL -> ATL -> Senior -> Executive -> Trainee)
function getHierarchyMeta(user = {}) {
  const raw = String(user.designation || '').trim().toLowerCase();
  const dept = String(user.department || '').trim().toLowerCase();
  const text = `${raw} ${dept}`.trim();
  const exactLabel = String(user.designation || '').trim() || String(user.department || '').trim();

  if (/\b(admin|administrator|super\s*admin|sys\s*admin)\b/.test(text)) {
    return { rank: 0, tier: 'admin', label: exactLabel || 'Admin' };
  }
  if (/\b(director|founder|co-founder|ceo|cxo|vp|vice president|head)\b/.test(text)) {
    return { rank: 1, tier: 'director', label: exactLabel || 'Director' };
  }
  if (/\b(manager|mgr)\b/.test(text) && !/\b(assistant|asst)\b/.test(text)) {
    return { rank: 2, tier: 'manager', label: exactLabel || 'Manager' };
  }
  if (/\b(atl|assistant team lead|asst\.?\s*team lead|assistant tl)\b/.test(text)) {
    return { rank: 4, tier: 'atl', label: exactLabel || 'ATL' };
  }
  if (/\b(tl|team lead|team leader|lead)\b/.test(text)) {
    return { rank: 3, tier: 'tl', label: exactLabel || 'Team Lead (TL)' };
  }
  if (/\b(senior|sr\.?|sr\b)\b/.test(text)) {
    return { rank: 5, tier: 'senior', label: exactLabel || 'Senior E-Commerce Executive' };
  }
  if (/\b(trainee|intern|apprentice|fresher)\b/.test(text)) {
    return { rank: 7, tier: 'trainee', label: exactLabel || 'Trainee' };
  }
  if (/\b(executive|excutive|exicutive|e-commerce|ecommerce|web dev|developer|designer|analyst|specialist|associate)\b/.test(text)) {
    return { rank: 6, tier: 'executive', label: exactLabel || 'E-Commerce Executive' };
  }
  return { rank: 8, tier: 'member', label: exactLabel };
}

function cleanThumbnail(data) {
  if (!data) return '';
  const str = String(data).trim();
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(str) && str.length <= 3_500_000) {
    return str;
  }
  return '';
}

function parseTrainingDate(dateValue) {
  const when = new Date(dateValue);
  if (Number.isNaN(when.getTime())) {
    throw new Error('Please choose a valid training date and time');
  }
  const day = when.getDate();
  const outsideWindow = day < 1 || day > 15;
  return { when, outsideWindow };
}

const WINDOW_WARNING = 'Note: Trainings should normally be scheduled between the 1st and 15th of every month.';

// Register an employee; a temporary password is emailed
router.post('/employees', async (req, res) => {
  const { name, email, department, designation, assignedTopic, trainingDate, role, managerName } = req.body;
  if (!name || !email) {
    return res.status(400).json({ message: 'Name and email are required' });
  }
  let parsedDate;
  let outsideWindow = false;
  if (trainingDate) {
    try {
      const parsed = parseTrainingDate(trainingDate);
      parsedDate = parsed.when;
      outsideWindow = parsed.outsideWindow;
    } catch (err) {
      return res.status(400).json({ message: err.message });
    }
  }

  const tempPassword = crypto.randomBytes(5).toString('hex');
  try {
    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role: role === 'admin' ? 'admin' : 'employee',
      department: department?.trim() || '',
      designation: designation?.trim() || '',
      managerName: managerName?.trim() || '',
      assignedTopic: assignedTopic?.trim() || '',
      trainingDate: parsedDate,
      passwordHash: await bcrypt.hash(tempPassword, 12),
      tempPassword,
      mustChangePassword: true,
    });
    const actor = await User.findById(req.user.id).select('name email role').lean();
    await logAudit({
      req,
      user: actor,
      action: 'EMPLOYEE_CREATED',
      category: 'employee',
      targetType: 'User',
      targetLabel: user.email,
      details: `Registered ${user.name}${user.assignedTopic ? ` (topic: ${user.assignedTopic})` : ''}`,
    });
    try {
      await sendMail(
        user.email,
        'Welcome to Eezylife Systems — Your login details',
        welcomeEmail({
          name: user.name,
          email: user.email,
          tempPassword,
          topic: user.assignedTopic,
          trainingDate: user.trainingDate,
          portalUrl: process.env.CLIENT_URL,
        })
      );
      user.welcomeEmailSentAt = new Date();
      await user.save();
    } catch (mailErr) {
      console.error('Welcome email failed:', mailErr.message);
      await logAudit({
        user: actor,
        action: 'WELCOME_EMAIL_FAILED',
        category: 'employee',
        targetType: 'User',
        targetLabel: user.email,
        details: `Welcome email failed: ${mailErr.message}`,
      });
      return res.status(201).json({
        id: user._id,
        name: user.name,
        email: user.email,
        emailSent: false,
        warning: `Employee created, but email failed (${mailErr.message}). Share the login details below manually.`,
        windowWarning: outsideWindow ? WINDOW_WARNING : undefined,
        tempPassword,
      });
    }
    res.status(201).json({
      id: user._id,
      name: user.name,
      email: user.email,
      emailSent: true,
      tempPassword,
      windowWarning: outsideWindow ? WINDOW_WARNING : undefined,
    });
  } catch (err) {
    res.status(400).json({ message: err.code === 11000 ? 'Email already registered' : err.message });
  }
});

router.get('/employees', async (req, res) => {
  const [users, assignments] = await Promise.all([
    User.find({ email: { $ne: 'your.name@yourcompany.com' } }).select('-passwordHash').sort({ role: 1, name: 1 }).lean(),
    Assignment.find({}).populate('training', 'title topic scheduledAt points').lean(),
  ]);

  const byUser = new Map();
  for (const a of assignments) {
    if (!a.training) continue;
    const key = String(a.user);
    if (!byUser.has(key)) byUser.set(key, []);
    byUser.get(key).push(a);
  }

  const enriched = users.map(u => {
    const list = byUser.get(String(u._id)) || [];
    const sorted = list.sort((a, b) => new Date(b.training.scheduledAt) - new Date(a.training.scheduledAt));
    const h = getHierarchyMeta(u);
    return {
      ...u,
      hierarchyRank: h.rank,
      hierarchyTier: h.tier,
      hierarchyLabel: h.label,
      stats: {
        total: list.length,
        completed: list.filter(x => x.status === 'completed').length,
        pending: list.filter(x => x.status === 'pending').length,
        missed: list.filter(x => x.status === 'missed').length,
        points: list.reduce((sum, x) => sum + (x.pointsEarned || 0), 0),
      },
      latestAssignment: sorted[0] || null,
    };
  });

  // Sort strictly by organizational hierarchy (Admin -> Director -> Manager -> TL -> ATL -> Senior -> Executive -> Trainee)
  enriched.sort((a, b) => {
    if (a.hierarchyRank !== b.hierarchyRank) return a.hierarchyRank - b.hierarchyRank;
    if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
    return String(a.name || '').localeCompare(String(b.name || ''));
  });

  res.set('Cache-Control', 'no-store');
  res.json(enriched);
});

router.patch('/employees/:id', async (req, res) => {
  try {
    const existing = await User.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Employee not found' });

    const setFields = {};
    const unsetFields = {};

    if (req.body.name !== undefined) {
      const cleanName = String(req.body.name).trim();
      if (!cleanName) return res.status(400).json({ message: 'Name is required' });
      setFields.name = cleanName;
    }
    if (req.body.email !== undefined) {
      const cleanEmail = String(req.body.email).trim().toLowerCase();
      if (!cleanEmail) return res.status(400).json({ message: 'Work email is required' });
      if (cleanEmail !== existing.email) {
        const dup = await User.findOne({ email: cleanEmail, _id: { $ne: existing._id } }).select('_id').lean();
        if (dup) return res.status(409).json({ message: 'Another employee already uses that email' });
        setFields.email = cleanEmail;
      }
    }
    if (req.body.department !== undefined) setFields.department = String(req.body.department).trim();
    if (req.body.designation !== undefined) setFields.designation = String(req.body.designation).trim();
    if (req.body.assignedTopic !== undefined) setFields.assignedTopic = String(req.body.assignedTopic).trim();
    if (req.body.active !== undefined) setFields.active = !!req.body.active;

    if (req.body.role !== undefined) {
      const nextRole = req.body.role === 'admin' ? 'admin' : 'employee';
      if (String(req.params.id) === String(req.user.id) && nextRole !== 'admin') {
        return res.status(400).json({ message: 'You cannot remove admin access from yourself' });
      }
      setFields.role = nextRole;
    }

    if (req.body.managerName !== undefined) {
      const rawMgrName = String(req.body.managerName || '').trim();
      setFields.managerName = rawMgrName;
      if (!rawMgrName) {
        setFields.manager = null;
      } else {
        const escaped = rawMgrName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const matched = await User.findOne({ name: new RegExp(`^${escaped}$`, 'i') }).select('_id').lean();
        setFields.manager = matched ? matched._id : null;
      }
    }

    if (req.body.trainingDate) {
      setFields.trainingDate = parseTrainingDate(req.body.trainingDate).when;
    } else if (req.body.trainingDate === '') {
      unsetFields.trainingDate = 1;
    }

    const updateOp = {};
    if (Object.keys(setFields).length > 0) updateOp.$set = setFields;
    if (Object.keys(unsetFields).length > 0) updateOp.$unset = unsetFields;

    const user = Object.keys(updateOp).length > 0
      ? await User.findByIdAndUpdate(req.params.id, updateOp, { new: true }).select('-passwordHash').lean()
      : await User.findById(req.params.id).select('-passwordHash').lean();
    if (!user) return res.status(404).json({ message: 'Employee not found' });

    const actor = await User.findById(req.user.id).select('name email role').lean();
    await logAudit({
      req,
      user: actor,
      action: 'EMPLOYEE_UPDATED',
      category: 'employee',
      targetType: 'User',
      targetLabel: user.email || req.params.id,
      details: `Updated details for ${user.name || 'employee'}${user.designation ? ` (${user.designation})` : ''}${user.assignedTopic ? ` · topic: ${user.assignedTopic}` : ''}`,
    });

    const h = getHierarchyMeta(user);
    res.json({
      ...user,
      hierarchyRank: h.rank,
      hierarchyTier: h.tier,
      hierarchyLabel: h.label,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Promote an employee to admin or demote back to employee
router.patch('/employees/:id/role', async (req, res) => {
  const nextRole = req.body.role === 'admin' ? 'admin' : 'employee';
  if (String(req.params.id) === String(req.user.id) && nextRole !== 'admin') {
    return res.status(400).json({ message: 'You cannot remove admin access from yourself' });
  }
  const target = await User.findByIdAndUpdate(
    req.params.id,
    { role: nextRole },
    { new: true }
  ).select('-passwordHash');
  if (!target) return res.status(404).json({ message: 'User not found' });

  const actor = await User.findById(req.user.id).select('name email role').lean();
  await logAudit({
    req,
    user: actor,
    action: nextRole === 'admin' ? 'PROMOTED_TO_ADMIN' : 'DEMOTED_TO_EMPLOYEE',
    category: 'employee',
    targetType: 'User',
    targetLabel: target.email,
    details: `${target.name} role changed to ${nextRole}`,
  });
  res.json({ ok: true, role: target.role, email: target.email });
});

// Toggle whether the Account Managers table is live/visible to all employees
router.get('/account-managers/live', async (req, res) => {
  const doc = await Setting.findOne({ key: 'account_managers_live' }).lean();
  res.json({ isLive: !!doc?.value });
});

router.patch('/account-managers/live', async (req, res) => {
  const isLive = !!req.body.isLive;
  await Setting.findOneAndUpdate(
    { key: 'account_managers_live' },
    { value: isLive },
    { upsert: true, new: true }
  );
  const actor = await User.findById(req.user.id).select('name email role').lean();
  await logAudit({
    req,
    user: actor,
    action: isLive ? 'ACCOUNTS_PUBLISHED_LIVE' : 'ACCOUNTS_HIDDEN',
    category: 'employee',
    targetType: 'Setting',
    targetLabel: 'Account Managers',
    details: isLive
      ? 'Made Account Managers table visible to all employees (read-only)'
      : 'Hid Account Managers table from employees',
  });
  res.json({ ok: true, isLive });
});

// Update an employee's managed Ecommerce / Quick Commerce accounts, designation, and reporting manager (TL)
router.patch('/employees/:id/accounts', async (req, res) => {
  const raw = Array.isArray(req.body.accounts) ? req.body.accounts : [];
  const allowed = new Set(['ecommerce', 'quickcommerce', 'other']);
  const seen = new Set();
  const clean = [];
  for (const item of raw) {
    const accountName = String(item?.accountName || '').trim();
    const name = String(item?.name || '').trim();
    const category = allowed.has(item?.category) ? item.category : 'ecommerce';
    if (!name) continue;
    const key = `${accountName.toLowerCase()}:${category}:${name.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push({ accountName, name, category });
  }

  const update = { managedAccounts: clean };
  if (req.body.designation !== undefined) {
    update.designation = String(req.body.designation || '').trim();
  }
  if (req.body.managerName !== undefined) {
    const rawMgrName = String(req.body.managerName || '').trim();
    update.managerName = rawMgrName;
    if (!rawMgrName) {
      update.manager = null;
    } else {
      const escaped = rawMgrName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matched = await User.findOne({
        name: { $regex: new RegExp(`^${escaped}$`, 'i') },
        _id: { $ne: req.params.id },
      }).select('_id').lean();
      update.manager = matched ? matched._id : null;
    }
  } else if (req.body.manager !== undefined) {
    const mgrId = req.body.manager ? String(req.body.manager).trim() : '';
    update.manager = mgrId && mgrId !== String(req.params.id) ? mgrId : null;
  }

  const target = await User.findByIdAndUpdate(req.params.id, update, { new: true }).select('-passwordHash');
  if (!target) return res.status(404).json({ message: 'Employee not found' });

  const actor = await User.findById(req.user.id).select('name email role').lean();
  await logAudit({
    req,
    user: actor,
    action: 'ACCOUNTS_UPDATED',
    category: 'employee',
    targetType: 'User',
    targetLabel: target.email,
    details: `Updated accounts/team for ${target.name} (${clean.length} channel${clean.length === 1 ? '' : 's'}${target.designation ? `, ${target.designation}` : ''})`,
  });

  res.json({
    ok: true,
    managedAccounts: target.managedAccounts,
    designation: target.designation,
    manager: target.manager,
    managerName: target.managerName,
  });
});

router.patch('/employees/:id/active', async (req, res) => {
  const target = await User.findByIdAndUpdate(req.params.id, { active: !!req.body.active }, { new: true }).select('-passwordHash');
  const actor = await User.findById(req.user.id).select('name email role').lean();
  await logAudit({
    req,
    user: actor,
    action: target?.active ? 'EMPLOYEE_ACTIVATED' : 'EMPLOYEE_DEACTIVATED',
    category: 'employee',
    targetType: 'User',
    targetLabel: target?.email || req.params.id,
    details: `${target?.name || 'Employee'} set to ${target?.active ? 'active' : 'inactive'}`,
  });
  res.json({ ok: true });
});

// Reset temporary password and email it to the member
router.post('/employees/:id/reset-password', async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ message: 'Employee not found' });
  }
  const tempPassword = crypto.randomBytes(5).toString('hex');
  user.passwordHash = await bcrypt.hash(tempPassword, 12);
  user.tempPassword = tempPassword;
  user.mustChangePassword = true;
  await user.save();

  const actor = await User.findById(req.user.id).select('name email role').lean();
  await logAudit({
    req,
    user: actor,
    action: 'EMPLOYEE_PASSWORD_RESET',
    category: 'employee',
    targetType: 'User',
    targetLabel: user.email,
    details: `Generated new temporary password for ${user.name}`,
  });

  // Respond immediately so the admin dashboard feels instant; send Gmail in the background
  res.json({ ok: true, email: user.email, tempPassword, emailSent: true, queued: true });

  sendMail(
    user.email,
    'Your new Eezylife Systems login details',
    resetPasswordEmail({
      name: user.name,
      email: user.email,
      tempPassword,
      portalUrl: process.env.CLIENT_URL,
    })
  )
    .then(async () => {
      await User.findByIdAndUpdate(user._id, { welcomeEmailSentAt: new Date() });
    })
    .catch(async mailErr => {
      console.error('Reset email failed:', mailErr.message);
      await logAudit({
        user: actor,
        action: 'RESET_EMAIL_FAILED',
        category: 'employee',
        targetType: 'User',
        targetLabel: user.email,
        details: `Email failed: ${mailErr.message}`,
      });
    });
});

// Delete a member and their assignments (frees the email for re-registration; blocks deleting own account)
router.delete('/employees/:id', async (req, res) => {
  if (String(req.params.id) === String(req.user.id)) {
    return res.status(400).json({ message: 'You cannot delete your own admin account' });
  }
  const emp = await User.findById(req.params.id).select('name email role').lean();
  if (!emp) {
    return res.status(404).json({ message: 'Employee not found' });
  }
  await Assignment.deleteMany({ user: emp._id });
  await User.findByIdAndDelete(emp._id);

  const actor = await User.findById(req.user.id).select('name email role').lean();
  await logAudit({
    req,
    user: actor,
    action: 'EMPLOYEE_DELETED',
    category: 'employee',
    targetType: 'User',
    targetLabel: emp.email,
    details: `Deleted employee ${emp.name} (${emp.email}) and their assignments`,
  });
  res.json({ ok: true, email: emp.email });
});

// List all trainings with completion counts
router.get('/trainings', async (req, res) => {
  const [trainings, assignments] = await Promise.all([
    Training.find({}).populate('createdBy', 'name email role').sort('-scheduledAt').lean(),
    Assignment.find({}).select('training status').lean(),
  ]);

  const counts = new Map();
  for (const a of assignments) {
    const key = String(a.training);
    if (!counts.has(key)) counts.set(key, { completed: 0, pending: 0, missed: 0 });
    counts.get(key)[a.status] += 1;
  }

  res.json(trainings.map(t => ({
    ...t,
    stats: counts.get(String(t._id)) || { completed: 0, pending: 0, missed: 0 },
  })));
});

// Create a training for the monthly window and assign it to all active employees
router.post('/trainings', async (req, res) => {
  try {
    const { title, description, topic, points, passMark, embedUrl, scheduledAt, quiz, thumbnailData, autoThumbnailData, preferAutoThumbnail } = req.body;
    if (!title || !topic || !embedUrl || !scheduledAt) {
      return res.status(400).json({ message: 'Title, topic, video link, and training date are required' });
    }
    const { when, outsideWindow } = parseTrainingDate(scheduledAt);
    const windowEnd = outsideWindow
      ? new Date(when.getFullYear(), when.getMonth() + 1, 0, 23, 59, 59)
      : new Date(when.getFullYear(), when.getMonth(), 15, 23, 59, 59);
    const parsedVideo = parseVideoUrl(embedUrl);
    const customThumb = cleanThumbnail(thumbnailData);
    const autoThumb = cleanThumbnail(autoThumbnailData);
    const resolvedThumbnail = customThumb
      || (preferAutoThumbnail ? (autoThumb || parsedVideo.thumbnailUrl) : (parsedVideo.thumbnailUrl || autoThumb));

    const cleanQuiz = Array.isArray(quiz)
      ? quiz.filter(q => q.question?.trim() && Array.isArray(q.options) && q.options.length >= 2)
      : [];

    const training = await Training.create({
      title: title.trim(),
      description: description?.trim() || '',
      topic: topic.trim(),
      points: Number(points) || 10,
      passMark: Number(passMark) || 70,
      provider: parsedVideo.provider,
      embedUrl: parsedVideo.embedUrl,
      originalUrl: parsedVideo.originalUrl,
      thumbnailUrl: resolvedThumbnail,
      scheduledAt: when,
      windowEnd,
      quiz: cleanQuiz,
      createdBy: req.user.id,
      submittedByRole: 'admin',
    });

    const employees = await User.find({ role: 'employee', active: true }).select('_id');
    if (employees.length > 0) {
      await Assignment.insertMany(employees.map(e => ({ user: e._id, training: training._id, source: 'assigned' })));
    }
    const actor = await User.findById(req.user.id).select('name email role').lean();
    await logAudit({
      req,
      user: actor,
      action: 'TRAINING_CREATED',
      category: 'training',
      targetType: 'Training',
      targetLabel: training.title,
      details: `Published (${parsedVideo.provider}, ${training.topic}) and assigned to ${employees.length} employees`,
    });
    res.status(201).json({
      id: training._id,
      assigned: employees.length,
      provider: parsedVideo.provider,
      windowWarning: outsideWindow ? WINDOW_WARNING : undefined,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/trainings/:id', async (req, res) => {
  try {
    const existing = await Training.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Training not found' });

    const { title, topic, description, points, passMark, embedUrl, scheduledAt, thumbnailData, autoThumbnailData, preferAutoThumbnail } = req.body;
    if (title !== undefined && String(title).trim()) existing.title = String(title).trim();
    if (topic !== undefined && String(topic).trim()) existing.topic = String(topic).trim();
    if (description !== undefined) existing.description = String(description).trim();
    if (points !== undefined) existing.points = Math.max(0, Number(points) || 0);
    if (passMark !== undefined) existing.passMark = Math.min(100, Math.max(1, Number(passMark) || 70));

    if (embedUrl !== undefined && String(embedUrl).trim()) {
      const parsedVideo = parseVideoUrl(embedUrl);
      existing.provider = parsedVideo.provider;
      existing.embedUrl = parsedVideo.embedUrl;
      existing.originalUrl = parsedVideo.originalUrl;
      if (!thumbnailData && !existing.thumbnailUrl?.startsWith('data:')) {
        const autoThumb = cleanThumbnail(autoThumbnailData);
        existing.thumbnailUrl = preferAutoThumbnail
          ? (autoThumb || parsedVideo.thumbnailUrl)
          : (parsedVideo.thumbnailUrl || autoThumb);
      }
    }
    if (thumbnailData) {
      const customThumb = cleanThumbnail(thumbnailData);
      if (customThumb) existing.thumbnailUrl = customThumb;
    } else if (!existing.thumbnailUrl && autoThumbnailData) {
      const autoThumb = cleanThumbnail(autoThumbnailData);
      if (autoThumb) existing.thumbnailUrl = autoThumb;
    }

    let windowWarning;
    if (scheduledAt) {
      const { when, outsideWindow } = parseTrainingDate(scheduledAt);
      existing.scheduledAt = when;
      existing.windowEnd = outsideWindow
        ? new Date(when.getFullYear(), when.getMonth() + 1, 0, 23, 59, 59)
        : new Date(when.getFullYear(), when.getMonth(), 15, 23, 59, 59);
      if (outsideWindow) windowWarning = WINDOW_WARNING;
    }

    await existing.save();
    const actor = await User.findById(req.user.id).select('name email role').lean();
    await logAudit({
      req,
      user: actor,
      action: 'TRAINING_UPDATED',
      category: 'training',
      targetType: 'Training',
      targetLabel: existing.title,
      details: `Updated training "${existing.title}" (${existing.topic}, ${existing.points} pts)`,
    });
    res.json({ ok: true, training: existing, windowWarning });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/trainings/:id', async (req, res) => {
  const t = await Training.findById(req.params.id).select('title topic').lean();
  await Assignment.deleteMany({ training: req.params.id });
  await Training.findByIdAndDelete(req.params.id);
  const actor = await User.findById(req.user.id).select('name email role').lean();
  await logAudit({
    req,
    user: actor,
    action: 'TRAINING_DELETED',
    category: 'training',
    targetType: 'Training',
    targetLabel: t?.title || req.params.id,
    details: `Deleted training${t?.topic ? ` (${t.topic})` : ''} and its assignments`,
  });
  res.json({ ok: true });
});

// Compliance report for one month (YYYY-MM) or all months (?month=all)
router.get('/reports/compliance', async (req, res) => {
  const monthParam = String(req.query.month || 'all').trim();
  const trainingPopulate = {
    path: 'training',
    select: 'title topic scheduledAt windowEnd points provider submittedByRole',
  };

  if (monthParam && monthParam !== 'all') {
    const [year, month] = monthParam.split('-').map(Number);
    if (year && month) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 1);
      trainingPopulate.match = { scheduledAt: { $gte: start, $lt: end } };
    }
  }

  const rows = await Assignment.find({})
    .populate('user', 'name email role department assignedTopic trainingDate')
    .populate(trainingPopulate)
    .lean();

  res.json(
    rows
      .filter(r => r.training && r.user && r.user.role === 'employee')
      .sort((a, b) => new Date(b.training.scheduledAt) - new Date(a.training.scheduledAt))
  );
});

// Admin manually updates Completed / Pending / Missed status
router.patch('/assignments/:id/status', async (req, res) => {
  const { status } = req.body;
  if (!['pending', 'completed', 'missed'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const a = await Assignment.findById(req.params.id).populate('training');
  if (!a) return res.status(404).json({ message: 'Assignment not found' });

  a.status = status;
  if (status === 'completed') {
    a.completedAt = a.completedAt || new Date();
    a.pointsEarned = a.training?.points || 0;
  } else {
    a.completedAt = undefined;
    a.pointsEarned = 0;
  }
  await a.save();
  const actor = await User.findById(req.user.id).select('name email role').lean();
  const emp = await User.findById(a.user).select('name email').lean();
  await logAudit({
    req,
    user: actor,
    action: 'STATUS_UPDATED',
    category: 'compliance',
    targetType: 'Assignment',
    targetLabel: emp?.email || String(a.user),
    details: `Set "${a.training?.title || 'training'}" status to ${status} for ${emp?.name || 'employee'}`,
  });
  res.json({ ok: true, status: a.status, pointsEarned: a.pointsEarned, completedAt: a.completedAt });
});

// Admin triggers an immediate reminder email
router.post('/assignments/:id/remind', async (req, res) => {
  const a = await Assignment.findById(req.params.id).populate('training user');
  if (!a || !a.training || !a.user) {
    return res.status(404).json({ message: 'Assignment not found' });
  }
  try {
    await sendReminderEmail(a);
    const actor = await User.findById(req.user.id).select('name email role').lean();
    await logAudit({
      req,
      user: actor,
      action: 'REMINDER_SENT',
      category: 'compliance',
      targetType: 'Assignment',
      targetLabel: a.user.email,
      details: `Sent reminder for "${a.training.title}"`,
    });
    res.json({ ok: true, sentTo: a.user.email, reminderSentAt: a.reminderSentAt });
  } catch (err) {
    res.status(500).json({ message: `Email failed: ${err.message}` });
  }
});

// Paginated audit logs (compact pages, smooth browsing)
router.get('/audit-logs', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(5, Number(req.query.limit) || 12));
  const category = String(req.query.category || '').trim();
  const q = String(req.query.q || '').trim();

  const filter = {};
  if (category && category !== 'all') filter.category = category;
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { actorName: rx },
      { actorEmail: rx },
      { action: rx },
      { targetLabel: rx },
      { details: rx },
    ];
  }

  const [items, total, grouped] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
    AuditLog.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);

  const counts = { all: 0, auth: 0, employee: 0, training: 0, compliance: 0, meeting: 0, amazon: 0, system: 0 };
  for (const g of grouped) {
    counts[g._id] = g.count;
    counts.all += g.count;
  }

  res.json({
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    counts,
  });
});

// Delete a single audit log entry
router.delete('/audit-logs/:id', async (req, res) => {
  const deleted = await AuditLog.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: 'Audit log not found' });
  res.json({ ok: true });
});

// Clear all audit logs (or only one category if ?category=... is passed)
router.delete('/audit-logs', async (req, res) => {
  const category = String(req.query.category || '').trim();
  const filter = category && category !== 'all' ? { category } : {};
  const result = await AuditLog.deleteMany(filter);
  res.json({ ok: true, deleted: result.deletedCount });
});

export default router;
