import { Router } from 'express';
import AccountAudit from '../models/AccountAudit.js';
import Setting from '../models/Setting.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';

const router = Router();
router.use(requireAuth);

const SECTION_COUNT = 16;
const QUICK_SECTION_COUNT = 9;
const SOCIAL_SECTION_COUNT = 9;
const VALID_STATUS = new Set(['Good', 'Needs work', 'Critical']);

const DEFAULT_PORTALS = {
  amazon: true,
  flipkart: false,
  myntra: false,
  meesho: false,
  jiomart: false,
  blinkit: true,
  zepto: false,
  instamart: false,
  bigbasket: false,
  instagram: true,
  facebook: true,
  linkedin: false,
};

const QUICK_PLATFORMS = new Set(['blinkit', 'zepto', 'instamart', 'bigbasket']);
const SOCIAL_PLATFORMS = new Set(['instagram', 'facebook', 'linkedin']);

function sectionCountForPlatform(platform = 'amazon') {
  if (QUICK_PLATFORMS.has(platform)) return QUICK_SECTION_COUNT;
  if (SOCIAL_PLATFORMS.has(platform)) return SOCIAL_SECTION_COUNT;
  return SECTION_COUNT;
}

function computeStats(sections = {}, platform = 'amazon') {
  if (platform === 'blinkit' && sections?._blinkit && typeof sections._blinkit === 'object') {
    const modules = sections._blinkit.modules && typeof sections._blinkit.modules === 'object' ? sections._blinkit.modules : {};
    let filled = 0;
    let screenshotCount = 0;
    for (const mod of Object.values(modules)) {
      if (!mod || typeof mod !== 'object') continue;
      const hasRows = Array.isArray(mod.rows) && mod.rows.some(r =>
        r && typeof r === 'object' && Object.values(r).some(v => v !== undefined && v !== null && String(v).trim() !== '' && (typeof v !== 'object' || Object.keys(v).length > 0))
      );
      if (hasRows || (typeof mod.remarks === 'string' && mod.remarks.trim())) filled += 1;
      if (Array.isArray(mod.shots)) screenshotCount += mod.shots.length;
    }
    return {
      healthScore: filled > 0 ? Math.round((filled / 9) * 100) : null,
      ratedCount: filled,
      totalSections: 9,
      counts: { good: filled, needsWork: 9 - filled, critical: 0 },
      screenshotCount,
    };
  }

  if (SOCIAL_PLATFORMS.has(platform) && sections?._social && typeof sections._social === 'object') {
    const modules = sections._social.modules && typeof sections._social.modules === 'object' ? sections._social.modules : {};
    let filled = 0;
    let screenshotCount = 0;
    for (const mod of Object.values(modules)) {
      if (!mod || typeof mod !== 'object') continue;
      const hasRows = Array.isArray(mod.rows) && mod.rows.some(r =>
        r && typeof r === 'object' && Object.values(r).some(v => v !== undefined && v !== null && String(v).trim() !== '')
      );
      if (hasRows || (typeof mod.remarks === 'string' && mod.remarks.trim())) filled += 1;
      if (Array.isArray(mod.shots)) screenshotCount += mod.shots.length;
    }
    return {
      healthScore: filled > 0 ? Math.round((filled / 9) * 100) : null,
      ratedCount: filled,
      totalSections: 9,
      counts: { good: filled, needsWork: 9 - filled, critical: 0 },
      screenshotCount,
    };
  }

  let good = 0;
  let needsWork = 0;
  let critical = 0;
  let screenshotCount = 0;
  if (sections && typeof sections === 'object') {
    for (const sec of Object.values(sections)) {
      if (!sec || typeof sec !== 'object') continue;
      if (sec.status === 'Good') good += 1;
      else if (sec.status === 'Needs work') needsWork += 1;
      else if (sec.status === 'Critical') critical += 1;
      if (sec.shots && typeof sec.shots === 'object') {
        for (const arr of Object.values(sec.shots)) {
          if (Array.isArray(arr)) screenshotCount += arr.length;
        }
      }
    }
  }
  const ratedCount = good + needsWork + critical;
  const healthScore = ratedCount > 0 ? Math.round((good * 100 + needsWork * 50) / ratedCount) : null;
  const totalSections = sectionCountForPlatform(platform);
  return {
    healthScore,
    ratedCount,
    totalSections,
    counts: { good, needsWork, critical },
    screenshotCount,
  };
}

function sanitizeBlinkitModuleRow(row = {}) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return {};
  const out = {};
  for (const [k, v] of Object.entries(row).slice(0, 20)) {
    const key = String(k).slice(0, 80);
    if (key === 'stores' && v && typeof v === 'object' && !Array.isArray(v)) {
      const cleanStores = {};
      for (const [storeName, metrics] of Object.entries(v).slice(0, 40)) {
        if (!metrics || typeof metrics !== 'object') continue;
        const cleanMetrics = {};
        for (const [mk, mv] of Object.entries(metrics).slice(0, 10)) {
          cleanMetrics[String(mk).slice(0, 60)] = String(mv ?? '').slice(0, 80);
        }
        cleanStores[String(storeName).slice(0, 120)] = cleanMetrics;
      }
      out.stores = cleanStores;
    } else {
      out[key] = String(v ?? '').slice(0, 400);
    }
  }
  return out;
}

function sanitizeSections(raw = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const clean = {};
  if (raw._blinkit && typeof raw._blinkit === 'object') {
    const rawMods = raw._blinkit.modules && typeof raw._blinkit.modules === 'object' ? raw._blinkit.modules : {};
    const cleanMods = {};
    for (const [mKey, mod] of Object.entries(rawMods).slice(0, 15)) {
      if (!mod || typeof mod !== 'object') continue;
      cleanMods[String(mKey).slice(0, 40)] = {
        rows: Array.isArray(mod.rows) ? mod.rows.slice(0, 80).map(sanitizeBlinkitModuleRow) : [{}],
        remarks: String(mod.remarks ?? '').slice(0, 2000),
        shots: Array.isArray(mod.shots)
          ? mod.shots.filter(item => typeof item === 'string' && item.startsWith('data:image/')).slice(0, 12)
          : [],
      };
    }
    clean._blinkit = {
      seller: String(raw._blinkit.seller ?? '').slice(0, 140),
      modules: cleanMods,
    };
  }
  if (raw._social && typeof raw._social === 'object') {
    const rawMods = raw._social.modules && typeof raw._social.modules === 'object' ? raw._social.modules : {};
    const cleanMods = {};
    for (const [mKey, mod] of Object.entries(rawMods).slice(0, 15)) {
      if (!mod || typeof mod !== 'object') continue;
      cleanMods[String(mKey).slice(0, 40)] = {
        rows: Array.isArray(mod.rows) ? mod.rows.slice(0, 80).map(sanitizeBlinkitModuleRow) : [{}],
        remarks: String(mod.remarks ?? '').slice(0, 2000),
        shots: Array.isArray(mod.shots)
          ? mod.shots.filter(item => typeof item === 'string' && item.startsWith('data:image/')).slice(0, 12)
          : [],
      };
    }
    clean._social = {
      portal: String(raw._social.portal ?? '').slice(0, 60),
      modules: cleanMods,
    };
  }
  for (const [title, sec] of Object.entries(raw).slice(0, 30)) {
    if (title === '_blinkit' || title === '_social' || !sec || typeof sec !== 'object') continue;
    const status = VALID_STATUS.has(sec.status) ? sec.status : '';
    const values = {};
    if (sec.values && typeof sec.values === 'object') {
      for (const [k, v] of Object.entries(sec.values).slice(0, 20)) {
        values[String(k).slice(0, 120)] = String(v ?? '').slice(0, 500);
      }
    }
    const shots = {};
    if (sec.shots && typeof sec.shots === 'object') {
      for (const [group, list] of Object.entries(sec.shots).slice(0, 10)) {
        if (!Array.isArray(list)) continue;
        shots[String(group).slice(0, 80)] = list
          .filter(item => typeof item === 'string' && item.startsWith('data:image/'))
          .slice(0, 8);
      }
    }
    clean[String(title).slice(0, 120)] = {
      status,
      values,
      remarks: String(sec.remarks ?? '').slice(0, 2000),
      owner: String(sec.owner ?? '').slice(0, 120),
      priority: ['High', 'Medium', 'Low'].includes(sec.priority) ? sec.priority : '',
      dueDate: String(sec.dueDate ?? '').slice(0, 40),
      shots,
    };
  }
  return clean;
}

// Strip heavy base64 screenshots in list view for instant loading
function stripShots(sections = {}) {
  const out = {};
  if (!sections || typeof sections !== 'object') return out;
  for (const [title, sec] of Object.entries(sections)) {
    if (!sec || typeof sec !== 'object') continue;
    if (title === '_blinkit' || title === '_social') {
      const mods = {};
      for (const [mKey, mod] of Object.entries(sec.modules || {})) {
        if (!mod || typeof mod !== 'object') continue;
        mods[mKey] = {
          ...mod,
          shots: undefined,
          shotCount: Array.isArray(mod.shots) ? mod.shots.length : 0,
        };
      }
      out[title] = { ...sec, modules: mods };
      continue;
    }
    const shotCounts = {};
    if (sec.shots && typeof sec.shots === 'object') {
      for (const [k, arr] of Object.entries(sec.shots)) {
        shotCounts[k] = Array.isArray(arr) ? arr.length : 0;
      }
    }
    out[title] = { ...sec, shots: undefined, shotCounts };
  }
  return out;
}

router.get('/portals', async (req, res) => {
  try {
    const doc = await Setting.findOne({ key: 'account_audit_portals' }).lean();
    const portals = { ...DEFAULT_PORTALS, ...(doc?.value && typeof doc.value === 'object' ? doc.value : {}) };
    res.json({ portals });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Could not load audit portals' });
  }
});

async function handleUpdatePortal(req, res) {
  try {
    const userId = req.user?.id || req.user?._id;
    const actor = userId ? await User.findById(userId).select('name email role').lean() : null;
    const effectiveRole = actor?.role || req.user?.role;
    if (effectiveRole !== 'admin') {
      return res.status(403).json({ message: 'Only admins can enable or disable audit portals' });
    }
    const doc = await Setting.findOne({ key: 'account_audit_portals' }).lean();
    const current = { ...DEFAULT_PORTALS, ...(doc?.value && typeof doc.value === 'object' ? doc.value : {}) };
    const portalId = String(req.body?.portalId || '').trim().toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(DEFAULT_PORTALS, portalId)) {
      return res.status(400).json({ message: 'Unknown audit portal' });
    }
    const nextVal = Boolean(req.body?.enabled);
    current[portalId] = nextVal;
    await Setting.findOneAndUpdate(
      { key: 'account_audit_portals' },
      { value: current },
      { upsert: true, new: true },
    );
    logAudit({
      req,
      user: actor || req.user,
      action: nextVal ? 'AUDIT_PORTAL_ENABLED' : 'AUDIT_PORTAL_DISABLED',
      category: 'system',
      targetType: 'Setting',
      targetLabel: portalId,
      details: `${nextVal ? 'Enabled' : 'Disabled'} Account Audit portal: ${portalId}`,
    });
    res.json({ ok: true, portals: current });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Could not update portal permission' });
  }
}

router.patch('/portals', handleUpdatePortal);
router.post('/portals', handleUpdatePortal);

router.get('/', async (req, res) => {
  const list = await AccountAudit.find()
    .populate('auditor', 'name email role')
    .sort({ updatedAt: -1 })
    .limit(60)
    .lean();
  res.json(list.map(doc => ({ ...doc, sections: stripShots(doc.sections) })));
});

router.get('/:id', async (req, res) => {
  const doc = await AccountAudit.findById(req.params.id)
    .populate('auditor', 'name email role')
    .lean();
  if (!doc) return res.status(404).json({ message: 'Audit not found' });
  res.json(doc);
});

router.post('/', async (req, res) => {
  try {
    const accountName = String(req.body.accountName || '').trim().slice(0, 140);
    if (!accountName) return res.status(400).json({ message: 'Account / brand name is required' });
    const rawPlatform = String(req.body.platform || 'amazon').trim().toLowerCase();
    const platform = Object.prototype.hasOwnProperty.call(DEFAULT_PORTALS, rawPlatform) ? rawPlatform : 'amazon';
    const channels = {
      ecom: req.body.channels?.ecom !== undefined ? Boolean(req.body.channels.ecom) : (!QUICK_PLATFORMS.has(platform) && !SOCIAL_PLATFORMS.has(platform)),
      quick: req.body.channels?.quick !== undefined ? Boolean(req.body.channels.quick) : QUICK_PLATFORMS.has(platform),
      social: req.body.channels?.social !== undefined ? Boolean(req.body.channels.social) : SOCIAL_PLATFORMS.has(platform),
    };
    const sections = sanitizeSections(req.body.sections);
    const stats = computeStats(sections, platform);
    const userId = req.user?.id || req.user?._id;
    const actor = userId ? await User.findById(userId).select('name email role').lean() : null;
    const doc = await AccountAudit.create({
      accountName,
      platform,
      auditor: userId,
      auditorName: String(req.body.auditorName || actor?.name || '').trim().slice(0, 120),
      channels,
      sections,
      ...stats,
    });
    logAudit({
      req,
      user: actor || req.user,
      action: 'ACCOUNT_AUDIT_CREATED',
      category: 'system',
      targetType: 'AccountAudit',
      targetLabel: accountName,
      details: `Created ${platform} audit for ${accountName}`,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to save account audit' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const existing = await AccountAudit.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Audit not found' });
    const accountName = String(req.body.accountName || existing.accountName).trim().slice(0, 140);
    if (!accountName) return res.status(400).json({ message: 'Account / brand name is required' });
    const rawPlat = String(req.body.platform || '').trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(DEFAULT_PORTALS, rawPlat)) {
      existing.platform = rawPlat;
    }
    if (req.body.channels && typeof req.body.channels === 'object') {
      existing.channels = {
        ecom: Boolean(req.body.channels.ecom),
        quick: Boolean(req.body.channels.quick),
        social: Boolean(req.body.channels.social),
      };
    }
    if (req.body.sections && typeof req.body.sections === 'object') {
      existing.sections = sanitizeSections(req.body.sections);
    }
    existing.accountName = accountName;
    if (req.body.auditorName) {
      existing.auditorName = String(req.body.auditorName).trim().slice(0, 120);
    }
    Object.assign(existing, computeStats(existing.sections, existing.platform || 'amazon'));
    await existing.save();
    const userId = req.user?.id || req.user?._id;
    const actor = userId ? await User.findById(userId).select('name email role').lean() : null;
    logAudit({
      req,
      user: actor || req.user,
      action: 'ACCOUNT_AUDIT_UPDATED',
      category: 'system',
      targetType: 'AccountAudit',
      targetLabel: accountName,
      details: `Updated ${existing.platform || 'amazon'} audit for ${accountName}`,
    });
    res.json(existing);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to update account audit' });
  }
});

router.delete('/:id', async (req, res) => {
  const existing = await AccountAudit.findById(req.params.id);
  if (!existing) return res.status(404).json({ message: 'Audit not found' });
  const userId = req.user?.id || req.user?._id;
  const actor = userId ? await User.findById(userId).select('name email role').lean() : null;
  const effectiveRole = actor?.role || req.user?.role;
  const isOwner = String(existing.auditor) === String(userId);
  if (effectiveRole !== 'admin' && !isOwner) {
    return res.status(403).json({ message: 'Only the creator or admin can delete this audit' });
  }
  await existing.deleteOne();
  logAudit({
    req,
    user: actor || req.user,
    action: 'ACCOUNT_AUDIT_DELETED',
    category: 'system',
    targetType: 'AccountAudit',
    targetLabel: existing.accountName,
    details: `Deleted audit for ${existing.accountName}`,
  });
  res.json({ ok: true });
});

export default router;
