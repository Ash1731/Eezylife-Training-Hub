import { Router } from 'express';
import AmazonProduct from '../models/AmazonProduct.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';

const router = Router();
router.use(requireAuth);

const ALLOWED_FULFILLMENT = new Set(['FBA', 'Easy Ship', 'Self Ship']);

function cleanNum(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function cleanImageUrl(raw) {
  const s = String(raw || '').trim();
  return /^https?:\/\//i.test(s) ? s.slice(0, 1000) : '';
}

function cleanStrings(raw, max = 30) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map(s => String(s || '').trim())
    .filter(Boolean)
    .slice(0, max);
}

// List all tracked Amazon.in client ASINs (shared across team)
router.get('/', async (req, res) => {
  const items = await AmazonProduct.find()
    .populate('owner', 'name department designation role')
    .sort({ updatedAt: -1 })
    .lean();
  res.json(items);
});

// Lightweight heartbeat sent by Chrome extension / userscript for signed-in employees
router.post('/ext-ping', async (req, res) => {
  try {
    const version = String(req.body.version || '').trim().slice(0, 24);
    const source = req.body.source === 'userscript' ? 'userscript' : 'extension';
    const rawAsin = String(req.body.lastAsin || '').trim().toUpperCase();
    const lastAsin = /^[A-Z0-9]{10}$/.test(rawAsin) ? rawAsin : '';
    const isAudit = !!req.body.isAudit;

    const $set = {
      'extensionStatus.connected': true,
      'extensionStatus.lastSeenAt': new Date(),
      'extensionStatus.source': source,
    };
    if (version) $set['extensionStatus.version'] = version;
    if (lastAsin) $set['extensionStatus.lastAsin'] = lastAsin;

    const update = { $set };
    if (isAudit) update.$inc = { 'extensionStatus.auditCount': 1 };

    await User.findByIdAndUpdate(req.user.id, update);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not record extension ping' });
  }
});

// Admin-only: see which employees are signed in & actively using the Amazon extension
router.get('/ext-status', async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  const [users, asinCounts] = await Promise.all([
    User.find({})
      .select('name email role department designation active extensionStatus createdAt')
      .sort({ 'extensionStatus.lastSeenAt': -1, name: 1 })
      .lean(),
    AmazonProduct.aggregate([
      { $group: { _id: '$owner', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(asinCounts.map(r => [String(r._id), r.count]));
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const list = users.map(u => {
    const ext = u.extensionStatus || {};
    const lastSeen = ext.lastSeenAt ? new Date(ext.lastSeenAt) : null;
    const activeToday = !!(lastSeen && (now - lastSeen.getTime()) <= dayMs);
    const connected = !!(ext.connected || lastSeen);
    return {
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role || 'employee',
      department: u.department || '',
      designation: u.designation || '',
      active: u.active !== false,
      connected,
      activeToday,
      version: ext.version || '',
      source: ext.source || '',
      lastAsin: ext.lastAsin || '',
      lastSeenAt: lastSeen,
      auditCount: Number(ext.auditCount) || 0,
      savedAsins: countMap.get(String(u._id)) || 0,
    };
  });

  res.json(list);
});

// Add a new Amazon.in client ASIN
router.post('/', async (req, res) => {
  try {
    const brandName = String(req.body.brandName || '').trim();
    const asin = String(req.body.asin || '').trim().toUpperCase();
    const title = String(req.body.title || '').trim();

    if (!brandName) return res.status(400).json({ message: 'Brand name is required' });
    if (!/^[A-Z0-9]{10}$/.test(asin)) {
      return res.status(400).json({ message: 'Valid 10-character Amazon ASIN is required (e.g. B09XYZ1234)' });
    }
    if (!title) return res.status(400).json({ message: 'Product title is required' });

    const doc = await AmazonProduct.create({
      brandName,
      asin,
      title,
      imageUrl: cleanImageUrl(req.body.imageUrl),
      category: String(req.body.category || 'Home & Kitchen').trim(),
      fulfillment: ALLOWED_FULFILLMENT.has(req.body.fulfillment) ? req.body.fulfillment : 'FBA',
      sellingPrice: cleanNum(req.body.sellingPrice, 0),
      cogs: cleanNum(req.body.cogs, 0),
      referralPct: Math.min(100, cleanNum(req.body.referralPct, 12)),
      shippingFee: cleanNum(req.body.shippingFee, 65),
      gstPct: Math.min(100, cleanNum(req.body.gstPct, 18)),
      miscFee: cleanNum(req.body.miscFee, 20),
      bsr: cleanNum(req.body.bsr, 0),
      rating: Math.min(5, cleanNum(req.body.rating, 4.2)),
      reviewCount: cleanNum(req.body.reviewCount, 0),
      imageCount: Math.min(20, cleanNum(req.body.imageCount, 5)),
      hasAPlus: !!req.body.hasAPlus,
      bullets: cleanStrings(req.body.bullets, 5),
      description: String(req.body.description || '').trim(),
      keywords: cleanStrings(req.body.keywords, 50),
      notes: String(req.body.notes || '').trim(),
      owner: req.user.id,
    });

    const populated = await AmazonProduct.findById(doc._id)
      .populate('owner', 'name department designation role')
      .lean();

    const actor = await User.findById(req.user.id).select('name email role').lean();
    await logAudit({
      req,
      user: actor,
      action: 'AMAZON_ASIN_ADDED',
      category: 'amazon',
      targetType: 'AmazonProduct',
      targetLabel: `${brandName} (${asin})`,
      details: `Added Amazon.in ASIN ${asin} for ${brandName}`,
    });

    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not add ASIN' });
  }
});

// Update an ASIN (Owner or Admin)
router.patch('/:id', async (req, res) => {
  try {
    const item = await AmazonProduct.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Product not found' });

    const isOwner = String(item.owner) === String(req.user.id);
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({ message: 'You can only edit ASINs you added (or ask Admin).' });
    }

    if (req.body.brandName !== undefined) {
      const b = String(req.body.brandName || '').trim();
      if (!b) return res.status(400).json({ message: 'Brand name cannot be empty' });
      item.brandName = b;
    }
    if (req.body.asin !== undefined) {
      const a = String(req.body.asin || '').trim().toUpperCase();
      if (!/^[A-Z0-9]{10}$/.test(a)) return res.status(400).json({ message: 'ASIN must be 10 characters' });
      item.asin = a;
    }
    if (req.body.title !== undefined) {
      const t = String(req.body.title || '').trim();
      if (!t) return res.status(400).json({ message: 'Title cannot be empty' });
      item.title = t;
    }
    if (req.body.imageUrl !== undefined) item.imageUrl = cleanImageUrl(req.body.imageUrl);
    if (req.body.category !== undefined) item.category = String(req.body.category || '').trim();
    if (req.body.fulfillment !== undefined && ALLOWED_FULFILLMENT.has(req.body.fulfillment)) {
      item.fulfillment = req.body.fulfillment;
    }
    if (req.body.sellingPrice !== undefined) item.sellingPrice = cleanNum(req.body.sellingPrice, item.sellingPrice);
    if (req.body.cogs !== undefined) item.cogs = cleanNum(req.body.cogs, item.cogs);
    if (req.body.referralPct !== undefined) item.referralPct = Math.min(100, cleanNum(req.body.referralPct, item.referralPct));
    if (req.body.shippingFee !== undefined) item.shippingFee = cleanNum(req.body.shippingFee, item.shippingFee);
    if (req.body.gstPct !== undefined) item.gstPct = Math.min(100, cleanNum(req.body.gstPct, item.gstPct));
    if (req.body.miscFee !== undefined) item.miscFee = cleanNum(req.body.miscFee, item.miscFee);
    if (req.body.bsr !== undefined) item.bsr = cleanNum(req.body.bsr, item.bsr);
    if (req.body.rating !== undefined) item.rating = Math.min(5, cleanNum(req.body.rating, item.rating));
    if (req.body.reviewCount !== undefined) item.reviewCount = cleanNum(req.body.reviewCount, item.reviewCount);
    if (req.body.imageCount !== undefined) item.imageCount = Math.min(20, cleanNum(req.body.imageCount, item.imageCount));
    if (req.body.hasAPlus !== undefined) item.hasAPlus = !!req.body.hasAPlus;
    if (req.body.bullets !== undefined) item.bullets = cleanStrings(req.body.bullets, 5);
    if (req.body.description !== undefined) item.description = String(req.body.description || '').trim();
    if (req.body.keywords !== undefined) item.keywords = cleanStrings(req.body.keywords, 50);
    if (req.body.notes !== undefined) item.notes = String(req.body.notes || '').trim();

    await item.save();

    const populated = await AmazonProduct.findById(item._id)
      .populate('owner', 'name department designation role')
      .lean();

    const actor = await User.findById(req.user.id).select('name email role').lean();
    await logAudit({
      req,
      user: actor,
      action: 'AMAZON_ASIN_UPDATED',
      category: 'amazon',
      targetType: 'AmazonProduct',
      targetLabel: `${item.brandName} (${item.asin})`,
      details: `Updated Amazon.in ASIN ${item.asin}`,
    });

    res.json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not update ASIN' });
  }
});

// Delete an ASIN (Owner or Admin)
router.delete('/:id', async (req, res) => {
  const item = await AmazonProduct.findById(req.params.id);
  if (!item) return res.status(404).json({ message: 'Product not found' });

  const isOwner = String(item.owner) === String(req.user.id);
  if (req.user.role !== 'admin' && !isOwner) {
    return res.status(403).json({ message: 'You can only delete ASINs you added (or ask Admin).' });
  }

  const label = `${item.brandName} (${item.asin})`;
  await item.deleteOne();

  const actor = await User.findById(req.user.id).select('name email role').lean();
  await logAudit({
    req,
    user: actor,
    action: 'AMAZON_ASIN_DELETED',
    category: 'amazon',
    targetType: 'AmazonProduct',
    targetLabel: label,
    details: `Deleted Amazon.in ASIN ${item.asin}`,
  });

  res.json({ ok: true });
});

export default router;
