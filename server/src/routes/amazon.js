import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import AmazonProduct from '../models/AmazonProduct.js';
import AmazonBrand from '../models/AmazonBrand.js';
import Setting from '../models/Setting.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const META_PATH = path.resolve(__dirname, '../extension-meta.json');

const FALLBACK_EXT_META = {
  version: '2.0.39',
  userscriptUrl: 'https://eezylife-training-hub.vercel.app/eezylife-amazon.user.js',
  zipUrl: 'https://eezylife-training-hub.vercel.app/eezylife-amazon-extension.zip',
  guideUrl: 'https://eezylife-training-hub.vercel.app/amazon-hub',
  changelog: 'Cross-laptop live auto-update notifications and remote selector/CSS sync.',
  remoteCss: '',
  selectors: {},
};

export function readExtensionMeta() {
  try {
    const raw = fs.readFileSync(META_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return { ...FALLBACK_EXT_META, ...(parsed && typeof parsed === 'object' ? parsed : {}) };
  } catch {
    return { ...FALLBACK_EXT_META };
  }
}

function compareVersions(a = '0.0.0', b = '0.0.0') {
  const pa = String(a).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length, 3); i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va < vb) return -1;
    if (va > vb) return 1;
  }
  return 0;
}

const router = Router();

// Public live extension metadata + remote CSS/selector overrides (checked by all employee laptops)
router.get('/extension-meta', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  const fileMeta = readExtensionMeta();
  try {
    const doc = await Setting.findOne({ key: 'amazon_extension_overrides' }).lean();
    const overrides = doc?.value && typeof doc.value === 'object' ? doc.value : {};
    res.json({
      ...fileMeta,
      remoteCss: typeof overrides.remoteCss === 'string' ? overrides.remoteCss : fileMeta.remoteCss,
      selectors: overrides.selectors && typeof overrides.selectors === 'object' ? overrides.selectors : fileMeta.selectors,
      changelog: typeof overrides.changelog === 'string' && overrides.changelog ? overrides.changelog : fileMeta.changelog,
      ts: Date.now(),
    });
  } catch {
    res.json({ ...fileMeta, ts: Date.now() });
  }
});

router.use(requireAuth);

const ALLOWED_FULFILLMENT = new Set(['FBA', 'Easy Ship', 'Self Ship']);
const ALLOWED_STOCK_STATUS = new Set(['in_stock', 'out_of_stock', 'no_buybox']);

function cleanDeliveryTimelines(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 40).map(item => ({
    stateCode: String(item?.stateCode || '').trim().toUpperCase().slice(0, 6),
    stateName: String(item?.stateName || '').trim().slice(0, 60),
    capital: String(item?.capital || '').trim().slice(0, 60),
    pin: String(item?.pin || '').trim().slice(0, 10),
    etaLabel: String(item?.etaLabel || '').trim().slice(0, 80),
    days: item?.days === null || item?.days === undefined || item?.days === '' ? null : Number(item.days),
    stockText: String(item?.stockText || '').trim().slice(0, 80),
    soldBy: String(item?.soldBy || '').trim().slice(0, 100),
    price: cleanNum(item?.price, 0),
    checkedAt: String(item?.checkedAt || '').trim().slice(0, 40),
  })).filter(item => item.stateCode || item.pin || item.etaLabel);
}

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

function cleanAdsAnalysis(raw) {
  if (!raw || typeof raw !== 'object') return undefined;
  return {
    detectedAdTypes: cleanStrings(raw.detectedAdTypes, 6).map(s => s.slice(0, 12)),
    placement: String(raw.placement || '').trim().slice(0, 80),
    competitionLevel: String(raw.competitionLevel || '').trim().slice(0, 24),
    searchQuery: String(raw.searchQuery || '').trim().slice(0, 120),
    targetAcos: cleanNum(raw.targetAcos, 18),
    cvrPct: cleanNum(raw.cvrPct, 10),
    breakEvenAcos: cleanNum(raw.breakEvenAcos, 22),
    maxBreakEvenCpc: cleanNum(raw.maxBreakEvenCpc, 0),
    suggestedBid: cleanNum(raw.suggestedBid, 0),
    estDailyBudget: cleanNum(raw.estDailyBudget, 0),
    adFormats: Array.isArray(raw.adFormats)
      ? raw.adFormats.slice(0, 6).map(f => ({
          code: String(f?.code || '').trim().slice(0, 8),
          name: String(f?.name || '').trim().slice(0, 60),
          status: String(f?.status || '').trim().slice(0, 40),
          detected: !!f?.detected,
          sharePct: cleanNum(f?.sharePct, 0),
          budget: cleanNum(f?.budget, 0),
          bidRange: String(f?.bidRange || '').trim().slice(0, 40),
          suggestedBid: cleanNum(f?.suggestedBid, 0),
          placement: String(f?.placement || '').trim().slice(0, 80),
          note: String(f?.note || '').trim().slice(0, 180),
        }))
      : [],
    topKeywords: Array.isArray(raw.topKeywords)
      ? raw.topKeywords.slice(0, 30).map(k => ({
          term: String(k?.term || '').trim().slice(0, 80),
          matchType: String(k?.matchType || 'Exact').trim().slice(0, 16),
          minBid: cleanNum(k?.minBid, 0),
          maxBid: cleanNum(k?.maxBid, 0),
          suggestedBid: cleanNum(k?.suggestedBid, 0),
          kwDailyBudget: cleanNum(k?.kwDailyBudget, 0),
          estClicks: cleanNum(k?.estClicks, 0),
          priority: String(k?.priority || 'Scale').trim().slice(0, 24),
        })).filter(k => k.term)
      : [],
    reverseChecks: Array.isArray(raw.reverseChecks)
      ? raw.reverseChecks.slice(0, 15).map(r => ({
          keyword: String(r?.keyword || '').trim().slice(0, 80),
          isSponsored: !!r?.isSponsored,
          sponsoredPos: cleanNum(r?.sponsoredPos, 0),
          organicPos: cleanNum(r?.organicPos, 0),
          totalSpAds: cleanNum(r?.totalSpAds, 0),
          adFormats: cleanStrings(r?.adFormats, 6).map(s => s.slice(0, 8)),
          estBid: cleanNum(r?.estBid, 0),
          counterAction: String(r?.counterAction || '').trim().slice(0, 140),
          checkedAt: String(r?.checkedAt || '').trim().slice(0, 24),
        })).filter(r => r.keyword)
      : [],
  };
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
    const meta = readExtensionMeta();
    const version = String(req.body.version || '').trim().slice(0, 24);
    const source = req.body.source === 'userscript' ? 'userscript' : 'extension';
    const rawAsin = String(req.body.lastAsin || '').trim().toUpperCase();
    const lastAsin = /^[A-Z0-9]{10}$/.test(rawAsin) ? rawAsin : '';
    const isAudit = !!req.body.isAudit;
    const now = new Date();

    const $set = {
      'extensionStatus.connected': true,
      'extensionStatus.lastSeenAt': now,
      'extensionStatus.source': source,
    };
    if (version) $set['extensionStatus.version'] = version;
    if (lastAsin) $set['extensionStatus.lastAsin'] = lastAsin;

    const update = { $set };
    if (isAudit) update.$inc = { 'extensionStatus.auditCount': 1 };

    await User.findByIdAndUpdate(req.user.id, update);
    res.json({ ok: true, lastSeenAt: now, version, source, latestVersion: meta.version });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not record extension ping' });
  }
});

// Current logged-in user's extension/userscript status & version
router.get('/my-ext', async (req, res) => {
  try {
    const u = await User.findById(req.user.id).select('extensionStatus').lean();
    const ext = u?.extensionStatus || {};
    const meta = readExtensionMeta();
    const version = ext.version || '';
    res.json({
      connected: !!(ext.connected || ext.lastSeenAt),
      version,
      latestVersion: meta.version,
      outdated: Boolean(version && compareVersions(version, meta.version) < 0),
      source: ext.source || '',
      lastSeenAt: ext.lastSeenAt || null,
    });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not load extension status' });
  }
});

// Admin-only: update remote CSS/selector overrides pushed live to all employee laptops
router.put('/extension-meta', async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  try {
    const payload = {
      remoteCss: String(req.body?.remoteCss || '').slice(0, 12000),
      changelog: String(req.body?.changelog || '').slice(0, 500),
      selectors: req.body?.selectors && typeof req.body.selectors === 'object' ? req.body.selectors : {},
    };
    await Setting.findOneAndUpdate(
      { key: 'amazon_extension_overrides' },
      { value: payload },
      { upsert: true, new: true },
    );
    res.json({ ok: true, ...readExtensionMeta(), ...payload });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not save extension config' });
  }
});

// Admin-only: see which employees are signed in & actively using the Amazon extension
router.get('/ext-status', async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  const meta = readExtensionMeta();
  const [users, asinCounts] = await Promise.all([
    User.find({ email: { $nin: ['your.name@yourcompany.com', 'admin@example.com'] } })
      .select('name email role department designation active extensionStatus createdAt')
      .sort({ 'extensionStatus.lastSeenAt': -1, name: 1 })
      .lean(),
    AmazonProduct.aggregate([
      { $group: { _id: '$owner', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(asinCounts.map(r => [String(r._id), r.count]));
  const now = Date.now();
  const onlineMs = 5 * 60 * 1000;
  const dayMs = 24 * 60 * 60 * 1000;

  const list = users.map(u => {
    const ext = u.extensionStatus || {};
    const lastSeen = ext.lastSeenAt ? new Date(ext.lastSeenAt) : null;
    const onlineNow = !!(lastSeen && (now - lastSeen.getTime()) <= onlineMs);
    const activeToday = !!(lastSeen && (now - lastSeen.getTime()) <= dayMs);
    const connected = !!(ext.connected || lastSeen);
    const version = ext.version || '';
    return {
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role || 'employee',
      department: u.department || '',
      designation: u.designation || '',
      active: u.active !== false,
      connected,
      onlineNow,
      activeToday,
      version,
      latestVersion: meta.version,
      outdated: Boolean(version && compareVersions(version, meta.version) < 0),
      source: ext.source || '',
      lastAsin: ext.lastAsin || '',
      lastSeenAt: lastSeen,
      auditCount: Number(ext.auditCount) || 0,
      savedAsins: countMap.get(String(u._id)) || 0,
    };
  });

  res.json(list);
});

// Bulk delete selected Amazon.in ASINs (Owner or Admin)
router.post('/bulk-delete', async (req, res) => {
  try {
    const rawIds = Array.isArray(req.body.ids) ? req.body.ids : [];
    const ids = Array.from(new Set(rawIds.map(id => String(id || '').trim()).filter(Boolean)));
    if (ids.length === 0) {
      return res.status(400).json({ message: 'Select at least one ASIN to delete.' });
    }

    const docs = await AmazonProduct.find({ _id: { $in: ids } }).select('_id asin brandName owner').lean();
    if (docs.length === 0) {
      return res.status(404).json({ message: 'No matching ASINs found.' });
    }

    const allowed = req.user.role === 'admin'
      ? docs
      : docs.filter(d => String(d.owner) === String(req.user.id));

    if (allowed.length === 0) {
      return res.status(403).json({ message: 'You can only delete ASINs you added (or ask Admin).' });
    }

    const allowedIds = allowed.map(d => d._id);
    const result = await AmazonProduct.deleteMany({ _id: { $in: allowedIds } });
    const skippedCount = docs.length - allowed.length;

    res.json({ ok: true, deletedCount: result.deletedCount || allowed.length, skippedCount });

    User.findById(req.user.id).select('name email role').lean().then(actor =>
      logAudit({
        req,
        user: actor,
        action: 'AMAZON_ASIN_BULK_DELETED',
        category: 'amazon',
        targetType: 'AmazonProduct',
        targetLabel: `${allowed.length} ASINs`,
        details: `Bulk deleted ${allowed.length} ASINs: ${allowed.slice(0, 10).map(d => d.asin).join(', ')}${allowed.length > 10 ? '…' : ''}`,
      })
    ).catch(() => {});
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not delete selected ASINs' });
  }
});

// Auto-sync a single live ETA check from the extension (keeps up to 5 checks; 6th auto-resets)
router.post('/eta-sync', async (req, res) => {
  try {
    const asin = String(req.body.asin || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{10}$/.test(asin)) {
      return res.status(400).json({ message: 'Valid 10-character ASIN required' });
    }
    const raw = req.body.entry || {};
    const cleanEntry = {
      stateCode: String(raw.stateCode || '').trim().toUpperCase().slice(0, 6),
      stateName: String(raw.stateName || '').trim().slice(0, 60),
      capital: String(raw.capital || '').trim().slice(0, 60),
      pin: String(raw.pin || '').trim().slice(0, 10),
      etaLabel: String(raw.etaLabel || '').trim().slice(0, 80),
      days: raw.days === null || raw.days === undefined || raw.days === '' ? null : Number(raw.days),
      stockText: String(raw.stockText || '').trim().slice(0, 80),
      soldBy: String(raw.soldBy || '').trim().slice(0, 100),
      price: cleanNum(raw.price, 0),
      checkedAt: String(raw.checkedAt || new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })).trim().slice(0, 40),
    };

    const item = await AmazonProduct.findOne({ asin });
    if (!item) {
      return res.json({ ok: false, notTracked: true, message: 'Save this ASIN to Seller Hub first to sync ETA.' });
    }

    const list = Array.isArray(item.deliveryTimelines) ? [...item.deliveryTimelines] : [];
    const existingIdx = list.findIndex(
      t => t.stateCode === cleanEntry.stateCode && t.pin === cleanEntry.pin
    );

    let reset = false;
    if (existingIdx >= 0) {
      list[existingIdx] = cleanEntry;
    } else if (list.length >= 5) {
      // Auto-reset back when the 6th ETA check arrives
      list.length = 0;
      list.push(cleanEntry);
      reset = true;
    } else {
      list.push(cleanEntry);
    }

    item.deliveryTimelines = list;
    item.etaLabel = cleanEntry.etaLabel || item.etaLabel;
    item.locationLabel = cleanEntry.pin
      ? `${cleanEntry.stateName || cleanEntry.stateCode} ${cleanEntry.pin}`.trim()
      : item.locationLabel;

    await item.save();
    const extVer = String(req.headers['x-eezy-ext-version'] || '').trim().slice(0, 24);
    const extSrc = req.headers['x-eezy-ext-source'] === 'userscript' ? 'userscript' : '';
    const extSet = {
      'extensionStatus.connected': true,
      'extensionStatus.lastSeenAt': new Date(),
      'extensionStatus.lastAsin': asin,
    };
    if (extVer) extSet['extensionStatus.version'] = extVer;
    if (extSrc) extSet['extensionStatus.source'] = extSrc;
    User.findByIdAndUpdate(req.user.id, { $set: extSet }).catch(() => {});

    res.json({
      ok: true,
      reset,
      count: item.deliveryTimelines.length,
      deliveryTimelines: item.deliveryTimelines,
    });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not sync ETA' });
  }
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

    const stockStatus = ALLOWED_STOCK_STATUS.has(req.body.stockStatus)
      ? req.body.stockStatus
      : (/unavailable|out of stock/i.test(String(req.body.stockText || '')) ? 'out_of_stock' : 'in_stock');
    const hasBuyBox = req.body.hasBuyBox !== undefined ? !!req.body.hasBuyBox : stockStatus === 'in_stock';
    const isOutOfStock = stockStatus === 'out_of_stock' || !hasBuyBox;

    const fields = {
      brandName,
      asin,
      title,
      imageUrl: cleanImageUrl(req.body.imageUrl),
      category: String(req.body.category || 'Home & Kitchen').trim(),
      fulfillment: ALLOWED_FULFILLMENT.has(req.body.fulfillment) ? req.body.fulfillment : 'FBA',
      sellingPrice: isOutOfStock && stockStatus === 'out_of_stock' ? 0 : cleanNum(req.body.sellingPrice, 0),
      mrp: cleanNum(req.body.mrp, 0),
      discountPct: Math.min(100, cleanNum(req.body.discountPct, 0)),
      stockStatus,
      hasBuyBox,
      stockText: String(req.body.stockText || (stockStatus === 'out_of_stock' ? 'Currently unavailable' : 'In stock')).trim().slice(0, 120),
      soldBy: String(req.body.soldBy || '').trim().slice(0, 120),
      sellerCount: cleanNum(req.body.sellerCount, hasBuyBox ? 1 : 0),
      cogs: cleanNum(req.body.cogs, 0),
      referralPct: Math.min(100, cleanNum(req.body.referralPct, 12)),
      shippingFee: cleanNum(req.body.shippingFee, 65),
      gstPct: Math.min(100, cleanNum(req.body.gstPct, 18)),
      miscFee: cleanNum(req.body.miscFee, 20),
      bsr: cleanNum(req.body.bsr, 0),
      bsrCategory: String(req.body.bsrCategory || '').trim().slice(0, 120),
      bsrSubRank: cleanNum(req.body.bsrSubRank, 0),
      bsrSubCategory: String(req.body.bsrSubCategory || '').trim().slice(0, 120),
      isBestSeller: !!req.body.isBestSeller || cleanNum(req.body.bsr, 0) === 1 || cleanNum(req.body.bsrSubRank, 0) === 1,
      bestSellerBadge: String(req.body.bestSellerBadge || '').trim().slice(0, 80),
      boughtText: String(req.body.boughtText || '').trim().slice(0, 80),
      rating: Math.min(5, cleanNum(req.body.rating, 4.2)),
      reviewCount: cleanNum(req.body.reviewCount, 0),
      imageCount: Math.min(20, cleanNum(req.body.imageCount, 5)),
      hasVideo: !!req.body.hasVideo,
      hasAPlus: !!req.body.hasAPlus,
      aPlusImageCount: cleanNum(req.body.aPlusImageCount, 0),
      hasBrandStore: !!req.body.hasBrandStore,
      brandStoreUrl: cleanImageUrl(req.body.brandStoreUrl),
      hasBrandStory: !!req.body.hasBrandStory,
      variations: Math.max(1, cleanNum(req.body.variations, 1)),
      etaLabel: String(req.body.etaLabel || '').trim().slice(0, 100),
      locationLabel: String(req.body.locationLabel || '').trim().slice(0, 100),
      deliveryTimelines: cleanDeliveryTimelines(req.body.deliveryTimelines),
      bullets: cleanStrings(req.body.bullets, 5),
      description: String(req.body.description || '').trim(),
      keywords: cleanStrings(req.body.keywords, 50),
      adsAnalysis: cleanAdsAnalysis(req.body.adsAnalysis),
      notes: String(req.body.notes || '').trim(),
    };

    const existing = await AmazonProduct.findOne({ asin });
    let doc;
    let isUpdate = false;
    if (existing) {
      if (fields.deliveryTimelines.length === 0 && Array.isArray(existing.deliveryTimelines) && existing.deliveryTimelines.length > 0) {
        fields.deliveryTimelines = existing.deliveryTimelines;
      }
      if (req.body.isBestSeller === undefined && existing.isBestSeller) {
        fields.isBestSeller = existing.isBestSeller;
        fields.bestSellerBadge = existing.bestSellerBadge || fields.bestSellerBadge;
      }
      if (!fields.adsAnalysis && existing.adsAnalysis) {
        fields.adsAnalysis = existing.adsAnalysis;
      }
      if (fields.mrp === 0 && Number(existing.mrp) > 0) {
        fields.mrp = existing.mrp;
      }
      if (fields.bsrSubRank === 0 && Number(existing.bsrSubRank) > 0) {
        fields.bsrSubRank = existing.bsrSubRank;
        fields.bsrSubCategory = existing.bsrSubCategory || fields.bsrSubCategory;
      }
      if (!fields.bsrCategory && existing.bsrCategory) {
        fields.bsrCategory = existing.bsrCategory;
      }
      Object.assign(existing, fields);
      doc = await existing.save();
      isUpdate = true;
    } else {
      doc = await AmazonProduct.create({ ...fields, owner: req.user.id });
    }

    const populated = await AmazonProduct.findById(doc._id)
      .populate('owner', 'name department designation role')
      .lean();

    const extVer = String(req.headers['x-eezy-ext-version'] || '').trim().slice(0, 24);
    if (extVer) {
      const extSrc = req.headers['x-eezy-ext-source'] === 'userscript' ? 'userscript' : 'extension';
      User.findByIdAndUpdate(req.user.id, {
        $set: {
          'extensionStatus.connected': true,
          'extensionStatus.lastSeenAt': new Date(),
          'extensionStatus.lastAsin': asin,
          'extensionStatus.version': extVer,
          'extensionStatus.source': extSrc,
        },
      }).catch(() => {});
    }

    res.status(isUpdate ? 200 : 201).json(populated);

    User.findById(req.user.id).select('name email role').lean().then(actor =>
      logAudit({
        req,
        user: actor,
        action: isUpdate ? 'AMAZON_ASIN_UPDATED' : 'AMAZON_ASIN_ADDED',
        category: 'amazon',
        targetType: 'AmazonProduct',
        targetLabel: `${brandName} (${asin})`,
        details: isUpdate ? `Re-synced Amazon.in ASIN ${asin} for ${brandName}` : `Added Amazon.in ASIN ${asin} for ${brandName}`,
      })
    ).catch(() => {});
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
    if (req.body.mrp !== undefined) item.mrp = cleanNum(req.body.mrp, item.mrp);
    if (req.body.discountPct !== undefined) item.discountPct = Math.min(100, cleanNum(req.body.discountPct, item.discountPct));
    if (req.body.stockStatus !== undefined && ALLOWED_STOCK_STATUS.has(req.body.stockStatus)) {
      item.stockStatus = req.body.stockStatus;
    }
    if (req.body.hasBuyBox !== undefined) item.hasBuyBox = !!req.body.hasBuyBox;
    if (req.body.stockText !== undefined) item.stockText = String(req.body.stockText || '').trim().slice(0, 120);
    if (req.body.soldBy !== undefined) item.soldBy = String(req.body.soldBy || '').trim().slice(0, 120);
    if (req.body.sellerCount !== undefined) item.sellerCount = cleanNum(req.body.sellerCount, item.sellerCount);
    if (req.body.cogs !== undefined) item.cogs = cleanNum(req.body.cogs, item.cogs);
    if (req.body.referralPct !== undefined) item.referralPct = Math.min(100, cleanNum(req.body.referralPct, item.referralPct));
    if (req.body.shippingFee !== undefined) item.shippingFee = cleanNum(req.body.shippingFee, item.shippingFee);
    if (req.body.gstPct !== undefined) item.gstPct = Math.min(100, cleanNum(req.body.gstPct, item.gstPct));
    if (req.body.miscFee !== undefined) item.miscFee = cleanNum(req.body.miscFee, item.miscFee);
    if (req.body.bsr !== undefined) item.bsr = cleanNum(req.body.bsr, item.bsr);
    if (req.body.bsrCategory !== undefined) item.bsrCategory = String(req.body.bsrCategory || '').trim().slice(0, 120);
    if (req.body.bsrSubRank !== undefined) item.bsrSubRank = cleanNum(req.body.bsrSubRank, item.bsrSubRank);
    if (req.body.bsrSubCategory !== undefined) item.bsrSubCategory = String(req.body.bsrSubCategory || '').trim().slice(0, 120);
    if (req.body.isBestSeller !== undefined) item.isBestSeller = !!req.body.isBestSeller;
    if (req.body.bestSellerBadge !== undefined) item.bestSellerBadge = String(req.body.bestSellerBadge || '').trim().slice(0, 80);
    if (req.body.boughtText !== undefined) item.boughtText = String(req.body.boughtText || '').trim().slice(0, 80);
    if (req.body.rating !== undefined) item.rating = Math.min(5, cleanNum(req.body.rating, item.rating));
    if (req.body.reviewCount !== undefined) item.reviewCount = cleanNum(req.body.reviewCount, item.reviewCount);
    if (req.body.imageCount !== undefined) item.imageCount = Math.min(20, cleanNum(req.body.imageCount, item.imageCount));
    if (req.body.hasVideo !== undefined) item.hasVideo = !!req.body.hasVideo;
    if (req.body.hasAPlus !== undefined) item.hasAPlus = !!req.body.hasAPlus;
    if (req.body.aPlusImageCount !== undefined) item.aPlusImageCount = cleanNum(req.body.aPlusImageCount, item.aPlusImageCount);
    if (req.body.hasBrandStore !== undefined) item.hasBrandStore = !!req.body.hasBrandStore;
    if (req.body.brandStoreUrl !== undefined) item.brandStoreUrl = cleanImageUrl(req.body.brandStoreUrl);
    if (req.body.hasBrandStory !== undefined) item.hasBrandStory = !!req.body.hasBrandStory;
    if (req.body.variations !== undefined) item.variations = Math.max(1, cleanNum(req.body.variations, item.variations));
    if (req.body.etaLabel !== undefined) item.etaLabel = String(req.body.etaLabel || '').trim().slice(0, 100);
    if (req.body.locationLabel !== undefined) item.locationLabel = String(req.body.locationLabel || '').trim().slice(0, 100);
    if (req.body.deliveryTimelines !== undefined) item.deliveryTimelines = cleanDeliveryTimelines(req.body.deliveryTimelines);
    if (req.body.bullets !== undefined) item.bullets = cleanStrings(req.body.bullets, 5);
    if (req.body.description !== undefined) item.description = String(req.body.description || '').trim();
    if (req.body.keywords !== undefined) item.keywords = cleanStrings(req.body.keywords, 50);
    if (req.body.adsAnalysis !== undefined) item.adsAnalysis = cleanAdsAnalysis(req.body.adsAnalysis);
    if (req.body.notes !== undefined) item.notes = String(req.body.notes || '').trim();

    await item.save();

    const populated = await AmazonProduct.findById(item._id)
      .populate('owner', 'name department designation role')
      .lean();

    res.json(populated);

    User.findById(req.user.id).select('name email role').lean().then(actor =>
      logAudit({
        req,
        user: actor,
        action: 'AMAZON_ASIN_UPDATED',
        category: 'amazon',
        targetType: 'AmazonProduct',
        targetLabel: `${item.brandName} (${item.asin})`,
        details: `Updated Amazon.in ASIN ${item.asin}`,
      })
    ).catch(() => {});
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not update ASIN' });
  }
});

// Delete a brand and its tracked ASINs (Owner deletes own ASINs; Admin deletes entire brand)
router.delete('/brand/:brandKey', async (req, res) => {
  try {
    const rawKey = decodeURIComponent(String(req.params.brandKey || '')).trim();
    if (!rawKey) return res.status(400).json({ message: 'Brand key is required' });

    const escaped = rawKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const brandFilter = { brandName: { $regex: `^\\s*${escaped}\\s*$`, $options: 'i' } };
    const query = req.user.role === 'admin' ? brandFilter : { ...brandFilter, owner: req.user.id };

    const result = await AmazonProduct.deleteMany(query);
    if (!result.deletedCount) {
      return res.status(403).json({ message: 'No matching ASINs you own under this brand (or ask Admin).' });
    }

    const remaining = await AmazonProduct.countDocuments(brandFilter);
    if (remaining === 0) {
      await AmazonBrand.deleteOne({ brandKey: rawKey.toLowerCase() });
    }

    res.json({ ok: true, deletedCount: result.deletedCount, remaining });

    User.findById(req.user.id).select('name email role').lean().then(actor =>
      logAudit({
        req,
        user: actor,
        action: 'AMAZON_BRAND_DELETED',
        category: 'amazon',
        targetType: 'AmazonBrand',
        targetLabel: rawKey,
        details: `Deleted brand "${rawKey}" (${result.deletedCount} ASINs)`,
      })
    ).catch(() => {});
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not delete brand' });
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

  res.json({ ok: true });

  User.findById(req.user.id).select('name email role').lean().then(actor =>
    logAudit({
      req,
      user: actor,
      action: 'AMAZON_ASIN_DELETED',
      category: 'amazon',
      targetType: 'AmazonProduct',
      targetLabel: label,
      details: `Deleted Amazon.in ASIN ${item.asin}`,
    })
  ).catch(() => {});
});

// List all custom uploaded Brand Logos (keyed by lowercase brandKey)
router.get('/brand-logos', async (req, res) => {
  const rows = await AmazonBrand.find().select('brandKey brandName logoDataUrl updatedAt').lean();
  const map = {};
  for (const r of rows) {
    if (r.brandKey && r.logoDataUrl) map[r.brandKey] = r.logoDataUrl;
  }
  res.json(map);
});

// Upload or update a Brand Logo (instant sync across team)
router.put('/brand-logo', async (req, res) => {
  try {
    const brandName = String(req.body.brandName || '').trim().slice(0, 120);
    if (!brandName) return res.status(400).json({ message: 'Brand name is required' });
    const brandKey = brandName.toLowerCase();
    const logoDataUrl = String(req.body.logoDataUrl || '').trim();
    if (logoDataUrl && !logoDataUrl.startsWith('data:image/')) {
      return res.status(400).json({ message: 'Invalid image format' });
    }
    const doc = await AmazonBrand.findOneAndUpdate(
      { brandKey },
      { brandKey, brandName, logoDataUrl, updatedBy: req.user._id || req.user.id },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean();
    res.json({ brandKey: doc.brandKey, brandName: doc.brandName, logoDataUrl: doc.logoDataUrl });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not save brand logo' });
  }
});

export default router;
