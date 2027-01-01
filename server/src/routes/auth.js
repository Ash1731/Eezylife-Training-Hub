import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';

const router = Router();

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || '').trim().toLowerCase() })
    .select('name email role passwordHash active mustChangePassword')
    .lean();
  if (!user || !(await bcrypt.compare(String(password), user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  if (!user.active) {
    res.status(403).json({
      message: 'Your account has been deactivated. Please contact your administrator.',
    });
    logAudit({
      req,
      user,
      action: 'LOGIN_BLOCKED_INACTIVE',
      category: 'auth',
      targetType: 'User',
      targetLabel: user.email,
      details: `Blocked login attempt for deactivated account (${user.name})`,
    });
    return;
  }
  const ttl = req.body?.client === 'extension' ? '30d' : '12h';
  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: ttl });
  res.json({ token, user: { id: user._id, name: user.name, role: user.role, mustChangePassword: user.mustChangePassword } });

  logAudit({
    req,
    user,
    action: 'LOGIN',
    category: 'auth',
    targetType: 'User',
    targetLabel: user.email,
    details: `${user.name} signed in`,
  });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id).select('-passwordHash -tempPassword').lean();
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(user);
});

router.patch('/me', requireAuth, async (req, res) => {
  const update = {};
  if (req.body.name !== undefined && String(req.body.name).trim()) {
    update.name = String(req.body.name).trim();
  }
  if (req.body.department !== undefined) {
    update.department = String(req.body.department).trim();
  }
  const updated = await User.findByIdAndUpdate(req.user.id, update, { new: true })
    .select('-passwordHash -tempPassword')
    .lean();
  if (!updated) return res.status(404).json({ message: 'User not found' });
  res.json(updated);
  logAudit({
    req,
    user: updated,
    action: 'PROFILE_UPDATED',
    category: 'auth',
    targetType: 'User',
    targetLabel: updated.email,
    details: `Updated profile (${updated.name}${updated.department ? `, ${updated.department}` : ''})`,
  });
});

router.post('/change-password', requireAuth, async (req, res) => {
  const existing = await User.findById(req.user.id).select('role mustChangePassword').lean();
  if (!existing) return res.status(404).json({ message: 'User not found' });
  if (existing.role === 'employee' && !existing.mustChangePassword) {
    return res.status(403).json({ message: 'Please contact your administrator to reset your password.' });
  }
  const { newPassword } = req.body;
  if (!newPassword || newPassword.length < 8) return res.status(400).json({ message: 'Minimum 8 characters' });
  const updated = await User.findByIdAndUpdate(
    req.user.id,
    {
      passwordHash: await bcrypt.hash(newPassword, 10),
      mustChangePassword: false,
      tempPassword: '',
    },
    { new: true }
  ).select('email name role').lean();
  res.json({ ok: true });
  logAudit({
    req,
    user: updated,
    action: 'PASSWORD_CHANGED',
    category: 'auth',
    targetType: 'User',
    targetLabel: updated?.email || req.user.id,
    details: 'Password updated',
  });
});

export default router;
