import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import api, { getCached, setCached } from '../api.js';
import { useToast } from '../components/Toast.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import CustomSelect from '../components/CustomSelect.jsx';
import CompetitorAnalysisWorkspace from '../components/CompetitorAnalysisWorkspace.jsx';
import { exportSettlementWorkbook, exportStyledTableWorkbook } from '../utils/excelExport.js';
import { DarkWave } from '../components/WaveGrid.jsx';
import {
  IconCheckCircle,
  IconDownload,
  IconEdit,
  IconExternalLink,
  IconLock,
  IconPlus,
  IconPuzzle,
  IconSearch,
  IconTrash,
  IconTrendingUp,
  IconUpload,
  IconX,
} from '../components/Icons.jsx';

function compressBrandLogo(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 240;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round((img.width || 128) * scale));
        canvas.height = Math.max(1, Math.round((img.height || 128) * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = reject;
      img.src = String(reader.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const BUNDLED_EXT_VERSION = '2.0.42';

function maxSemver(...versions) {
  const valid = versions.map(v => String(v || '').trim()).filter(Boolean);
  if (valid.length === 0) return BUNDLED_EXT_VERSION;
  return valid.sort((a, b) => {
    const pa = a.replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    const pb = b.replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) {
      if ((pa[i] || 0) !== (pb[i] || 0)) return (pb[i] || 0) - (pa[i] || 0);
    }
    return 0;
  })[0];
}

const EXTENSION_STORE_URL = (import.meta.env.VITE_EXTENSION_STORE_URL || '').trim();
const EXTENSION_FEATURES = [
  {
    tag: 'LIVE STRIP',
    title: 'Inline Product Strip',
    desc: 'Shows live BSR rank, recent bought badge, rating, LQI score, top keyword, and seller count right above every Amazon.in product.',
  },
  {
    tag: 'LQI 10-PT',
    title: 'LQI 10-Point Breakdown',
    desc: 'Visual ring gauge and actionable checklist covering title length, bullets, images, A+, description, rating, and reviews.',
  },
  {
    tag: 'SEO T/B/D',
    title: 'Keyword T / B / D Table',
    desc: 'Real-time keyword extraction showing placement in Title, Bullets, and Description, N-gram weight, 250-byte copy, and CSV export.',
  },
  {
    tag: 'PROFIT ₹',
    title: 'Profit & GST Calculator (₹)',
    desc: 'Instant Amazon.in FBA / Easy Ship net payout, GST component, ROI, margin %, and break-even ACoS directly on the listing.',
  },
  {
    tag: 'INDIA ETA',
    title: 'Delivery Timelines & India Map',
    desc: 'Parses live pincode delivery promise dates, Buy Box seller, transit days, and state-wise coverage — zero estimated data.',
  },
  {
    tag: 'ADS & PPC',
    title: 'Ads & Keyword Bid Planner',
    desc: 'Estimates Exact, Phrase & Broad keyword bids (₹), recommended campaign daily budgets, break-even CPC, negative keyword guardrails & competitor ASIN targeting.',
  },
  {
    tag: 'REAL-TIME SYNC',
    title: 'Direct Eezylife Hub Sync',
    desc: 'Heartbeats active status, ASIN saves, and ETA checks back to this portal automatically every 60s and on every focus/save.',
  },
];

const CATEGORY_PRESETS = [
  { name: 'Grocery & Gourmet Foods', referralPct: 9, zeroUnder1k: true },
  { name: 'Home & Kitchen', referralPct: 12, zeroUnder1k: true },
  { name: 'Kitchen Appliances', referralPct: 9, zeroUnder1k: true },
  { name: 'Home Furnishing & Decor', referralPct: 11, zeroUnder1k: true },
  { name: 'Beauty & Personal Care', referralPct: 8, zeroUnder1k: true },
  { name: 'Health & Household', referralPct: 11, zeroUnder1k: true },
  { name: 'Electronics & Accessories', referralPct: 10, zeroUnder1k: true },
  { name: 'Mobile Phones & Laptops', referralPct: 5, zeroUnder1k: false },
  { name: 'Fashion & Apparel', referralPct: 16.5, zeroUnder1k: true },
  { name: 'Footwear', referralPct: 12, zeroUnder1k: true },
  { name: 'Jewellery & Watches', referralPct: 18, zeroUnder1k: true },
  { name: 'Toys & Baby', referralPct: 9.5, zeroUnder1k: true },
  { name: 'Sports & Fitness', referralPct: 13, zeroUnder1k: true },
];

const EMPTY_FORM = {
  brandName: '',
  asin: '',
  title: '',
  imageUrl: '',
  category: 'Home & Kitchen',
  fulfillment: 'FBA',
  sellingPrice: 999,
  mrp: 0,
  discountPct: 0,
  stockStatus: 'in_stock',
  hasBuyBox: true,
  stockText: 'In stock',
  soldBy: '',
  sellerCount: 1,
  cogs: 350,
  referralPct: 12,
  shippingFee: 65,
  gstPct: 18,
  miscFee: 20,
  adPct: 5,
  weightSlab: '500g',
  shippingZone: 'National',
  zeroRefUnder1k: true,
  bsr: 1200,
  bsrCategory: '',
  bsrSubRank: 0,
  bsrSubCategory: '',
  boughtText: '',
  rating: 4.3,
  reviewCount: 45,
  imageCount: 6,
  hasVideo: false,
  hasAPlus: true,
  aPlusImageCount: 0,
  hasBrandStore: false,
  brandStoreUrl: '',
  hasBrandStory: false,
  variations: 1,
  etaLabel: '',
  locationLabel: '',
  deliveryTimelines: [],
  bullets: ['', '', '', '', ''],
  description: '',
  keywords: [],
  notes: '',
};

function isProductOutOfStock(p) {
  if (!p) return false;
  if (p.stockStatus === 'out_of_stock') return true;
  if (p.hasBuyBox === false) return true;
  if (/currently unavailable|out of stock/i.test(p.stockText || '')) return true;
  return Number(p.sellingPrice || 0) === 0;
}

function getAmazonInClosingFee(price, fulfillment = 'FBA') {
  const p = Number(price) || 0;
  if (fulfillment === 'FBA') {
    if (p <= 300) return 27;
    if (p <= 500) return 23;
    if (p <= 1000) return 30;
    return 55;
  }
  if (fulfillment === 'Self Ship') {
    if (p <= 300) return 20;
    if (p <= 500) return 26;
    if (p <= 1000) return 51;
    return 101;
  }
  // Easy Ship
  if (p <= 300) return 2;
  if (p <= 500) return 23;
  if (p <= 1000) return 48;
  return 79;
}

function getAmazonInShippingFee(fulfillment = 'FBA', weightSlab = '500g', zone = 'Regional') {
  if (fulfillment === 'Self Ship') return 0;
  const table = {
    '500g': { Local: 37, Regional: 50, National: 80 },
    '1kg': { Local: 45, Regional: 75, National: 120 },
    '2kg': { Local: 60, Regional: 100, National: 165 },
    '5kg': { Local: 80, Regional: 135, National: 250 },
  };
  const row = table[weightSlab] || table['500g'];
  return row[zone] ?? row.Regional;
}

function getAmazonInPickPackFee(fulfillment = 'FBA', weightSlab = '500g') {
  if (fulfillment !== 'FBA') return 0;
  return weightSlab === '2kg' || weightSlab === '5kg' ? 25 : 17;
}

function computeProfit(p) {
  const price = Number(p.sellingPrice) || 0;
  const cogs = Number(p.cogs) || 0;
  const effectiveRefPct = p.zeroRefUnder1k && price > 0 && price <= 1000 ? 0 : (Number(p.referralPct) || 0);
  const shipping = Number(p.shippingFee) || 0;
  const misc = Number(p.miscFee) || 0;
  const gstPct = Number(p.gstPct) || 0;
  const adPct = Number(p.adPct ?? 0) || 0;

  const referralFee = +(price * (effectiveRefPct / 100)).toFixed(2);
  const amazonFeesExclGst = +(referralFee + shipping + misc).toFixed(2);
  // sell.amazon.in: mandatory 18% GST on Total Charges (Referral + Closing + Shipping)
  const feeGst = +(amazonFeesExclGst * 0.18).toFixed(2);
  const totalAmazonFee = +(amazonFeesExclGst + feeGst).toFixed(2);
  // Bank Settlement (inc GST)
  const amazonSettlement = +(price - totalAmazonFee).toFixed(2);
  // Advertisement (% of Selling Price)
  const adFee = +(price * (adPct / 100)).toFixed(2);
  // Net Settlement (after Ads, before Product Yield / Product GST)
  const netSettlement = +(amazonSettlement - adFee).toFixed(2);
  // Optional Tax-inclusive MRP Product GST component
  const gstAmount = gstPct > 0 ? +(price - price / (1 + gstPct / 100)).toFixed(2) : 0;
  const totalCosts = +(cogs + totalAmazonFee + adFee + gstAmount).toFixed(2);
  const netProfit = +(netSettlement - cogs - gstAmount).toFixed(2);
  const marginPct = price > 0 ? +((netProfit / price) * 100).toFixed(1) : 0;
  const roiPct = cogs > 0 ? +((netProfit / cogs) * 100).toFixed(1) : 0;
  const breakevenAcos = price > 0 ? +(((amazonSettlement - cogs - gstAmount) / price) * 100).toFixed(1) : 0;

  // Estimate minimum Selling Price required to recover Product Yield (COGS)
  const feeBase = (misc + shipping) * 1.18;
  const fixedTake = cogs + feeBase;
  const gstFrac = gstPct > 0 ? (1 - 1 / (1 + gstPct / 100)) : 0;
  const varRateUnder1k = (adPct / 100) + gstFrac;
  let suggestedSp = 0;
  if (p.zeroRefUnder1k && varRateUnder1k < 0.99) {
    const spUnder = Math.ceil(fixedTake / (1 - varRateUnder1k));
    if (spUnder <= 1000) suggestedSp = spUnder;
  }
  if (!suggestedSp) {
    const varRateOver = ((Number(p.referralPct) || 0) * 1.18) / 100 + (adPct / 100) + gstFrac;
    if (varRateOver < 0.99) suggestedSp = Math.ceil(fixedTake / (1 - varRateOver));
  }

  return {
    price,
    cogs,
    effectiveRefPct,
    referralFee,
    shipping,
    misc,
    amazonFeesExclGst,
    feeGst,
    totalAmazonFee,
    amazonSettlement,
    adPct,
    adFee,
    netSettlement,
    gstAmount,
    totalCosts,
    netProfit,
    marginPct,
    roiPct,
    breakevenAcos: breakevenAcos > 0 ? breakevenAcos : 0,
    suggestedSp,
  };
}

function makeCustomProductCalc() {
  return {
    ...EMPTY_FORM,
    title: 'Custom Personal Product',
    brandName: 'Personal',
    asin: '',
    fulfillment: 'Easy Ship',
    cogs: 100,
    mrp: 200,
    sellingPrice: 200,
    referralPct: 9,
    shippingFee: 65,
    miscFee: 2,
    gstPct: 0,
    adPct: 5,
    shippingZone: 'National',
    zeroRefUnder1k: true,
  };
}

function computeLqs(p) {
  const titleLen = (p.title || '').trim().length;
  const bullets = (p.bullets || []).filter(b => b.trim().length > 0);
  const longBullets = bullets.filter(b => b.trim().length >= 80);
  const descLen = (p.description || '').trim().length;
  const imgs = Number(p.imageCount) || 0;
  const rating = Number(p.rating) || 0;
  const reviews = Number(p.reviewCount) || 0;

  const checks = [
    { label: 'Title length 100–200 chars', pass: titleLen >= 100 && titleLen <= 210, pts: 15, detail: `${titleLen} chars` },
    { label: '5 bullet points filled', pass: bullets.length >= 5, pts: 15, detail: `${bullets.length}/5` },
    { label: 'Detailed bullets (80+ chars each)', pass: longBullets.length >= 4, pts: 10, detail: `${longBullets.length}/5 detailed` },
    { label: '7+ product images', pass: imgs >= 7, pts: 15, detail: `${imgs} images` },
    { label: 'A+ / Brand Story enabled', pass: !!p.hasAPlus, pts: 15, detail: p.hasAPlus ? 'Active' : 'Missing' },
    { label: 'Description 250+ chars', pass: descLen >= 250, pts: 10, detail: `${descLen} chars` },
    { label: 'Rating 4.0★ or higher', pass: rating >= 4.0, pts: 10, detail: `${rating}★` },
    { label: '25+ customer reviews', pass: reviews >= 25, pts: 10, detail: `${reviews} reviews` },
  ];

  const score = checks.reduce((sum, c) => sum + (c.pass ? c.pts : Math.round(c.pts * 0.25)), 0);
  const capped = Math.min(100, score);
  const tier = capped >= 80 ? { label: 'Optimized', cls: 'completed' } : capped >= 55 ? { label: 'Good', cls: 'pending' } : { label: 'Needs SEO', cls: 'missed' };
  return { score: capped, tier, checks };
}

function estimateMonthlyFromBsr(bsr) {
  const rank = Number(bsr) || 0;
  if (rank <= 0) return { units: 0, label: '—' };
  if (rank <= 100) return { units: 1800, label: '1,500+ / mo' };
  if (rank <= 500) return { units: 750, label: '600–900 / mo' };
  if (rank <= 2000) return { units: 320, label: '250–400 / mo' };
  if (rank <= 10000) return { units: 110, label: '80–140 / mo' };
  if (rank <= 30000) return { units: 40, label: '25–55 / mo' };
  return { units: 15, label: '10–20 / mo' };
}

function fmtInr(n) {
  const val = Number(n) || 0;
  return `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function computeProductAdsModel(p, opts = {}) {
  const prof = computeProfit(p);
  const saved = p?.adsAnalysis && typeof p.adsAnalysis === 'object' ? p.adsAnalysis : null;
  const sp = Number(prof.price) || Number(p?.sellingPrice) || 500;
  const breakEvenAcos = Math.max(5, Number(prof.breakevenAcos) || Number(saved?.breakEvenAcos) || 22);
  const targetAcos = Math.max(4, Math.min(80, Number(opts.targetAcos ?? saved?.targetAcos ?? 18)));
  const cvrPct = Math.max(2, Math.min(35, Number(opts.cvrPct ?? saved?.cvrPct ?? (Number(p?.rating) >= 4.2 ? 12 : 9))));
  const goal = opts.goal || 'balanced';
  const modeMult = goal === 'launch' ? 1.22 : goal === 'profit' ? 0.82 : 1.0;

  const maxBreakEvenCpc = Math.max(2, +(sp * (breakEvenAcos / 100) * (cvrPct / 100)).toFixed(2));
  const tierBase = sp <= 450 ? 3.8 : sp <= 1000 ? 4.5 : sp <= 1900 ? 5.2 : sp <= 3200 ? 6.0 : sp <= 6000 ? 7.4 : 9.2;
  const compMult = saved?.competitionLevel === 'High' ? 1.12 : saved?.competitionLevel === 'Low' ? 0.88 : 1.0;
  const marketBid = Math.max(2.0, +Math.min(goal === 'launch' ? maxBreakEvenCpc * 1.05 : maxBreakEvenCpc * 0.85, tierBase * compMult * modeMult).toFixed(2));
  const acosCap = Math.max(2.5, +(sp * (targetAcos / 100) * (cvrPct / 100) * modeMult).toFixed(2));
  const suggestedBid = +Math.min(marketBid, Math.max(3.0, acosCap)).toFixed(2);

  const bsr = Number(p?.bsr) || 0;
  const baseBudget = bsr > 0 && bsr <= 500 ? 350 : bsr > 0 && bsr <= 3000 ? 250 : sp >= 2000 ? 250 : 200;
  const estDailyBudget = Math.max(100, Math.round((baseBudget * modeMult) / 50) * 50);

  const detectedAdTypes = Array.isArray(saved?.detectedAdTypes) && saved.detectedAdTypes.length
    ? saved.detectedAdTypes
    : [
        'SP',
        ...(p?.hasBrandStore ? ['SB'] : []),
        ...(p?.hasVideo ? ['SBV'] : []),
      ];

  const spBudget = Math.round(estDailyBudget * 0.55);
  const sbBudget = Math.max(100, Math.round(estDailyBudget * 0.20));
  const sbvBudget = Math.max(100, Math.round(estDailyBudget * 0.15));
  const sdBudget = Math.max(80, estDailyBudget - spBudget - sbBudget - sbvBudget);

  const adFormats = [
    {
      code: 'SP',
      name: 'Sponsored Products (SP)',
      status: detectedAdTypes.includes('SP') ? 'Active / Core' : 'Core Campaign',
      detected: detectedAdTypes.includes('SP'),
      sharePct: 55,
      budget: spBudget,
      bidRange: `₹${Math.max(2, +(suggestedBid * 0.8).toFixed(1))} – ₹${+(suggestedBid * 1.25).toFixed(1)}`,
      suggestedBid,
      placement: 'Top of Search (+25%) & Product Pages',
    },
    {
      code: 'SB',
      name: 'Sponsored Brands (SB)',
      status: p?.hasBrandStore ? 'Store Linked' : (detectedAdTypes.includes('SB') ? 'Detected' : 'Needs Store'),
      detected: detectedAdTypes.includes('SB') || !!p?.hasBrandStore,
      sharePct: 20,
      budget: sbBudget,
      bidRange: `₹${Math.max(3, +(suggestedBid * 1.05).toFixed(1))} – ₹${+(suggestedBid * 1.55).toFixed(1)}`,
      suggestedBid: +(suggestedBid * 1.22).toFixed(2),
      placement: 'Top-of-Search Brand Headline Banner',
    },
    {
      code: 'SBV',
      name: 'Sponsored Brands Video (SBV)',
      status: p?.hasVideo ? 'Video Ready' : (detectedAdTypes.includes('SBV') ? 'Rivals Active' : 'Add Video'),
      detected: detectedAdTypes.includes('SBV') || !!p?.hasVideo,
      sharePct: 15,
      budget: sbvBudget,
      bidRange: `₹${Math.max(2.5, +(suggestedBid * 0.9).toFixed(1))} – ₹${+(suggestedBid * 1.38).toFixed(1)}`,
      suggestedBid: +(suggestedBid * 1.12).toFixed(2),
      placement: 'Mid-Search Auto-Play Video Slot',
    },
    {
      code: 'SD',
      name: 'Sponsored Display (SD)',
      status: detectedAdTypes.includes('SD') ? 'Detected' : 'Retargeting + PAT',
      detected: detectedAdTypes.includes('SD'),
      sharePct: 10,
      budget: sdBudget,
      bidRange: `₹${Math.max(2, +(suggestedBid * 0.72).toFixed(1))} – ₹${+(suggestedBid * 1.08).toFixed(1)}`,
      suggestedBid: +(suggestedBid * 0.88).toFixed(2),
      placement: 'PDP Buy-Box Defense & Retargeting',
    },
  ];

  // Build keyword list from saved extension terms, p.keywords, or title words
  const seen = new Set();
  const baseTerms = [];
  if (saved?.searchQuery) {
    const q = String(saved.searchQuery).trim().toLowerCase();
    if (q) {
      seen.add(q);
      baseTerms.push({ term: q, matchType: 'Exact', priority: 'Core Winner' });
    }
  }
  for (const row of (saved?.topKeywords || [])) {
    const t = String(row?.term || '').trim().toLowerCase();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    baseTerms.push({ term: t, matchType: row.matchType, priority: row.priority });
  }
  for (const rawKw of (p?.keywords || [])) {
    const t = String(rawKw || '').trim().toLowerCase();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    baseTerms.push({ term: t });
  }
  if (baseTerms.length < 10 && p?.title) {
    const clauses = String(p.title).split(/[|,;/()\n]+/);
    for (const c of clauses) {
      const words = c.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 3);
      for (let i = 0; i < words.length - 1; i++) {
        const bi = `${words[i]} ${words[i + 1]}`;
        if (!seen.has(bi)) { seen.add(bi); baseTerms.push({ term: bi }); }
        if (i < words.length - 2) {
          const tri = `${words[i]} ${words[i + 1]} ${words[i + 2]}`;
          if (!seen.has(tri)) { seen.add(tri); baseTerms.push({ term: tri }); }
        }
        if (baseTerms.length >= 16) break;
      }
      if (baseTerms.length >= 16) break;
    }
  }

  const topKeywords = baseTerms.slice(0, 20).map((item, idx) => {
    const wc = item.term.split(/\s+/).length;
    const matchType = item.matchType || (wc >= 2 && idx < 6 ? 'Exact' : wc >= 2 ? 'Phrase' : 'Broad');
    const mf = matchType === 'Exact' ? 1.14 : matchType === 'Phrase' ? 0.94 : 0.76;
    const kBid = Math.max(2, +(suggestedBid * mf).toFixed(2));
    const minBid = Math.max(1.5, +(kBid * 0.72).toFixed(2));
    const maxBid = +(kBid * 1.32).toFixed(2);
    const pool = matchType === 'Exact' ? estDailyBudget * 0.45 : matchType === 'Phrase' ? estDailyBudget * 0.35 : estDailyBudget * 0.20;
    const kwDailyBudget = Math.max(60, Math.round((pool / (matchType === 'Exact' ? 5 : 6)) / 10) * 10);
    return {
      term: item.term,
      matchType,
      minBid,
      maxBid,
      suggestedBid: kBid,
      kwDailyBudget,
      estClicks: Math.max(3, Math.round(kwDailyBudget / kBid)),
      priority: item.priority || (idx < 5 ? 'Core Winner' : idx < 12 ? 'Scale' : 'Test'),
    };
  });

  return {
    source: saved ? 'Extension Synced' : 'Live Hub Estimate',
    detectedAdTypes,
    placement: saved?.placement || 'Product & Search Placements',
    competitionLevel: saved?.competitionLevel || 'Moderate',
    searchQuery: saved?.searchQuery || '',
    targetAcos,
    cvrPct,
    breakEvenAcos,
    maxBreakEvenCpc,
    suggestedBid,
    estDailyBudget,
    adFormats,
    topKeywords,
  };
}

export default function AmazonSellerHub({ user, employees = [], isAdmin = false, isVisible = true }) {
  const toast = useToast();
  const [products, setProducts] = useState(() => getCached('amazon:products', []));
  const [loading, setLoading] = useState(() => getCached('amazon:products', []).length === 0);
  const [tab, setTab] = useState('tracker'); // tracker | profit | lqs

  // Filters & Brand Folder View
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [search, setSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [fulfillFilter, setFulfillFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all'); // all | in_stock | out_of_stock
  const [brandSort, setBrandSort] = useState('name'); // name | most | lqs | alerts
  const [auditModalProduct, setAuditModalProduct] = useState(null);
  const [auditModalTab, setAuditModalTab] = useState('overview'); // overview | ads | keywords
  const [modalAdsOpts, setModalAdsOpts] = useState({ targetAcos: 18, cvrPct: 10, goal: 'balanced', matchFilter: 'all' });

  // Add / Edit ASIN modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [kwInput, setKwInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [delBusy, setDelBusy] = useState(false);
  const [confirmDelBrand, setConfirmDelBrand] = useState(null);
  const [brandDelBusy, setBrandDelBusy] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // Interactive Calculator & LQS workspaces
  const [calcTargetId, setCalcTargetId] = useState('');
  const [calcData, setCalcData] = useState(() => makeCustomProductCalc());
  const [calcSaving, setCalcSaving] = useState(false);
  const [settlementRows, setSettlementRows] = useState(() => getCached('amazon:settlementSheet', []));

  useEffect(() => {
    setCached('amazon:settlementSheet', settlementRows);
  }, [settlementRows]);

  const [lqsTargetId, setLqsTargetId] = useState('');
  const [lqsData, setLqsData] = useState(EMPTY_FORM);
  const [lqsKwInput, setLqsKwInput] = useState('');
  const [lqsSaving, setLqsSaving] = useState(false);

  // Admin-only employee extension usage status
  const [extStatus, setExtStatus] = useState(() => getCached('amazon:ext-status', []));
  const [extStatusLoading, setExtStatusLoading] = useState(false);
  const [extLastSyncedAt, setExtLastSyncedAt] = useState(null);
  const [extFilter, setExtFilter] = useState('all'); // all | online | connected | today | pending
  const [extSearch, setExtSearch] = useState('');
  const [myExt, setMyExt] = useState(() => getCached('amazon:my-ext', null));
  const [extMeta, setExtMeta] = useState(() => getCached('amazon:ext-meta', { version: BUNDLED_EXT_VERSION }));
  const [brandLogos, setBrandLogos] = useState(() => getCached('amazon:brand-logos', {}));
  const latestExtVersion = maxSemver(BUNDLED_EXT_VERSION, extMeta?.version, myExt?.latestVersion);

  async function handleBrandLogoUpload(brandName, file) {
    if (!file || !file.type?.startsWith('image/')) {
      toast?.warning('Please choose an image file (PNG, JPG, WebP, SVG).');
      return;
    }
    const cleanName = String(brandName || '').trim();
    if (!cleanName) return;
    const key = cleanName.toLowerCase();
    try {
      const dataUrl = await compressBrandLogo(file);
      // Instant optimistic update with zero delay
      setBrandLogos(prev => {
        const next = { ...prev, [key]: dataUrl };
        setCached('amazon:brand-logos', next);
        return next;
      });
      toast?.success(`Updated logo for ${cleanName}`);
      api.put('/amazon/brand-logo', { brandName: cleanName, logoDataUrl: dataUrl }).catch(() => {});
    } catch {
      toast?.error('Could not read logo image.');
    }
  }

  const isPlaceholderEmp = e => {
    const em = String(e?.email || '').trim().toLowerCase();
    return em === 'your.name@yourcompany.com' || em === 'admin@example.com';
  };

  async function refreshExtensionSync(silent = false) {
    if (!silent && extStatus.length === 0) setExtStatusLoading(true);
    try {
      window.dispatchEvent(new CustomEvent('eezy-sync-extension-now'));
      if (!silent) await new Promise(r => setTimeout(r, 380));
      const [statusRes, myRes, metaRes, vercelRes] = await Promise.all([
        isAdmin ? api.get('/amazon/ext-status') : Promise.resolve({ data: null }),
        api.get('/amazon/my-ext').catch(() => ({ data: null })),
        api.get('/amazon/extension-meta').catch(() => ({ data: null })),
        fetch(`/eezylife-amazon-payload.json?t=${Date.now()}`, { cache: 'no-store' })
          .then(r => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);
      if (isAdmin && Array.isArray(statusRes?.data)) {
        const cleanList = statusRes.data.filter(e => !isPlaceholderEmp(e));
        setExtStatus(cleanList);
        setCached('amazon:ext-status', cleanList);
      }
      if (myRes?.data) {
        setMyExt(myRes.data);
        setCached('amazon:my-ext', myRes.data);
      }
      const nextVer = maxSemver(BUNDLED_EXT_VERSION, metaRes?.data?.version, vercelRes?.version);
      if (metaRes?.data || vercelRes?.version) {
        const mergedMeta = { ...(metaRes?.data || {}), version: nextVer };
        setExtMeta(mergedMeta);
        setCached('amazon:ext-meta', mergedMeta);
      }
      setExtLastSyncedAt(new Date());
    } catch (err) {
      if (!silent) {
        const msg = err.response?.status === 404
          ? 'Backend update pending: in Render click Manual Deploy → Deploy latest commit.'
          : (err.response?.data?.message || 'Could not load employee extension status.');
        toast?.error(msg);
      }
    } finally {
      if (!silent) setExtStatusLoading(false);
    }
  }

  const loadExtStatus = refreshExtensionSync;

  useEffect(() => {
    setCached('amazon:products', products);
  }, [products]);

  async function loadProducts(silent = false) {
    if (!silent && products.length === 0) setLoading(true);
    try {
      const [{ data }, myExtRes, metaRes, logoRes] = await Promise.all([
        api.get('/amazon'),
        api.get('/amazon/my-ext').catch(() => ({ data: null })),
        api.get('/amazon/extension-meta').catch(() => ({ data: null })),
        api.get('/amazon/brand-logos').catch(() => ({ data: null })),
      ]);
      if (myExtRes?.data) {
        setMyExt(myExtRes.data);
        setCached('amazon:my-ext', myExtRes.data);
      }
      if (metaRes?.data?.version) {
        setExtMeta(metaRes.data);
        setCached('amazon:ext-meta', metaRes.data);
      }
      if (logoRes?.data && typeof logoRes.data === 'object') {
        setBrandLogos(prev => {
          const merged = { ...prev, ...logoRes.data };
          setCached('amazon:brand-logos', merged);
          return merged;
        });
      }
      const list = Array.isArray(data) ? data : [];
      setProducts(list);
      setCached('amazon:products', list);
      if (list.length > 0 && !lqsTargetId) {
        setLqsTargetId(list[0]._id);
        setLqsData(normalizeProduct(list[0]));
      }
    } catch (err) {
      if (!silent) {
        const msg = err.response?.status === 404
          ? 'Backend update pending: in Render click Manual Deploy → Deploy latest commit.'
          : (err.response?.data?.message || 'Could not load Amazon ASINs.');
        toast?.error(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts(products.length > 0);
    if (isAdmin) loadExtStatus();
  }, [isAdmin]);

  // Silent auto-sync when switching back from Amazon.in tab, switching Seller Hub tab in-app, or every 8s
  useEffect(() => {
    if (!isVisible) return;
    loadProducts(true);
    const onFocus = () => loadProducts(true);
    const onVis = () => { if (!document.hidden) loadProducts(true); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    const id = setInterval(() => {
      if (!document.hidden) loadProducts(true);
    }, 8000);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
      clearInterval(id);
    };
  }, [isVisible]);

  // Real-time auto-refresh every 5s + focus/visibility resume while viewing Employee Status or Chrome Extension
  useEffect(() => {
    if (!isVisible || (tab !== 'status' && tab !== 'extension')) return;
    refreshExtensionSync(true);
    const onFocus = () => refreshExtensionSync(true);
    const onVis = () => { if (!document.hidden) refreshExtensionSync(true); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    const id = setInterval(() => {
      if (!document.hidden) refreshExtensionSync(true);
    }, 5000);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
      clearInterval(id);
    };
  }, [isAdmin, isVisible, tab]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.querySelector('.main-content')?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [selectedBrand]);

  useEffect(() => {
    if (!modalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = e => {
      if (e.key === 'Escape' && !saving) setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [modalOpen, saving]);

  function normalizeProduct(p) {
    const bullets = Array.isArray(p.bullets) ? [...p.bullets] : [];
    while (bullets.length < 5) bullets.push('');
    return {
      ...EMPTY_FORM,
      ...p,
      bullets: bullets.slice(0, 5),
      keywords: Array.isArray(p.keywords) ? p.keywords : [],
      deliveryTimelines: Array.isArray(p.deliveryTimelines) ? p.deliveryTimelines : [],
    };
  }

  const brandSuggestions = useMemo(() => {
    const set = new Set();
    for (const p of products) if (p.brandName) set.add(p.brandName);
    for (const emp of employees) {
      for (const a of emp.managedAccounts || []) {
        if (a.accountName?.trim()) set.add(a.accountName.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products, employees]);

  const stats = useMemo(() => {
    const total = products.length;
    if (!total) return { total: 0, avgMargin: 0, avgLqs: 0, optimized: 0 };
    const margins = products.map(p => computeProfit(p).marginPct);
    const lqss = products.map(p => computeLqs(p).score);
    const avgMargin = +(margins.reduce((a, b) => a + b, 0) / total).toFixed(1);
    const avgLqs = Math.round(lqss.reduce((a, b) => a + b, 0) / total);
    const optimized = lqss.filter(s => s >= 80).length;
    return { total, avgMargin, avgLqs, optimized };
  }, [products]);

  const outOfStockProducts = useMemo(
    () => products.filter(p => isProductOutOfStock(p)),
    [products]
  );

  const brandGroups = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      const raw = String(p.brandName || 'Unbranded').trim() || 'Unbranded';
      const key = raw.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          key,
          name: raw,
          items: [],
          thumbnails: [],
          lqsSum: 0,
          ratingSum: 0,
          ratingCount: 0,
          reviewTotal: 0,
          fbaCount: 0,
          easyShipCount: 0,
          oosCount: 0,
          minSp: Infinity,
          maxSp: 0,
        });
      }
      const g = map.get(key);
      g.items.push(p);
      if (p.imageUrl && g.thumbnails.length < 4 && !g.thumbnails.includes(p.imageUrl)) {
        g.thumbnails.push(p.imageUrl);
      }
      const lqs = computeLqs(p).score;
      g.lqsSum += lqs;
      if (Number(p.rating) > 0) {
        g.ratingSum += Number(p.rating);
        g.ratingCount += 1;
      }
      g.reviewTotal += Number(p.reviewCount) || 0;
      if (p.fulfillment === 'FBA') g.fbaCount += 1;
      else g.easyShipCount += 1;
      if (isProductOutOfStock(p) || p.hasBuyBox === false) g.oosCount += 1;
      const sp = Number(p.sellingPrice) || 0;
      if (sp > 0) {
        if (sp < g.minSp) g.minSp = sp;
        if (sp > g.maxSp) g.maxSp = sp;
      }
    }
    return Array.from(map.values())
      .map(g => ({
        ...g,
        total: g.items.length,
        avgLqs: g.items.length ? Math.round(g.lqsSum / g.items.length) : 0,
        avgRating: g.ratingCount ? Number((g.ratingSum / g.ratingCount).toFixed(1)) : 0,
        minSp: g.minSp === Infinity ? 0 : g.minSp,
      }))
      .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  }, [products]);

  const categoryOptions = useMemo(
    () => Array.from(new Set(products.map(p => String(p.category || '').trim()).filter(Boolean))).sort(),
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const baseList = tab === 'oos' ? outOfStockProducts : products;
    return baseList.filter(p => {
      if (tab === 'tracker' && selectedBrand && String(p.brandName || '').trim().toLowerCase() !== selectedBrand.toLowerCase()) {
        return false;
      }
      if (brandFilter !== 'all' && p.brandName !== brandFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (fulfillFilter !== 'all' && p.fulfillment !== fulfillFilter) return false;
      if (tab === 'tracker') {
        const oos = isProductOutOfStock(p);
        if (stockFilter === 'out_of_stock' && !oos) return false;
        if (stockFilter === 'in_stock' && oos) return false;
      }
      if (!q) return true;
      return (
        p.asin?.toLowerCase().includes(q) ||
        p.brandName?.toLowerCase().includes(q) ||
        p.title?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q) ||
        (p.soldBy || '').toLowerCase().includes(q) ||
        (p.keywords || []).some(k => k.toLowerCase().includes(q))
      );
    });
  }, [products, outOfStockProducts, tab, selectedBrand, search, brandFilter, categoryFilter, fulfillFilter, stockFilter]);

  function openCreate(presetBrand = '') {
    setEditing(null);
    setKwInput('');
    setForm({
      ...EMPTY_FORM,
      brandName: presetBrand || selectedBrand || '',
      bullets: ['', '', '', '', ''],
      keywords: [],
    });
    setModalOpen(true);
  }

  function openEdit(p) {
    setEditing(p);
    setKwInput('');
    setForm(normalizeProduct(p));
    setModalOpen(true);
  }

  function toggleSelectOne(id) {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  }

  async function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    const idsToDelete = [...selectedIds];
    const idSet = new Set(idsToDelete);
    setBulkDeleting(true);
    try {
      const res = await api.post('/amazon/bulk-delete', { ids: idsToDelete });
      const count = res.data?.deletedCount || idsToDelete.length;
      setProducts(prev => prev.filter(p => !idSet.has(p._id)));
      setSelectedIds(prev => prev.filter(id => !idSet.has(id)));
      setBulkConfirmOpen(false);
      toast?.success(`Deleted ${count} ASIN${count === 1 ? '' : 's'}.`);
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not delete selected ASINs.');
    } finally {
      setBulkDeleting(false);
    }
  }

  function canModify(p) {
    return isAdmin || String(p.owner?._id || p.owner) === String(user?.id);
  }

  async function handleConfirmDeleteBrand() {
    if (!confirmDelBrand) return;
    setBrandDelBusy(true);
    const key = confirmDelBrand.key;
    try {
      const { data } = await api.delete(`/amazon/brand/${encodeURIComponent(key)}`);
      const count = data?.deletedCount || 0;
      setProducts(prev => prev.filter(p => {
        const match = String(p.brandName || '').trim().toLowerCase() === key;
        if (!match) return true;
        return !canModify(p);
      }));
      if (data?.remaining === 0) {
        setBrandLogos(prev => {
          const next = { ...prev };
          delete next[key];
          setCached('amazon:brand-logos', next);
          return next;
        });
      }
      if (selectedBrand && selectedBrand.toLowerCase() === key) {
        setSelectedBrand(null);
        setTab('tracker');
      }
      setConfirmDelBrand(null);
      toast?.success(`Deleted brand "${confirmDelBrand.name}" (${count} ASIN${count === 1 ? '' : 's'})`);
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not delete brand.');
    } finally {
      setBrandDelBusy(false);
    }
  }

  function addFormKeyword() {
    const clean = kwInput.trim();
    if (!clean) return;
    if (!(form.keywords || []).includes(clean)) {
      setForm(f => ({ ...f, keywords: [...(f.keywords || []), clean] }));
    }
    setKwInput('');
  }

  async function saveAsin(e) {
    e.preventDefault();
    if (!form.brandName.trim()) return toast?.warning('Brand name is required.');
    if (!/^[A-Za-z0-9]{10}$/.test(form.asin.trim())) {
      return toast?.warning('ASIN must be exactly 10 letters/numbers (e.g. B09XYZ1234).');
    }
    if (!form.title.trim()) return toast?.warning('Product title is required.');

    setSaving(true);
    try {
      const payload = {
        ...form,
        brandName: form.brandName.trim(),
        asin: form.asin.trim().toUpperCase(),
        title: form.title.trim(),
        bullets: (form.bullets || []).map(b => b.trim()).filter(Boolean),
      };
      if (editing) {
        const { data } = await api.patch(`/amazon/${editing._id}`, payload);
        setProducts(prev => prev.map(p => (p._id === data._id ? data : p)));
        toast?.success(`Updated ${payload.asin} (${payload.brandName}).`);
      } else {
        const { data } = await api.post('/amazon', payload);
        setProducts(prev => {
          const exists = prev.some(p => p._id === data._id);
          return exists ? prev.map(p => (p._id === data._id ? data : p)) : [data, ...prev];
        });
        toast?.success(`Added ${payload.asin} (${payload.brandName}).`);
      }
      setModalOpen(false);
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not save ASIN.');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmDel) return;
    const target = confirmDel;
    setDelBusy(true);
    try {
      await api.delete(`/amazon/${target._id}`);
      setProducts(prev => prev.filter(p => p._id !== target._id));
      setSelectedIds(prev => prev.filter(id => id !== target._id));
      setConfirmDel(null);
      toast?.success(`Removed ${target.asin}.`);
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not delete ASIN.');
    } finally {
      setDelBusy(false);
    }
  }

  async function saveCalcToAsin() {
    if (!calcTargetId) return;
    setCalcSaving(true);
    try {
      const { data } = await api.patch(`/amazon/${calcTargetId}`, {
        category: calcData.category,
        fulfillment: calcData.fulfillment,
        sellingPrice: Number(calcData.sellingPrice) || 0,
        cogs: Number(calcData.cogs) || 0,
        referralPct: Number(calcData.referralPct) || 0,
        shippingFee: Number(calcData.shippingFee) || 0,
        gstPct: Number(calcData.gstPct) || 0,
        miscFee: Number(calcData.miscFee) || 0,
      });
      setProducts(prev => prev.map(p => (p._id === data._id ? data : p)));
      toast?.success('Saved updated pricing & fees to ASIN.');
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not save pricing.');
    } finally {
      setCalcSaving(false);
    }
  }

  async function saveLqsToAsin() {
    if (!lqsTargetId) return;
    setLqsSaving(true);
    try {
      const { data } = await api.patch(`/amazon/${lqsTargetId}`, {
        title: lqsData.title,
        imageCount: Number(lqsData.imageCount) || 0,
        hasAPlus: !!lqsData.hasAPlus,
        rating: Number(lqsData.rating) || 0,
        reviewCount: Number(lqsData.reviewCount) || 0,
        bullets: (lqsData.bullets || []).map(b => b.trim()).filter(Boolean),
        description: lqsData.description,
        keywords: lqsData.keywords || [],
      });
      setProducts(prev => prev.map(p => (p._id === data._id ? data : p)));
      toast?.success('Saved SEO audit & keywords to ASIN.');
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not save listing audit.');
    } finally {
      setLqsSaving(false);
    }
  }

  function exportCsv() {
    if (!filtered.length) return toast?.warning('No ASINs to export.');
    const columns = [
      { header: 'Brand', width: 18, bold: true },
      { header: 'ASIN', width: 14, align: 'center', bold: true },
      { header: 'Product Title', width: 38 },
      { header: 'Category', width: 20 },
      { header: 'Fulfillment', width: 13, align: 'center' },
      { header: 'Stock / Buy Box', width: 15, statusBadge: true },
      { header: 'MRP (₹)', width: 13, numFmt: '₹#,##0', align: 'right' },
      { header: 'Selling Price (₹)', width: 16, numFmt: '₹#,##0', align: 'right', bold: true },
      { header: 'COGS / Yield (₹)', width: 16, numFmt: '₹#,##0', align: 'right' },
      { header: 'Net Profit (₹)', width: 16, numFmt: '₹#,##0;[Red]-₹#,##0', align: 'right', isPositiveNegative: true },
      { header: 'Margin %', width: 12, numFmt: '0.0"%"', align: 'right' },
      { header: 'ROI %', width: 12, numFmt: '0.0"%"', align: 'right' },
      { header: 'BSR', width: 12, align: 'right' },
      { header: 'Rating', width: 10, align: 'center' },
      { header: 'Reviews', width: 10, align: 'right' },
      { header: 'LQS Score', width: 13, align: 'center', bold: true },
      { header: 'Keywords', width: 36 },
    ];
    const rows = filtered.map(p => {
      const prof = computeProfit(p);
      const lqs = computeLqs(p);
      const stockLabel = p.stockStatus === 'out_of_stock' ? 'Out of Stock' : p.stockStatus === 'no_buybox' ? 'No Buy Box' : 'In Stock';
      return [
        p.brandName || '',
        p.asin || '',
        p.title || '',
        p.category || '',
        p.fulfillment || '',
        stockLabel,
        Number(p.mrp) || 0,
        Number(prof.price) || 0,
        Number(prof.cogs) || 0,
        Math.round(prof.netProfit || 0),
        Number(prof.marginPct) || 0,
        Number(prof.roiPct) || 0,
        p.bsr ? `#${Number(p.bsr).toLocaleString('en-IN')}` : '—',
        p.rating || 0,
        p.reviewCount || 0,
        `${lqs.score}/100`,
        (p.keywords || []).join(' | '),
      ];
    });
    exportStyledTableWorkbook({
      filename: 'amazon-in-seller-hub.xlsx',
      sheetName: 'Amazon IN Portfolio',
      title: 'EEZYLIFE SYSTEMS · AMAZON.IN SELLER HUB CATALOG',
      subtitle: `Exported: ${new Date().toLocaleString('en-IN')}  |  Tracked ASINs: ${rows.length}`,
      columns,
      rows,
    });
    toast?.success('Downloaded formatted Excel: amazon-in-seller-hub.xlsx');
  }

  const cleanExtStatus = useMemo(
    () => extStatus.filter(e => !isPlaceholderEmp(e)),
    [extStatus],
  );

  const extStats = useMemo(() => {
    const total = cleanExtStatus.length;
    const online = cleanExtStatus.filter(e => e.onlineNow).length;
    const connected = cleanExtStatus.filter(e => e.connected).length;
    const today = cleanExtStatus.filter(e => e.activeToday).length;
    const upToDate = cleanExtStatus.filter(e => e.connected && !e.outdated && e.version === latestExtVersion).length;
    return { total, online, connected, today, pending: Math.max(0, total - connected), upToDate };
  }, [cleanExtStatus, latestExtVersion]);

  const filteredExtStatus = useMemo(() => {
    const q = extSearch.trim().toLowerCase();
    return cleanExtStatus
      .filter(e => {
        if (extFilter === 'online' && !e.onlineNow) return false;
        if (extFilter === 'connected' && !e.connected) return false;
        if (extFilter === 'today' && !e.activeToday) return false;
        if (extFilter === 'pending' && e.connected) return false;
        if (!q) return true;
        return (
          e.name?.toLowerCase().includes(q) ||
          e.email?.toLowerCase().includes(q) ||
          e.department?.toLowerCase().includes(q) ||
          e.designation?.toLowerCase().includes(q) ||
          e.lastAsin?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const rank = row => (row.onlineNow ? 0 : row.activeToday ? 1 : row.connected ? 2 : 3);
        const diff = rank(a) - rank(b);
        if (diff !== 0) return diff;
        const ta = a.lastSeenAt ? new Date(a.lastSeenAt).getTime() : 0;
        const tb = b.lastSeenAt ? new Date(b.lastSeenAt).getTime() : 0;
        if (tb !== ta) return tb - ta;
        return String(a.name || '').localeCompare(String(b.name || ''));
      });
  }, [cleanExtStatus, extFilter, extSearch]);

  function fmtRelative(dateVal) {
    if (!dateVal) return 'Never';
    const d = new Date(dateVal);
    if (Number.isNaN(d.getTime())) return 'Never';
    const diffMs = Date.now() - d.getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  }

  const liveCalc = useMemo(() => computeProfit(calcData), [calcData]);
  const liveLqs = useMemo(() => computeLqs(lqsData), [lqsData]);

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {/* Interactive Berry Plum Hero Header */}
      <div className="amz-hub-hero">
        <DarkWave />
        <div className="amz-hub-hero-left">
          <div className="amz-hub-badges">
            <span className="amz-hub-badge-main">Eezylife Extension Sync</span>
            <span className="amz-hub-badge-inr">Amazon.in · INR ₹</span>
          </div>
          <h1>Amazon.in Seller Hub</h1>
          <p>
            Select any client brand below to inspect extension-synced ASINs, Stock / Buy Box alerts, FBA Profit &amp; GST calculators, and LQS audits.
          </p>
        </div>

        <div className="amz-hub-hero-actions">
          <button
            type="button"
            className="btn btn-sm aa-hero-btn"
            onClick={() => loadProducts(true)}
            title="Sync latest ASINs from Extension"
          >
            ↻ Live Sync
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'competitor' ? 'btn-brand' : 'aa-hero-btn'}`}
            onClick={() => {
              setTab(t => (t === 'competitor' ? 'tracker' : 'competitor'));
            }}
          >
            <IconTrendingUp size={14} />
            {tab === 'competitor' ? '← Back to Hub' : 'Competitor Analysis'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'extension' ? 'btn-brand' : 'aa-hero-btn'}`}
            onClick={() => {
              setSelectedBrand(null);
              setTab(t => (t === 'extension' ? 'tracker' : 'extension'));
            }}
          >
            <IconPuzzle size={14} />
            {tab === 'extension' ? '← Back to Brands' : 'Chrome Extension'}
          </button>
          {isAdmin && (
            <button
              type="button"
              className={`btn btn-sm ${tab === 'status' ? 'btn-brand' : 'aa-hero-btn'}`}
              onClick={() => {
                setSelectedBrand(null);
                setTab('status');
                loadExtStatus();
              }}
            >
              Employee Status ({extStats.connected}/{extStats.total})
            </button>
          )}
        </div>
      </div>

      {/* When inside a Brand (or opened Profit/LQS/OOS inside a brand), show brand header + scoped sub-tabs */}
      {tab !== 'extension' && tab !== 'status' && selectedBrand && (() => {
        const curGroup = brandGroups.find(b => b.name.toLowerCase() === selectedBrand.toLowerCase());
        const brandKey = (curGroup?.name || selectedBrand).toLowerCase();
        const brandLogo = brandLogos[brandKey];
        const brandOosCount = (curGroup?.items || []).filter(p => isProductOutOfStock(p) || p.hasBuyBox === false).length;
        return (
          <>
            <div className="panel amz-brand-banner">
              <div className="amz-brand-banner-left">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setSelectedBrand(null);
                    setTab('tracker');
                    setSelectedIds([]);
                    setSearch('');
                  }}
                >
                  &larr; All Brands
                </button>
                <label className="amz-banner-logo-upload" title="Click to upload / change brand logo">
                  {brandLogo ? (
                    <img src={brandLogo} alt={curGroup?.name || selectedBrand} className="amz-brand-logo-img" />
                  ) : (
                    <span className="amz-brand-avatar">{(curGroup?.name || selectedBrand).slice(0, 2).toUpperCase()}</span>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={e => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) handleBrandLogoUpload(curGroup?.name || selectedBrand, f);
                    }}
                  />
                </label>
                <div>
                  <h2 style={{ margin: 0, fontSize: 20 }}>{curGroup?.name || selectedBrand}</h2>
                  <div className="muted" style={{ fontSize: 12.5 }}>
                    <strong>{curGroup?.total || filtered.length}</strong> ASINs synced · Avg LQS <strong>{curGroup?.avgLqs ?? 0}/100</strong> · Avg Rating <strong>{curGroup?.avgRating || '—'}★</strong>
                    {brandOosCount > 0 && <span style={{ color: '#b91c1c', fontWeight: 700 }}> · {brandOosCount} Stock Alert(s)</span>}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                  <IconUpload size={14} />
                  {brandLogo ? 'Change Logo' : 'Upload Logo'}
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={e => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) handleBrandLogoUpload(curGroup?.name || selectedBrand, f);
                    }}
                  />
                </label>
                <button type="button" className="btn btn-sm aa-excel-btn" onClick={exportCsv} disabled={filtered.length === 0}>
                  <IconDownload size={14} />
                  Export Brand Excel
                </button>
              </div>
            </div>

            <div className="tab-bar" style={{ marginBottom: 2 }}>
              <button type="button" className={`tab-btn${tab === 'tracker' ? ' active' : ''}`} onClick={() => setTab('tracker')}>
                Brand ASINs ({curGroup?.total || 0})
              </button>
              <button type="button" className={`tab-btn${tab === 'oos' ? ' active' : ''}`} onClick={() => setTab('oos')}>
                Out of Stock ({brandOosCount})
              </button>
              <button type="button" className={`tab-btn${tab === 'profit' ? ' active' : ''}`} onClick={() => setTab('profit')}>
                Profit Calculator (₹)
              </button>
              <button type="button" className={`tab-btn${tab === 'lqs' ? ' active' : ''}`} onClick={() => setTab('lqs')}>
                LQS &amp; SEO Audit
              </button>
              <button type="button" className={`tab-btn${tab === 'competitor' ? ' active' : ''}`} onClick={() => setTab('competitor')}>
                Competitor Analysis
              </button>
            </div>
          </>
        );
      })()}

      {(tab === 'tracker' || tab === 'oos') && (
        <>
          <div className="emp-table-toolbar">
            <div className="emp-search-box">
              <IconSearch size={15} />
              <input
                type="search"
                placeholder={selectedBrand ? `Search ASINs inside ${selectedBrand}…` : 'Search brand name…'}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <div className="lib-controls">
              {(selectedBrand || tab === 'oos') && categoryOptions.length > 0 && (
                <CustomSelect
                  value={categoryFilter}
                  onChange={setCategoryFilter}
                  ariaLabel="Filter by category"
                  options={[
                    { value: 'all', label: 'All Categories' },
                    ...categoryOptions.map(c => ({ value: c, label: c })),
                  ]}
                />
              )}
              {(selectedBrand || tab === 'oos') && (
                <CustomSelect
                  value={fulfillFilter}
                  onChange={setFulfillFilter}
                  ariaLabel="Filter by fulfillment"
                  options={[
                    { value: 'all', label: 'All Fulfillment' },
                    { value: 'FBA', label: 'FBA' },
                    { value: 'Easy Ship', label: 'Easy Ship' },
                    { value: 'Self Ship', label: 'Self Ship' },
                  ]}
                />
              )}
              {(selectedBrand || tab === 'oos') && tab === 'tracker' && (
                <CustomSelect
                  value={stockFilter}
                  onChange={setStockFilter}
                  ariaLabel="Filter by stock status"
                  options={[
                    { value: 'all', label: 'All Stock Status' },
                    { value: 'in_stock', label: 'In Stock (Buy Box)' },
                    { value: 'out_of_stock', label: 'Out of Stock / Alert' },
                  ]}
                />
              )}
              {tab === 'tracker' && !selectedBrand && (
                <>
                  <button
                    type="button"
                    className={`chip${stockFilter === 'all' ? ' active' : ''}`}
                    onClick={() => setStockFilter('all')}
                  >
                    All Brands <span className="chip-count">{brandGroups.length}</span>
                  </button>
                  <button
                    type="button"
                    className={`chip${stockFilter === 'out_of_stock' ? ' active' : ''}`}
                    onClick={() => setStockFilter(s => (s === 'out_of_stock' ? 'all' : 'out_of_stock'))}
                  >
                    Brand Alerts <span className="chip-count">{brandGroups.filter(b => b.oosCount > 0).length}</span>
                  </button>
                  <CustomSelect
                    value={brandSort}
                    onChange={setBrandSort}
                    ariaLabel="Sort brands"
                    options={[
                      { value: 'name', label: 'Sort: Brand A–Z' },
                      { value: 'most', label: 'Sort: Most ASINs' },
                      { value: 'alerts', label: 'Sort: Alerts First' },
                    ]}
                  />
                </>
              )}
              {(search || categoryFilter !== 'all' || fulfillFilter !== 'all' || stockFilter !== 'all') && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setSearch('');
                    setCategoryFilter('all');
                    setFulfillFilter('all');
                    setStockFilter('all');
                  }}
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="panel" style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
              Loading Amazon.in brands…
            </div>
          ) : tab === 'tracker' && !selectedBrand ? (() => {
            const qBrand = search.trim().toLowerCase();
            const matchingBrands = brandGroups
              .filter(b => {
                if (stockFilter === 'out_of_stock' && b.oosCount === 0) return false;
                if (!qBrand) return true;
                return b.name.toLowerCase().includes(qBrand);
              })
              .sort((a, b) => {
                if (brandSort === 'most') return b.total - a.total || a.name.localeCompare(b.name);
                if (brandSort === 'alerts') return b.oosCount - a.oosCount || a.name.localeCompare(b.name);
                return a.name.localeCompare(b.name);
              });
            return matchingBrands.length === 0 ? (
              <div className="empty-state">
                <h3>No matching brands</h3>
                <p>Clear filters or save a product from the Amazon.in Chrome Extension to add its brand card.</p>
              </div>
            ) : (
              <div className="amz-brand-grid">
                {matchingBrands.map(brand => {
                  const logoSrc = brandLogos[brand.key];
                  const canDeleteBrand = isAdmin || (brand.items || []).some(p => canModify(p));
                  return (
                    <article
                      key={brand.key}
                      className="amz-brand-card"
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setSelectedBrand(brand.name);
                        setSelectedIds([]);
                        setSearch('');
                        setStockFilter('all');
                        setFulfillFilter('all');
                        setCategoryFilter('all');
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedBrand(brand.name);
                          setSelectedIds([]);
                          setSearch('');
                          setStockFilter('all');
                          setFulfillFilter('all');
                          setCategoryFilter('all');
                        }
                      }}
                    >
                      <div className="amz-brand-card-top">
                        <span className="amz-brand-badge">
                          <span className="amz-brand-badge-dot" aria-hidden="true" />
                          Amazon.in
                        </span>
                        <div className="amz-brand-card-actions" onClick={e => e.stopPropagation()}>
                          <label
                            className="amz-logo-upload-btn"
                            title={logoSrc ? 'Change brand logo' : 'Upload brand logo'}
                          >
                            <IconUpload size={11} />
                            <span>{logoSrc ? 'Change' : 'Logo'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              hidden
                              onChange={e => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                if (f) handleBrandLogoUpload(brand.name, f);
                              }}
                            />
                          </label>
                          {canDeleteBrand && (
                            <button
                              type="button"
                              className="amz-brand-del-btn"
                              title={`Delete brand ${brand.name}`}
                              aria-label={`Delete brand ${brand.name}`}
                              onClick={e => {
                                e.stopPropagation();
                                setConfirmDelBrand(brand);
                              }}
                            >
                              <IconTrash size={13} />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="amz-brand-stage">
                        <div className="amz-brand-crest">
                          <div className="amz-brand-logo-box">
                            {logoSrc ? (
                              <img src={logoSrc} alt={brand.name} className="amz-brand-logo-img" />
                            ) : (
                              <span className="amz-brand-avatar">{brand.name.slice(0, 2).toUpperCase()}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="amz-brand-meta">
                        <h3 title={brand.name}>{brand.name}</h3>
                        <span className="amz-brand-sub">Brand Workspace</span>
                      </div>

                      <div className="amz-brand-cta">
                        <span>Open Brand</span>
                        <span className="amz-brand-arrow-pill" aria-hidden="true">&rarr;</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            );
          })() : filtered.length === 0 ? (
            <div className="empty-state">
              <h3>{tab === 'oos' ? 'No Out of Stock products' : 'No client ASINs tracked yet'}</h3>
              <p>
                {tab === 'oos'
                  ? 'All tracked ASINs currently have an active Buy Box. Any product synced from Amazon.in without a Buy Box automatically appears here.'
                  : 'Click Add Client ASIN to track a product’s MRP, SP, BSR, and Listing Quality Score.'}
              </p>
            </div>
          ) : (() => {
            const selectableIds = filtered.filter(p => canModify(p)).map(p => p._id);
            const selectedVisible = selectableIds.filter(id => selectedIds.includes(id));
            const allVisibleSelected = selectableIds.length > 0 && selectedVisible.length === selectableIds.length;
            return (
              <>
                {selectableIds.length > 0 && (
                  <div
                    className="panel"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      flexWrap: 'wrap',
                      padding: '10px 14px',
                      marginBottom: 12,
                      background: selectedIds.length > 0 ? '#F2E9FF' : '#f8fafc',
                      borderColor: selectedIds.length > 0 ? '#9D71E8' : 'var(--border)',
                    }}
                  >
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={() => {
                          if (allVisibleSelected) {
                            setSelectedIds(prev => prev.filter(id => !selectableIds.includes(id)));
                          } else {
                            setSelectedIds(prev => Array.from(new Set([...prev, ...selectableIds])));
                          }
                        }}
                        style={{ width: 16, height: 16, accentColor: '#9D71E8', cursor: 'pointer' }}
                      />
                      <span>Select All ({selectableIds.length})</span>
                    </label>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {selectedIds.length > 0 ? (
                        <>
                          <span className="badge info" style={{ fontWeight: 700 }}>
                            {selectedIds.length} selected
                          </span>
                          <button type="button" className="btn btn-sm" onClick={() => setSelectedIds([])}>
                            Clear
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => setBulkConfirmOpen(true)}
                          >
                            <IconTrash size={13} />
                            Delete Selected ({selectedIds.length})
                          </button>
                        </>
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          Select cards to remove multiple ASINs at once
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div className="amz-grid">
                  {filtered.map(p => {
                    const prof = computeProfit(p);
                    const lqs = computeLqs(p);
                    const est = estimateMonthlyFromBsr(p.bsr);
                    const editable = canModify(p);
                    const isSelected = selectedIds.includes(p._id);
                    const oos = isProductOutOfStock(p);
                    const noBuyBoxOnly = !oos && p.hasBuyBox === false;
                    return (
                      <article
                        key={p._id}
                        className="panel amz-card"
                        style={
                          isSelected
                            ? { borderColor: '#9D71E8', boxShadow: '0 0 0 2px rgba(157, 113, 232, 0.25)', background: 'linear-gradient(180deg, #faf6ff 0%, #ffffff 100%)' }
                            : (oos ? { borderColor: '#fca5a5', background: 'linear-gradient(180deg, #fffafa 0%, #ffffff 100%)' } : undefined)
                        }
                      >
                        <div className="amz-card-top">
                          <div style={{ display: 'flex', gap: 7, alignItems: 'center', minWidth: 0 }}>
                            {editable && (
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelectOne(p._id)}
                                aria-label={`Select ${p.asin}`}
                                title="Select ASIN"
                                style={{ width: 16, height: 16, accentColor: '#9D71E8', cursor: 'pointer', flexShrink: 0 }}
                              />
                            )}
                            <button
                              type="button"
                              className={`amz-brand-btn${brandFilter === p.brandName ? ' is-active' : ''}`}
                              onClick={() => setBrandFilter(brandFilter === p.brandName ? 'all' : p.brandName)}
                              title={brandFilter === p.brandName ? `Showing ${p.brandName} · Click to show all brands` : `Filter Seller Hub by ${p.brandName}`}
                            >
                              <span className="amz-brand-dot">{(p.brandName || 'B').slice(0, 1).toUpperCase()}</span>
                              <span>{p.brandName}</span>
                            </button>
                          </div>
                          <span className={`badge ${lqs.tier.cls}`} style={{ flexShrink: 0 }}>LQS {lqs.score}/100</span>
                        </div>

                        <div className="amz-card-tags">
                          <a
                            href={`https://www.amazon.in/dp/${p.asin}`}
                            target="_blank"
                            rel="noreferrer"
                            className="badge amz-asin-pill"
                            title="Open on Amazon.in"
                          >
                            {p.asin} ↗
                          </a>
                          <span className="badge info">{p.fulfillment}</span>
                          {(p.isBestSeller || Boolean(p.bestSellerBadge) || p.bsr === 1 || p.bsrSubRank === 1) && (
                            <span
                              className="badge amz-bestseller-pill"
                              title={p.bestSellerBadge || '#1 Best Seller'}
                            >
                              {p.bestSellerBadge || `#1 Best Seller${p.bsrSubCategory ? ` in ${p.bsrSubCategory}` : (p.bsrCategory ? ` in ${p.bsrCategory}` : '')}`}
                            </span>
                          )}
                          {oos && (
                            <span className="badge" style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', fontWeight: 700 }}>
                              Out of Stock · No Buy Box
                            </span>
                          )}
                          {noBuyBoxOnly && (
                            <span className="badge" style={{ background: '#fffbeb', color: '#b45309', border: '1px solid #fde68a', fontWeight: 700 }}>
                              No Buy Box
                            </span>
                          )}
                        </div>

                    <div className="amz-card-prod">
                      {p.imageUrl ? (
                        <img
                          src={p.imageUrl}
                          alt={p.title}
                          className="amz-card-thumb"
                          loading="lazy"
                          onError={e => { e.currentTarget.style.display = 'none'; }}
                        />
                      ) : (
                        <div className="amz-card-thumb amz-card-thumb-empty" aria-hidden="true">
                          {(p.brandName || p.asin || 'A').slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div style={{ minWidth: 0, display: 'grid', gap: 4 }}>
                        <h3 className="amz-card-title">{p.title}</h3>
                        <div className="amz-card-sub">
                          <span style={{ fontWeight: 600 }}>{p.category}</span>
                        </div>
                      </div>
                    </div>

                    <div className="amz-highlight-row">
                      <div className="amz-hl-pill rank">
                        <span className="amz-hl-lbl">BSR RANK</span>
                        <div className="amz-hl-val">
                          <strong>{p.bsr > 0 ? `#${p.bsr.toLocaleString('en-IN')}` : '—'}</strong>
                          <span className="amz-hl-sub">
                            {p.bsr > 0
                              ? (p.bsrSubRank > 0 && p.bsrSubCategory
                                ? `#${Number(p.bsrSubRank).toLocaleString('en-IN')} ${p.bsrSubCategory}`
                                : (p.bsrCategory || p.category || est.label))
                              : 'Not listed'}
                          </span>
                        </div>
                      </div>

                      <div className={`amz-hl-pill review${Number(p.rating) > 0 && Number(p.rating) < 3.5 ? ' is-poor' : ''}`}>
                        <span className="amz-hl-lbl">CURRENT RATING</span>
                        <div className="amz-hl-val">
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <strong>{Number(p.rating) > 0 ? Number(p.rating).toFixed(1) : '0.0'}</strong>
                            <span style={{ color: Number(p.rating) > 0 && Number(p.rating) < 3.5 ? '#dc2626' : '#f59e0b', fontSize: 13, letterSpacing: '1px' }}>
                              {'★'.repeat(Math.round(Number(p.rating) || 0))}{'☆'.repeat(Math.max(0, 5 - Math.round(Number(p.rating) || 0)))}
                            </span>
                          </div>
                          <span className="amz-hl-sub">({Number(p.reviewCount || 0).toLocaleString('en-IN')} ratings)</span>
                        </div>
                      </div>
                    </div>

                    <div className="amz-metrics-row" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                      <div>
                        <small>MRP</small>
                        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          {p.mrp > 0 ? (
                            <>
                              <span>{fmtInr(p.mrp)}</span>
                              {p.mrp > prof.price && prof.price > 0 && (
                                <span style={{ fontSize: 11, color: '#047857', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 999, padding: '1px 7px', fontWeight: 700 }}>
                                  -{Math.round(((p.mrp - prof.price) / p.mrp) * 100)}% OFF
                                </span>
                              )}
                            </>
                          ) : '—'}
                        </strong>
                      </div>
                      <div>
                        <small>SP (Selling Price)</small>
                        <strong>
                          {oos && !prof.price ? (
                            <span style={{ color: '#b91c1c' }}>Out of Stock</span>
                          ) : (
                            fmtInr(prof.price)
                          )}
                        </strong>
                      </div>
                    </div>

                    <div className="amz-lqs-bar-wrap">
                      <div className="amz-lqs-bar-head">
                        <span>Listing Quality</span>
                        <strong>{lqs.score}/100 · {lqs.tier.label}</strong>
                      </div>
                      <div className="mtg-progress-track">
                        <div className="mtg-progress-fill" style={{ width: `${lqs.score}%`, background: 'linear-gradient(90deg, #9D71E8 0%, #10b981 100%)' }} />
                      </div>
                    </div>

                    {(() => {
                      const adsQuick = computeProductAdsModel(p);
                      return (
                        <div
                          className="amz-ads-quick-strip"
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            setAuditModalProduct(p);
                            setAuditModalTab('ads');
                            setModalAdsOpts({
                              targetAcos: p.adsAnalysis?.targetAcos ?? 18,
                              cvrPct: p.adsAnalysis?.cvrPct ?? (Number(p.rating) >= 4.2 ? 12 : 9),
                              goal: 'balanced',
                              matchFilter: 'all',
                            });
                          }}
                          onKeyDown={e => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setAuditModalProduct(p);
                              setAuditModalTab('ads');
                            }
                          }}
                        >
                          <div className="amz-ads-quick-top">
                            <span>Ads Model ({adsQuick.detectedAdTypes.join(' · ')})</span>
                            <strong>Ads Intel &rarr;</strong>
                          </div>
                          <div className="amz-ads-quick-vals">
                            <span>Est. Market CPC: <strong>₹{adsQuick.suggestedBid}</strong></span>
                            <span>Camp. Budget: <strong>₹{adsQuick.estDailyBudget.toLocaleString('en-IN')}/d</strong></span>
                            <span>Kw: <strong>{adsQuick.topKeywords.length}</strong></span>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="amz-card-foot">
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => {
                            setAuditModalProduct(p);
                            setAuditModalTab('overview');
                            setModalAdsOpts({
                              targetAcos: p.adsAnalysis?.targetAcos ?? 18,
                              cvrPct: p.adsAnalysis?.cvrPct ?? (Number(p.rating) >= 4.2 ? 12 : 9),
                              goal: 'balanced',
                              matchFilter: 'all',
                            });
                          }}
                        >
                          Full Audit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            setAuditModalProduct(p);
                            setAuditModalTab('ads');
                            setModalAdsOpts({
                              targetAcos: p.adsAnalysis?.targetAcos ?? 18,
                              cvrPct: p.adsAnalysis?.cvrPct ?? (Number(p.rating) >= 4.2 ? 12 : 9),
                              goal: 'balanced',
                              matchFilter: 'all',
                            });
                          }}
                        >
                          Ads Intel
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            setSelectedBrand(p.brandName || null);
                            setCalcTargetId(p._id);
                            setCalcData(normalizeProduct(p));
                            setTab('profit');
                          }}
                        >
                          <IconTrendingUp size={13} />
                          Profit Calc
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            setSelectedBrand(p.brandName || null);
                            setLqsTargetId(p._id);
                            setLqsData(normalizeProduct(p));
                            setTab('lqs');
                          }}
                        >
                          Audit SEO
                        </button>
                      </div>
                      {editable && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" className="btn btn-sm" onClick={() => openEdit(p)} title="Edit ASIN">
                            <IconEdit size={13} />
                          </button>
                          <button type="button" className="btn btn-sm btn-danger" onClick={() => setConfirmDel(p)} title="Delete ASIN">
                            <IconTrash size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
              </>
            );
          })()}
        </>
      )}

      {tab === 'profit' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="amz-split">
            <div className="panel" style={{ padding: 20, display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <h2 style={{ fontSize: 17, margin: 0 }}>Amazon.in Settlement &amp; Profit Calculator</h2>
                  <p className="page-subtitle" style={{ margin: '2px 0 0', fontSize: 12 }}>
                    Calculate personal custom SKUs or any fetched ASIN using your exact Settlement Sheet formula.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-sm${!calcTargetId ? ' btn-brand' : ''}`}
                    onClick={() => {
                      setCalcTargetId('');
                      setCalcData(makeCustomProductCalc());
                    }}
                  >
                    + Personal Custom Product
                  </button>
                  {products.length > 0 && (
                    <select
                      className="audit-limit-select"
                      value={calcTargetId}
                      onChange={e => {
                        const val = e.target.value;
                        setCalcTargetId(val);
                        if (!val) {
                          setCalcData(makeCustomProductCalc());
                        } else {
                          const found = products.find(x => x._id === val);
                          if (found) setCalcData(normalizeProduct(found));
                        }
                      }}
                    >
                      <option value="">Personal Custom Product…</option>
                      {products.map(p => (
                        <option key={p._id} value={p._id}>{p.brandName} · {p.asin} (SP ₹{p.sellingPrice || 0})</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label>Product Name / SKU Label</label>
                  <input
                    value={calcData.title || ''}
                    placeholder="e.g. Almond Crisp Cookies"
                    onChange={e => setCalcData(d => ({ ...d, title: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label>MRP (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={calcData.mrp || 0}
                    onChange={e => setCalcData(d => ({ ...d, mrp: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label>Selling Price / SP (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={calcData.sellingPrice}
                    onChange={e => {
                      const sp = e.target.value;
                      setCalcData(d => ({
                        ...d,
                        sellingPrice: sp,
                        miscFee: getAmazonInClosingFee(sp, d.fulfillment) + getAmazonInPickPackFee(d.fulfillment, d.weightSlab || '500g'),
                      }));
                    }}
                  />
                </div>
                <div className="field">
                  <label>Product Yield / COGS (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={calcData.cogs}
                    onChange={e => setCalcData(d => ({ ...d, cogs: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label>Category Preset (Above ₹1,000)</label>
                  <select
                    value={calcData.category}
                    onChange={e => {
                      const preset = CATEGORY_PRESETS.find(c => c.name === e.target.value);
                      setCalcData(d => ({
                        ...d,
                        category: e.target.value,
                        referralPct: preset ? preset.referralPct : d.referralPct,
                        zeroRefUnder1k: preset ? preset.zeroUnder1k : d.zeroRefUnder1k,
                      }));
                    }}
                  >
                    {CATEGORY_PRESETS.map(c => (
                      <option key={c.name} value={c.name}>
                        {c.name} ({c.zeroUnder1k ? `0% ≤₹1k · ${c.referralPct}% >₹1k` : `${c.referralPct}% flat`})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Fulfillment Type</label>
                  <select
                    value={calcData.fulfillment}
                    onChange={e => {
                      const nextFul = e.target.value;
                      setCalcData(d => {
                        const w = d.weightSlab || '500g';
                        const z = d.shippingZone || 'National';
                        return {
                          ...d,
                          fulfillment: nextFul,
                          shippingFee: getAmazonInShippingFee(nextFul, w, z),
                          miscFee: getAmazonInClosingFee(d.sellingPrice, nextFul) + getAmazonInPickPackFee(nextFul, w),
                        };
                      });
                    }}
                  >
                    <option value="Easy Ship">Amazon Easy Ship</option>
                    <option value="FBA">Amazon FBA</option>
                    <option value="Self Ship">Self Ship</option>
                  </select>
                </div>
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label>Weight Slab</label>
                  <select
                    value={calcData.weightSlab || '500g'}
                    onChange={e => {
                      const w = e.target.value;
                      setCalcData(d => ({
                        ...d,
                        weightSlab: w,
                        shippingFee: getAmazonInShippingFee(d.fulfillment, w, d.shippingZone || 'National'),
                        miscFee: getAmazonInClosingFee(d.sellingPrice, d.fulfillment) + getAmazonInPickPackFee(d.fulfillment, w),
                      }));
                    }}
                  >
                    <option value="500g">Up to 500g</option>
                    <option value="1kg">501g – 1kg</option>
                    <option value="2kg">1kg – 2kg</option>
                    <option value="5kg">2kg – 5kg</option>
                  </select>
                </div>
                <div className="field">
                  <label>Shipping Zone (National Default ₹65/₹80)</label>
                  <select
                    value={calcData.shippingZone || 'National'}
                    onChange={e => {
                      const z = e.target.value;
                      setCalcData(d => ({
                        ...d,
                        shippingZone: z,
                        shippingFee: getAmazonInShippingFee(d.fulfillment, d.weightSlab || '500g', z),
                      }));
                    }}
                  >
                    <option value="Local">Local (Intra-city)</option>
                    <option value="Regional">Regional (Same zone)</option>
                    <option value="National">National (Pan-India)</option>
                  </select>
                </div>
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label>Referral Fee % (above ₹1,000)</label>
                  <input type="number" min="0" max="100" step="0.5" value={calcData.referralPct} onChange={e => setCalcData(d => ({ ...d, referralPct: e.target.value }))} />
                </div>
                <div className="field">
                  <label>Shipping Fee (₹)</label>
                  <input type="number" min="0" value={calcData.shippingFee} onChange={e => setCalcData(d => ({ ...d, shippingFee: e.target.value }))} />
                </div>
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label>Closing Fee (₹)</label>
                  <input type="number" min="0" value={calcData.miscFee} onChange={e => setCalcData(d => ({ ...d, miscFee: e.target.value }))} />
                </div>
                <div className="field">
                  <label>Advertisement (% of SP)</label>
                  <input type="number" min="0" max="100" step="0.5" value={calcData.adPct ?? 5} onChange={e => setCalcData(d => ({ ...d, adPct: e.target.value }))} />
                </div>
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label>Product GST in SP (optional ITC/incl. %)</label>
                  <select value={calcData.gstPct} onChange={e => setCalcData(d => ({ ...d, gstPct: Number(e.target.value) }))}>
                    <option value={0}>0% (Yield includes GST / Net Settlement mode)</option>
                    <option value={5}>5% GST</option>
                    <option value={12}>12% GST</option>
                    <option value={18}>18% GST</option>
                    <option value={28}>28% GST</option>
                  </select>
                </div>
                <div className="field" style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={() => setCalcData(d => {
                      const w = d.weightSlab || '500g';
                      const z = d.shippingZone || 'National';
                      return {
                        ...d,
                        shippingFee: z === 'National' && w === '500g' && d.fulfillment === 'Easy Ship' ? 65 : getAmazonInShippingFee(d.fulfillment, w, z),
                        miscFee: getAmazonInClosingFee(d.sellingPrice, d.fulfillment) + getAmazonInPickPackFee(d.fulfillment, w),
                      };
                    })}
                  >
                    ↻ Sync Slabs
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', padding: '8px 10px', background: '#F2E9FF', border: '1px solid #D1B8FF', borderRadius: 9 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 600, color: '#3b0764', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={!!calcData.zeroRefUnder1k}
                    onChange={e => setCalcData(d => ({ ...d, zeroRefUnder1k: e.target.checked }))}
                    style={{ width: 15, height: 15, accentColor: '#7c3aed' }}
                  />
                  0.00% Referral Fee for SP ≤ ₹1,000 (sell.amazon.in slab)
                </label>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-brand"
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => {
                    const row = {
                      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      source: calcTargetId ? (calcData.asin || 'ASIN') : 'Custom',
                      title: (calcData.title || '').trim() || (calcTargetId ? calcData.asin : 'Custom Product'),
                      cogs: Number(calcData.cogs) || 0,
                      mrp: Number(calcData.mrp) || Number(calcData.sellingPrice) || 0,
                      sellingPrice: Number(calcData.sellingPrice) || 0,
                      referralPct: Number(calcData.referralPct) || 0,
                      zeroRefUnder1k: !!calcData.zeroRefUnder1k,
                      miscFee: Number(calcData.miscFee) || 0,
                      shippingFee: Number(calcData.shippingFee) || 0,
                      adPct: Number(calcData.adPct ?? 5) || 0,
                      gstPct: Number(calcData.gstPct) || 0,
                    };
                    setSettlementRows(prev => [...prev, row]);
                    toast?.success(`Added "${row.title}" to Settlement Sheet.`);
                  }}
                >
                  + Add to Settlement Sheet
                </button>
                {calcTargetId && (
                  <button type="button" className="btn btn-primary" onClick={saveCalcToAsin} disabled={calcSaving}>
                    {calcSaving ? 'Saving…' : 'Save Pricing to ASIN'}
                  </button>
                )}
              </div>
            </div>

            <div className="panel amz-calc-result">
              <div className="amz-profit-hero">
                <div>
                  <div className="stat-label">Net Settlement (After Ads)</div>
                  <div className="amz-profit-big" style={{ color: liveCalc.netSettlement >= liveCalc.cogs ? '#047857' : '#b91c1c' }}>
                    {fmtInr(liveCalc.netSettlement)}
                  </div>
                </div>
                <span className={`badge ${liveCalc.netProfit >= 0 ? 'completed' : 'missed'}`}>
                  {liveCalc.netProfit >= 0 ? `+${fmtInr(liveCalc.netProfit)} vs Yield` : `${fmtInr(liveCalc.netProfit)} vs Yield`}
                </span>
              </div>

              <div className="amz-kpi-mini">
                <div>
                  <span>Bank Settlement</span>
                  <strong>{fmtInr(liveCalc.amazonSettlement)}</strong>
                </div>
                <div>
                  <span>Profit Margin</span>
                  <strong>{liveCalc.marginPct}%</strong>
                </div>
                <div>
                  <span>Min SP for Yield</span>
                  <strong>{liveCalc.suggestedSp ? fmtInr(liveCalc.suggestedSp) : '—'}</strong>
                </div>
              </div>

              <div className="amz-breakdown">
                <div className="amz-bd-row"><span>MRP / Selling Price</span><strong>{fmtInr(calcData.mrp || liveCalc.price)} / {fmtInr(liveCalc.price)}</strong></div>
                <div className="amz-bd-row"><span>− Referral Fee ({liveCalc.effectiveRefPct}%)</span><span>{fmtInr(liveCalc.referralFee)}</span></div>
                <div className="amz-bd-row"><span>− Closing Fee</span><span>{fmtInr(liveCalc.misc)}</span></div>
                <div className="amz-bd-row"><span>− Shipping ({calcData.shippingZone || 'National'})</span><span>{fmtInr(liveCalc.shipping)}</span></div>
                <div className="amz-bd-row"><span>= Total Charges</span><strong>{fmtInr(liveCalc.amazonFeesExclGst)}</strong></div>
                <div className="amz-bd-row"><span>+ 18% GST on Total Charges</span><span>{fmtInr(liveCalc.feeGst)}</span></div>
                <div className="amz-bd-row"><span>= Total Amazon Fee</span><strong>{fmtInr(liveCalc.totalAmazonFee)}</strong></div>
                <div className="amz-bd-row" style={{ borderTop: '1px dashed var(--border)', paddingTop: 7, fontWeight: 700, color: '#0f172a' }}>
                  <span>= Bank Settlement (inc GST)</span>
                  <strong>{fmtInr(liveCalc.amazonSettlement)}</strong>
                </div>
                <div className="amz-bd-row"><span>− Advertisement ({liveCalc.adPct}%)</span><span>{fmtInr(liveCalc.adFee)}</span></div>
                <div className="amz-bd-row" style={{ fontWeight: 700, color: '#3b0764' }}>
                  <span>= Net Settlement</span>
                  <strong>{fmtInr(liveCalc.netSettlement)}</strong>
                </div>
                <div className="amz-bd-row"><span>− Product Yield / COGS</span><span>{fmtInr(liveCalc.cogs)}</span></div>
                {liveCalc.gstAmount > 0 && (
                  <div className="amz-bd-row"><span>− Product GST ({calcData.gstPct}%)</span><span>{fmtInr(liveCalc.gstAmount)}</span></div>
                )}
                <div className="amz-bd-row total">
                  <span>= Profit Over Yield</span>
                  <strong style={{ color: liveCalc.netProfit >= 0 ? '#047857' : '#b91c1c' }}>{fmtInr(liveCalc.netProfit)}</strong>
                </div>
              </div>

              {calcData.zeroRefUnder1k && liveCalc.price > 1000 && liveCalc.price <= 1180 && (
                <div style={{ marginTop: 10, padding: '8px 10px', borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', fontSize: 12, lineHeight: 1.45 }}>
                  <strong>₹1,000 Threshold Tip (sell.amazon.in):</strong> Because SP is {fmtInr(liveCalc.price)}, Amazon charges{' '}
                  <strong>{liveCalc.effectiveRefPct}% Referral Fee ({fmtInr(liveCalc.referralFee)})</strong> + 18% GST. Setting SP to{' '}
                  <strong>₹999</strong> drops Referral Fee to <strong>₹0</strong>.
                </div>
              )}
            </div>
          </div>

          {/* Multi-SKU Settlement Sheet Price List Table */}
          <div className="panel" style={{ padding: 18, display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16 }}>Settlement Sheet · Custom &amp; Fetched Products ({settlementRows.length})</h3>
                <p className="page-subtitle" style={{ margin: '2px 0 0', fontSize: 12 }}>
                  Edit Yield, MRP, or Selling Price directly in the sheet, or load all fetched Seller Hub ASINs to compare settlements.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {products.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      const added = products.map(p => ({
                        id: `${p._id}-${Date.now()}`,
                        source: p.asin,
                        title: p.title,
                        cogs: Number(p.cogs) || 0,
                        mrp: Number(p.mrp) || Number(p.sellingPrice) || 0,
                        sellingPrice: Number(p.sellingPrice) || 0,
                        referralPct: Number(p.referralPct) || 9,
                        zeroRefUnder1k: true,
                        miscFee: getAmazonInClosingFee(p.sellingPrice, p.fulfillment),
                        shippingFee: Number(p.shippingFee) || 65,
                        adPct: 5,
                        gstPct: 0,
                      }));
                      setSettlementRows(added);
                      toast?.success(`Loaded ${added.length} fetched ASINs into Settlement Sheet.`);
                    }}
                  >
                    Load All Fetched ASINs ({products.length})
                  </button>
                )}
                {settlementRows.length > 0 && (
                  <>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => {
                        exportSettlementWorkbook({ rows: settlementRows, computeProfit });
                        toast?.success('Downloaded formatted Excel Settlement Sheet (.xlsx)!');
                      }}
                    >
                      <IconDownload size={14} />
                      Export Sheet (.xlsx)
                    </button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => setSettlementRows([])}>
                      Clear Sheet
                    </button>
                  </>
                )}
              </div>
            </div>

            {settlementRows.length === 0 ? (
              <div className="empty-state" style={{ padding: 24 }}>
                <h3>No products in your Settlement Sheet yet</h3>
                <p>Enter a custom product above or select a fetched ASIN and click <strong>+ Add to Settlement Sheet</strong>, or click <strong>Load All Fetched ASINs</strong>.</p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 10 }}>
                <table className="emp-table" style={{ width: '100%', fontSize: 12, whiteSpace: 'nowrap' }}>
                  <thead>
                    <tr>
                      <th>S.No</th>
                      <th>Products</th>
                      <th>Source</th>
                      <th>Product Yield</th>
                      <th>MRP</th>
                      <th>Selling Price</th>
                      <th>Referral Fee</th>
                      <th>Closing</th>
                      <th>Shipping</th>
                      <th>Total Charges</th>
                      <th>18% GST</th>
                      <th>Total Fee</th>
                      <th>Bank Settlement</th>
                      <th>Ads (%)</th>
                      <th>Net Settlement</th>
                      <th>vs Yield</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {settlementRows.map((row, idx) => {
                      const c = computeProfit(row);
                      const updateRow = (k, v) => {
                        setSettlementRows(prev => prev.map(r => (r.id === row.id ? { ...r, [k]: v } : r)));
                      };
                      return (
                        <tr key={row.id}>
                          <td>{idx + 1}</td>
                          <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}><strong>{row.title}</strong></td>
                          <td><span className="badge info">{row.source}</span></td>
                          <td>
                            <input type="number" min="0" value={row.cogs} onChange={e => updateRow('cogs', Number(e.target.value) || 0)} style={{ width: 68, padding: '3px 6px', border: '1px solid var(--border)', borderRadius: 6 }} />
                          </td>
                          <td>
                            <input type="number" min="0" value={row.mrp} onChange={e => updateRow('mrp', Number(e.target.value) || 0)} style={{ width: 68, padding: '3px 6px', border: '1px solid var(--border)', borderRadius: 6 }} />
                          </td>
                          <td>
                            <input type="number" min="0" value={row.sellingPrice} onChange={e => updateRow('sellingPrice', Number(e.target.value) || 0)} style={{ width: 72, padding: '3px 6px', border: '1px solid var(--border)', borderRadius: 6, fontWeight: 700 }} />
                          </td>
                          <td>{fmtInr(c.referralFee)}</td>
                          <td>{fmtInr(c.misc)}</td>
                          <td>{fmtInr(c.shipping)}</td>
                          <td>{fmtInr(c.amazonFeesExclGst)}</td>
                          <td>{fmtInr(c.feeGst)}</td>
                          <td><strong>{fmtInr(c.totalAmazonFee)}</strong></td>
                          <td><strong style={{ color: '#0f172a' }}>{fmtInr(c.amazonSettlement)}</strong></td>
                          <td>{fmtInr(c.adFee)} ({c.adPct}%)</td>
                          <td><strong style={{ color: c.netSettlement >= c.cogs ? '#047857' : '#b91c1c' }}>{fmtInr(c.netSettlement)}</strong></td>
                          <td>
                            <span className={`badge ${c.netProfit >= 0 ? 'completed' : 'missed'}`}>
                              {c.netProfit >= 0 ? `+${fmtInr(c.netProfit)}` : fmtInr(c.netProfit)}
                            </span>
                          </td>
                          <td>
                            <button type="button" className="btn btn-sm btn-danger" onClick={() => setSettlementRows(prev => prev.filter(r => r.id !== row.id))} title="Remove row">
                              <IconX size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'lqs' && (
        <div className="amz-split">
          <div className="panel" style={{ padding: 20, display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: 17 }}>Listing SEO &amp; Content Editor</h2>
              {products.length > 0 && (
                <select
                  className="audit-limit-select"
                  value={lqsTargetId}
                  onChange={e => {
                    const found = products.find(x => x._id === e.target.value);
                    setLqsTargetId(e.target.value);
                    if (found) setLqsData(normalizeProduct(found));
                  }}
                >
                  <option value="">Custom listing audit</option>
                  {products.map(p => (
                    <option key={p._id} value={p._id}>{p.brandName} · {p.asin}</option>
                  ))}
                </select>
              )}
            </div>

            <div className="field">
              <label>Product Title ({(lqsData.title || '').length} chars — aim 100–200)</label>
              <input value={lqsData.title} onChange={e => setLqsData(d => ({ ...d, title: e.target.value }))} placeholder="Paste Amazon.in product title…" />
            </div>

            <div className="form-row-2">
              <div className="field">
                <label>Image Count (7+ best)</label>
                <input type="number" min="0" max="20" value={lqsData.imageCount} onChange={e => setLqsData(d => ({ ...d, imageCount: e.target.value }))} />
              </div>
              <div className="field">
                <label>A+ / EBC Content</label>
                <select value={lqsData.hasAPlus ? 'yes' : 'no'} onChange={e => setLqsData(d => ({ ...d, hasAPlus: e.target.value === 'yes' }))}>
                  <option value="yes">Yes — A+ Content Active</option>
                  <option value="no">No — Plain Description Only</option>
                </select>
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label>Rating (out of 5)</label>
                <input type="number" min="0" max="5" step="0.1" value={lqsData.rating} onChange={e => setLqsData(d => ({ ...d, rating: e.target.value }))} />
              </div>
              <div className="field">
                <label>Total Reviews</label>
                <input type="number" min="0" value={lqsData.reviewCount} onChange={e => setLqsData(d => ({ ...d, reviewCount: e.target.value }))} />
              </div>
            </div>

            <div className="field">
              <label>5 Bullet Points (Key Features)</label>
              <div style={{ display: 'grid', gap: 6 }}>
                {(lqsData.bullets || ['', '', '', '', '']).map((b, bi) => (
                  <input
                    key={bi}
                    placeholder={`Bullet ${bi + 1} (aim for 80+ chars with keywords)`}
                    value={b}
                    onChange={e => {
                      const next = [...(lqsData.bullets || ['', '', '', '', ''])];
                      next[bi] = e.target.value;
                      setLqsData(d => ({ ...d, bullets: next }));
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="field">
              <label>Product Description ({(lqsData.description || '').length} chars)</label>
              <textarea rows={3} value={lqsData.description} onChange={e => setLqsData(d => ({ ...d, description: e.target.value }))} placeholder="Paste description or A+ copy…" />
            </div>

            {lqsTargetId && (
              <button type="button" className="btn btn-primary" onClick={saveLqsToAsin} disabled={lqsSaving}>
                {lqsSaving ? 'Saving…' : 'Save SEO Audit to Selected ASIN'}
              </button>
            )}
          </div>

          <div className="panel" style={{ padding: 20, display: 'grid', gap: 16, alignContent: 'start' }}>
            <div className="amz-lqs-score-box">
              <div>
                <div className="stat-label">Listing Quality Score (LQS)</div>
                <div className="amz-lqs-big">{liveLqs.score}<span>/100</span></div>
              </div>
              <span className={`badge ${liveLqs.tier.cls}`}>{liveLqs.tier.label}</span>
            </div>

            <div className="mtg-progress-track" style={{ height: 8 }}>
              <div className="mtg-progress-fill" style={{ width: `${liveLqs.score}%` }} />
            </div>

            <div className="amz-checklist">
              {liveLqs.checks.map(c => (
                <div key={c.label} className={`amz-check-item ${c.pass ? 'pass' : 'fail'}`}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <IconCheckCircle size={15} />
                    <span>{c.label}</span>
                  </span>
                  <strong>{c.detail}</strong>
                </div>
              ))}
            </div>

            <div className="mtg-builder-box">
              <label>Backend &amp; Target Keywords</label>
              <div className="mtg-builder-row">
                <input
                  placeholder="Add keyword (e.g. stainless steel mixer)…"
                  value={lqsKwInput}
                  onChange={e => setLqsKwInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const clean = lqsKwInput.trim();
                      if (clean && !(lqsData.keywords || []).includes(clean)) {
                        setLqsData(d => ({ ...d, keywords: [...(d.keywords || []), clean] }));
                      }
                      setLqsKwInput('');
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn btn-sm btn-brand"
                  onClick={() => {
                    const clean = lqsKwInput.trim();
                    if (clean && !(lqsData.keywords || []).includes(clean)) {
                      setLqsData(d => ({ ...d, keywords: [...(d.keywords || []), clean] }));
                    }
                    setLqsKwInput('');
                  }}
                >
                  + Add
                </button>
              </div>
              {(lqsData.keywords || []).length > 0 && (
                <>
                  <div className="mtg-draft-items">
                    {lqsData.keywords.map((kw, ki) => (
                      <div key={ki} className="mtg-draft-pill">
                        <span>{kw}</span>
                        <button
                          type="button"
                          onClick={() => setLqsData(d => ({ ...d, keywords: d.keywords.filter((_, i) => i !== ki) }))}
                        >
                          <IconX size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      navigator.clipboard?.writeText(lqsData.keywords.join(' '));
                      toast?.success('Copied all keywords for Seller Central Search Terms.');
                    }}
                  >
                    Copy Search Terms
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'status' && isAdmin && (
        <div className="amz-ext-status-wrap" style={{ display: 'grid', gap: 16 }}>
          <div className="panel amz-ext-health-panel">
            <div className="amz-ext-health-main">
              <div className="amz-ext-diag-eyebrow">
                <span className="amz-live-dot" aria-hidden="true" />
                TEAM EXTENSION TELEMETRY · LIVE 5S SYNC
              </div>
              <h3>Team Extension Activity &amp; Cloud Sync</h3>
              <p className="muted" style={{ fontSize: 13 }}>
                <strong>{extStats.connected}</strong> of <strong>{extStats.total}</strong> employees connected · Latest release{' '}
                <strong>v{latestExtVersion}</strong> (silently pushes to Tampermonkey browsers without re-install)
                {extLastSyncedAt ? ` · Last synced ${extLastSyncedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : ''}
              </p>
              <div className="amz-ext-progress-wrap">
                <div className="progress-track" style={{ height: 7, flex: 1 }}>
                  <div
                    className="progress-fill"
                    style={{ width: `${extStats.total ? Math.round((extStats.connected / extStats.total) * 100) : 0}%` }}
                  />
                </div>
                <span className="amz-ext-progress-pct">
                  {extStats.total ? Math.round((extStats.connected / extStats.total) * 100) : 0}% adopted
                </span>
              </div>
            </div>
            <div className="amz-ext-health-actions">
              <button type="button" className="btn btn-sm" onClick={() => setTab('extension')}>
                <IconPuzzle size={14} />
                Extension Setup
              </button>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => refreshExtensionSync(false)} disabled={extStatusLoading}>
                {extStatusLoading ? 'Syncing…' : '↻ Sync Now'}
              </button>
            </div>
          </div>

          <div className="stat-grid acct-stat-grid" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`stat-card stat-card-btn${extFilter === 'all' ? ' is-active-stat' : ''}`}
              onClick={() => setExtFilter('all')}
            >
              <div className="stat-label">Team Members</div>
              <div className="stat-value">{extStats.total}</div>
            </button>
            <button
              type="button"
              className={`stat-card stat-card-btn${extFilter === 'online' ? ' is-active-stat' : ''}`}
              onClick={() => setExtFilter('online')}
            >
              <div className="stat-label">Live Online (5m)</div>
              <div className="stat-value" style={{ color: '#059669' }}>{extStats.online}</div>
            </button>
            <button
              type="button"
              className={`stat-card stat-card-btn${extFilter === 'today' ? ' is-active-stat' : ''}`}
              onClick={() => setExtFilter('today')}
            >
              <div className="stat-label">Active Today (24h)</div>
              <div className="stat-value" style={{ color: 'var(--brand)' }}>{extStats.today}</div>
            </button>
            <button
              type="button"
              className={`stat-card stat-card-btn${extFilter === 'pending' ? ' is-active-stat' : ''}`}
              onClick={() => setExtFilter('pending')}
            >
              <div className="stat-label">Pending Setup</div>
              <div className="stat-value" style={{ color: extStats.pending > 0 ? '#b45309' : '#059669' }}>{extStats.pending}</div>
            </button>
          </div>

          <div className="emp-table-toolbar">
            <div className="emp-search-box">
              <IconSearch size={15} />
              <input
                type="search"
                placeholder="Search employee name, email, role, or ASIN…"
                value={extSearch}
                onChange={e => setExtSearch(e.target.value)}
              />
            </div>

            <div className="lib-controls" style={{ flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: `All (${extStats.total})` },
                { id: 'online', label: `Online (${extStats.online})` },
                { id: 'today', label: `Today (${extStats.today})` },
                { id: 'connected', label: `Signed In (${extStats.connected})` },
                { id: 'pending', label: `Pending (${extStats.pending})` },
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  className={`btn btn-sm${extFilter === f.id ? ' btn-brand' : ''}`}
                  onClick={() => setExtFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-wrap amz-ext-table-wrap">
              <table className="amz-ext-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Role / Dept</th>
                    <th>Status</th>
                    <th>Version &amp; Sync</th>
                    <th>Last ASIN</th>
                    <th>Activity</th>
                    <th style={{ textAlign: 'right' }}>Last Active</th>
                  </tr>
                </thead>
                <tbody>
                  {extStatusLoading && cleanExtStatus.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>Syncing live employee status…</td></tr>
                  ) : filteredExtStatus.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No employees match this filter.</td></tr>
                  ) : filteredExtStatus.map(emp => {
                    const desig = String(emp.designation || '').trim();
                    const dept = String(emp.department || '').trim();
                    const showSubDept = dept && dept.toLowerCase() !== desig.toLowerCase();
                    const isLatest = emp.version && !emp.outdated && emp.version === latestExtVersion;
                    const initials = String(emp.name || 'U')
                      .split(/\s+/)
                      .slice(0, 2)
                      .map(w => w[0] || '')
                      .join('')
                      .toUpperCase();
                    return (
                      <tr key={emp.id}>
                        <td data-label="Employee">
                          <div className="amz-emp-cell">
                            <span className={`amz-emp-avatar${emp.onlineNow ? ' is-online' : emp.activeToday ? ' is-today' : ''}`}>
                              {initials}
                            </span>
                            <div style={{ display: 'grid', gap: 2, minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <strong style={{ color: 'var(--navy)' }}>{emp.name}</strong>
                                {emp.role === 'admin' && <span className="badge info" style={{ fontSize: 10, padding: '1px 6px' }}>Admin</span>}
                              </div>
                              <span style={{ fontSize: 12, color: 'var(--text-muted)', wordBreak: 'break-word' }}>{emp.email}</span>
                            </div>
                          </div>
                        </td>
                        <td data-label="Role / Dept">
                          <div style={{ display: 'grid', gap: 4 }}>
                            <span className="amz-role-pill">{desig || dept || 'Team Member'}</span>
                            {showSubDept && <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{dept}</span>}
                          </div>
                        </td>
                        <td data-label="Status">
                          {emp.onlineNow ? (
                            <span className="badge completed amz-live-pill">
                              <span className="amz-live-dot" aria-hidden="true" />
                              Online Now
                            </span>
                          ) : emp.activeToday ? (
                            <span className="badge completed">● Active Today</span>
                          ) : emp.connected ? (
                            <span className="badge info">✓ Signed In</span>
                          ) : (
                            <span className="badge pending">Pending Setup</span>
                          )}
                        </td>
                        <td data-label="Version & Sync">
                          {emp.connected ? (
                            <div style={{ display: 'grid', gap: 3 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span className="amz-ver-pill">{emp.version ? `v${emp.version}` : 'Active'}</span>
                                {isLatest ? (
                                  <span className="badge completed" style={{ fontSize: 10 }}>Latest</span>
                                ) : (emp.outdated || (emp.version && emp.version !== latestExtVersion)) ? (
                                  <span className="badge info" style={{ fontSize: 10 }}>Auto-Syncs Next Load</span>
                                ) : null}
                              </div>
                              <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                                {emp.source === 'userscript' ? 'Cloud Auto-Sync' : emp.source === 'extension' ? 'Chrome Ext (.zip)' : 'Connected'}
                              </span>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>Not installed</span>
                          )}
                        </td>
                        <td data-label="Last ASIN">
                          {emp.lastAsin ? (
                            <a
                              href={`https://www.amazon.in/dp/${emp.lastAsin}`}
                              target="_blank"
                              rel="noreferrer"
                              className="badge amz-asin-pill"
                            >
                              {emp.lastAsin} ↗
                            </a>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>
                        <td data-label="Activity">
                          <div className="amz-activity-chips">
                            <span className="amz-act-chip"><strong>{emp.auditCount}</strong> audits</span>
                            <span className="amz-act-chip"><strong>{emp.savedAsins}</strong> saved</span>
                          </div>
                        </td>
                        <td data-label="Last Active" style={{ textAlign: 'right', whiteSpace: 'nowrap', color: emp.lastSeenAt ? 'var(--text)' : 'var(--text-muted)', fontWeight: emp.lastSeenAt ? 600 : 400 }}>
                          {emp.lastSeenAt ? fmtRelative(emp.lastSeenAt) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'competitor' && (
        <CompetitorAnalysisWorkspace
          products={products}
          selectedBrand={selectedBrand}
          toast={toast}
        />
      )}

      {tab === 'extension' && (
        <div className="amz-ext-page">
          <section className="panel amz-ext-hero">
            <DarkWave />
            <div className="amz-ext-hero-main">
              <div className="amz-ext-badges">
                <span className="amz-ext-pill navy">
                  <IconPuzzle size={13} />
                  Eezylife Extension v{latestExtVersion}
                </span>
                <span className="amz-ext-pill lock">
                  <IconLock size={12} />
                  Company Only · Real-Time Cloud Sync
                </span>
                <span className="amz-ext-pill live">100% Free · Auto-Updating</span>
              </div>
              <h2>Eezylife Amazon.in Seller Audit Extension</h2>
              <p>
                Built exclusively for Eezylife employees and client growth teams — <strong>zero fees required</strong>.
                Install with 1 click using the free auto-updating script (or Chrome extension package), then sign in with your{' '}
                <strong>Eezylife work email &amp; password</strong> right on Amazon.in.
              </p>
              <div className="amz-ext-actions">
                {EXTENSION_STORE_URL ? (
                  <a
                    href={EXTENSION_STORE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary"
                  >
                    <IconExternalLink size={15} />
                    Install from Extension Store (Free)
                  </a>
                ) : (
                  <a
                    href={`/eezylife-amazon.user.js?v=${encodeURIComponent(latestExtVersion)}`}
                    className="btn btn-primary"
                  >
                    <IconDownload size={15} />
                    Install Auto-Sync Script (v{latestExtVersion})
                  </a>
                )}
                {EXTENSION_STORE_URL && (
                  <a href={`/eezylife-amazon.user.js?v=${encodeURIComponent(latestExtVersion)}`} className="btn">
                    <IconDownload size={14} />
                    Install Script (.user.js)
                  </a>
                )}
                <a
                  href="https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo"
                  target="_blank"
                  rel="noreferrer"
                  className="btn amz-ext-ghost-btn"
                >
                  Step 1: Add Tampermonkey (Free)
                  <IconExternalLink size={13} />
                </a>
                <a
                  href={`/eezylife-amazon-extension.zip?v=${encodeURIComponent(latestExtVersion)}`}
                  download="eezylife-amazon-extension.zip"
                  className="btn amz-ext-ghost-btn"
                >
                  <IconDownload size={14} />
                  Download Chrome .zip
                </a>
              </div>
            </div>
          </section>

          {/* Real-Time Connection & Diagnostics Card */}
          <section className="panel amz-ext-diag-card">
            <div className="amz-ext-diag-head">
              <div>
                <div className="amz-ext-diag-eyebrow">
                  <span className="amz-live-dot" aria-hidden="true" />
                  YOUR BROWSER CONNECTION DIAGNOSTICS
                </div>
                <h3>
                  {myExt?.connected
                    ? myExt.outdated
                      ? `Connected on v${myExt.version} — Update to v${latestExtVersion} Recommended`
                      : `Connected & Synced (v${myExt.version || latestExtVersion})`
                    : 'Not Connected Yet — Install & Sign In on Amazon.in'}
                </h3>
                <p className="muted" style={{ fontSize: 13 }}>
                  {myExt?.connected
                    ? `Source: ${myExt.source === 'userscript' ? 'Tampermonkey Auto-Sync' : 'Chrome Extension (.zip)'} · Last heartbeat ${fmtRelative(myExt.lastSeenAt)}`
                    : 'After installing the script or .zip, open any amazon.in product page and sign in once with your Eezylife email.'}
                </p>
              </div>
              <div className="amz-ext-diag-actions">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    const url = `${window.location.origin}/eezylife-amazon.user.js`;
                    navigator.clipboard?.writeText(url);
                    toast?.success('Copied Tampermonkey install link!');
                  }}
                >
                  Copy Install Link
                </button>
                <button type="button" className="btn btn-sm btn-brand" onClick={() => refreshExtensionSync(false)}>
                  ↻ Check Connection
                </button>
              </div>
            </div>

            <div className="amz-ext-diag-grid">
              <div className="amz-ext-diag-metric">
                <span>Installed Version</span>
                <strong>{myExt?.version ? `v${myExt.version}` : 'Not Detected'}</strong>
              </div>
              <div className="amz-ext-diag-metric">
                <span>Latest Release</span>
                <strong>v{latestExtVersion}</strong>
              </div>
              <div className="amz-ext-diag-metric">
                <span>Sync Channel</span>
                <strong>{myExt?.source === 'userscript' ? 'Tampermonkey (Auto)' : myExt?.source === 'extension' ? 'Chrome Ext (.zip)' : '—'}</strong>
              </div>
              <div className="amz-ext-diag-metric">
                <span>Last Heartbeat</span>
                <strong>{myExt?.lastSeenAt ? fmtRelative(myExt.lastSeenAt) : 'Waiting…'}</strong>
              </div>
            </div>
          </section>

          <section className="panel amz-ext-card">
            <div className="amz-ext-feat-head">
              <div>
                <h3>3-Step Free Setup in Chrome / Brave / Edge</h3>
                <p className="amz-ext-card-sub" style={{ marginBottom: 0 }}>
                  Auto-updates whenever Eezylife publishes improvements — zero Chrome Store fees or Developer Mode required:
                </p>
              </div>
              <span className="badge completed">Auto-Sync Enabled</span>
            </div>
            <ol className="amz-ext-steps" style={{ marginTop: 14 }}>
              <li>
                <span className="amz-ext-step-num">1</span>
                <div>
                  <strong>Add Free Tampermonkey (One Time)</strong>
                  <p>
                    Click <strong>Step 1: Add Tampermonkey (Free)</strong> above and click <strong>Add to Chrome</strong>.
                    On Chrome 138+, open <code>chrome://extensions</code> → Tampermonkey → <strong>Details</strong> → turn ON <strong>Allow User Scripts</strong>.
                  </p>
                </div>
              </li>
              <li>
                <span className="amz-ext-step-num">2</span>
                <div>
                  <strong>Click &ldquo;Install Auto-Sync Script (v{latestExtVersion})&rdquo;</strong>
                  <p>
                    Tampermonkey opens a confirmation tab for <code>eezylife-amazon.user.js</code>. Click <strong>Install / Update</strong> to activate live Amazon.in sync across every laptop.
                  </p>
                </div>
              </li>
              <li>
                <span className="amz-ext-step-num">3</span>
                <div>
                  <strong>Sign In Directly on Amazon.in</strong>
                  <p>
                    Open any <code>amazon.in</code> product or search page, click the <strong>Eezylife Extension</strong> pill, and log in with your Eezylife work email &amp; password.
                  </p>
                </div>
              </li>
            </ol>
          </section>

          <section className="panel amz-ext-card">
            <div className="amz-ext-feat-head">
              <div>
                <h3>All Extension Modules &amp; Components</h3>
                <p className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>
                  Every tool runs natively on Amazon.in product &amp; search pages and syncs live to this Seller Hub.
                </p>
              </div>
              <span className="badge info">{EXTENSION_FEATURES.length} Live Modules</span>
            </div>
            <div className="amz-ext-features">
              {EXTENSION_FEATURES.map(feat => (
                <div key={feat.title} className="amz-ext-feat">
                  <span className="amz-ext-feat-tag">{feat.tag}</span>
                  <strong>{feat.title}</strong>
                  <p>{feat.desc}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Add / Edit Client ASIN Modal */}
      {modalOpen && createPortal(
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !saving) setModalOpen(false); }}>
          <form
            className="modal-card modal-structured"
            style={{ maxWidth: 640 }}
            role="dialog"
            aria-modal="true"
            onSubmit={saveAsin}
          >
            <div className="modal-head">
              <div>
                <h2>{editing ? `Edit ASIN · ${editing.asin}` : 'Add Client Amazon.in ASIN'}</h2>
                <p className="page-subtitle">Track client product pricing, BSR, and Seller Central SEO metrics.</p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModalOpen(false)} disabled={saving}>
                <IconX size={16} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'grid', gap: 14 }}>
              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="amz-brand">Client Brand Name *</label>
                  <input
                    id="amz-brand"
                    required
                    placeholder="e.g. Shivaji, Sujata, Pollycool"
                    value={form.brandName}
                    onChange={e => setForm(f => ({ ...f, brandName: e.target.value }))}
                  />
                  {brandSuggestions.length > 0 && (
                    <div className="mtg-quick-chips">
                      {brandSuggestions.slice(0, 6).map(b => (
                        <button key={b} type="button" className={`mtg-mini-chip${form.brandName === b ? ' active' : ''}`} onClick={() => setForm(f => ({ ...f, brandName: b }))}>
                          {b}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="amz-asin">Amazon.in ASIN (10 chars) *</label>
                  <input
                    id="amz-asin"
                    required
                    maxLength={10}
                    placeholder="e.g. B09XYZ1234"
                    value={form.asin}
                    onChange={e => setForm(f => ({ ...f, asin: e.target.value.toUpperCase() }))}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="amz-title">Product Title *</label>
                <input
                  id="amz-title"
                  required
                  placeholder="Full Amazon.in listing title"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                />
              </div>

              <div className="field">
                <label htmlFor="amz-image-url">Product Image URL (auto-filled by Extension)</label>
                <input
                  id="amz-image-url"
                  type="url"
                  placeholder="https://m.media-amazon.com/images/I/..."
                  value={form.imageUrl || ''}
                  onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))}
                />
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label>Category</label>
                  <select
                    value={form.category}
                    onChange={e => {
                      const preset = CATEGORY_PRESETS.find(c => c.name === e.target.value);
                      setForm(f => ({ ...f, category: e.target.value, referralPct: preset ? preset.referralPct : f.referralPct }));
                    }}
                  >
                    {CATEGORY_PRESETS.map(c => (
                      <option key={c.name} value={c.name}>{c.name} ({c.referralPct}% ref)</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Fulfillment</label>
                  <select value={form.fulfillment} onChange={e => setForm(f => ({ ...f, fulfillment: e.target.value }))}>
                    <option value="FBA">FBA</option>
                    <option value="Easy Ship">Easy Ship</option>
                    <option value="Self Ship">Self Ship</option>
                  </select>
                </div>
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label>Selling Price / SP (₹)</label>
                  <input type="number" min="0" value={form.sellingPrice} onChange={e => setForm(f => ({ ...f, sellingPrice: e.target.value }))} />
                </div>
                <div className="field">
                  <label>MRP (₹)</label>
                  <input type="number" min="0" value={form.mrp || 0} onChange={e => setForm(f => ({ ...f, mrp: e.target.value }))} />
                </div>
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label>Stock / Buy Box Status</label>
                  <select
                    value={form.stockStatus || 'in_stock'}
                    onChange={e => setForm(f => ({
                      ...f,
                      stockStatus: e.target.value,
                      hasBuyBox: e.target.value === 'in_stock',
                    }))}
                  >
                    <option value="in_stock">In Stock (Active Buy Box)</option>
                    <option value="out_of_stock">Out of Stock (No Buy Box)</option>
                    <option value="no_buybox">No Buy Box (Suppressed / Other)</option>
                  </select>
                </div>
                <div className="field">
                  <label>Product Cost / COGS (₹)</label>
                  <input type="number" min="0" value={form.cogs} onChange={e => setForm(f => ({ ...f, cogs: e.target.value }))} />
                </div>
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label>BSR Rank</label>
                  <input type="number" min="0" value={form.bsr} onChange={e => setForm(f => ({ ...f, bsr: e.target.value }))} />
                </div>
                <div className="field">
                  <label>Images / A+ Content</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input type="number" min="0" max="20" value={form.imageCount} onChange={e => setForm(f => ({ ...f, imageCount: e.target.value }))} style={{ width: 90 }} />
                    <select value={form.hasAPlus ? 'yes' : 'no'} onChange={e => setForm(f => ({ ...f, hasAPlus: e.target.value === 'yes' }))}>
                      <option value="yes">A+ Active</option>
                      <option value="no">No A+</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="mtg-builder-box">
                <label>Target Keywords</label>
                <div className="mtg-builder-row">
                  <input
                    placeholder="Add keyword & press Enter…"
                    value={kwInput}
                    onChange={e => setKwInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addFormKeyword(); } }}
                  />
                  <button type="button" className="btn btn-sm btn-brand" onClick={addFormKeyword}>+ Add</button>
                </div>
                {(form.keywords || []).length > 0 && (
                  <div className="mtg-draft-items">
                    {form.keywords.map((kw, i) => (
                      <div key={i} className="mtg-draft-pill">
                        <span>{kw}</span>
                        <button type="button" onClick={() => setForm(f => ({ ...f, keywords: f.keywords.filter((_, idx) => idx !== i) }))}>
                          <IconX size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="modal-foot" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save ASIN' : 'Add ASIN'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      <ConfirmModal
        open={!!confirmDel}
        danger
        busy={delBusy}
        title="Delete client ASIN?"
        message={confirmDel ? `Remove ${confirmDel.asin} (${confirmDel.brandName}) from Amazon.in Seller Hub?` : ''}
        confirmLabel="Delete"
        onCancel={() => setConfirmDel(null)}
        onConfirm={handleConfirmDelete}
      />

      <ConfirmModal
        open={!!confirmDelBrand}
        danger
        busy={brandDelBusy}
        title="Delete brand & tracked ASINs?"
        message={confirmDelBrand ? `Delete "${confirmDelBrand.name}" and its ${isAdmin ? confirmDelBrand.total : (confirmDelBrand.items || []).filter(canModify).length} tracked ASIN(s) from Amazon.in Seller Hub?` : ''}
        confirmLabel="Delete Brand"
        onCancel={() => setConfirmDelBrand(null)}
        onConfirm={handleConfirmDeleteBrand}
      />

      <ConfirmModal
        open={bulkConfirmOpen}
        danger
        busy={bulkDeleting}
        title={`Delete ${selectedIds.length} selected ASIN${selectedIds.length === 1 ? '' : 's'}?`}
        message={`This will permanently remove ${selectedIds.length} selected client ASIN${selectedIds.length === 1 ? '' : 's'} from Amazon.in Seller Hub.`}
        confirmLabel={`Delete ${selectedIds.length}`}
        onCancel={() => setBulkConfirmOpen(false)}
        onConfirm={handleBulkDelete}
      />

      {/* Full Audit Modal */}
      {auditModalProduct && createPortal((() => {
        const ap = auditModalProduct;
        const apLqs = computeLqs(ap);
        const apProf = computeProfit(ap);
        const apOos = isProductOutOfStock(ap);
        return (
          <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setAuditModalProduct(null); }}>
            <div className="modal-card modal-structured" style={{ maxWidth: 860, width: '95vw' }} role="dialog" aria-modal="true">
              <div className="modal-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  {ap.imageUrl && (
                    <img src={ap.imageUrl} alt={ap.title} style={{ width: 46, height: 46, objectFit: 'contain', borderRadius: 8, border: '1px solid var(--border)', background: '#fff', flexShrink: 0 }} />
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 4 }}>
                      <span className="badge acct-name-pill">{ap.brandName}</span>
                      <a href={`https://www.amazon.in/dp/${ap.asin}`} target="_blank" rel="noreferrer" className="badge amz-asin-pill">{ap.asin} ↗</a>
                      <span className="badge info">{ap.fulfillment}</span>
                      {(ap.isBestSeller || Boolean(ap.bestSellerBadge) || ap.bsr === 1 || ap.bsrSubRank === 1) && (
                        <span className="badge amz-bestseller-pill">
                          {ap.bestSellerBadge || `#1 Best Seller${ap.bsrSubCategory ? ` in ${ap.bsrSubCategory}` : (ap.bsrCategory ? ` in ${ap.bsrCategory}` : '')}`}
                        </span>
                      )}
                      {apOos ? (
                        <span className="badge" style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', fontWeight: 700 }}>
                          Out of Stock · No Buy Box
                        </span>
                      ) : (
                        <span className="badge completed">● In Stock · Active Buy Box</span>
                      )}
                    </div>
                    <h2 style={{ fontSize: 15, margin: 0, lineHeight: 1.35 }}>{ap.title}</h2>
                  </div>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAuditModalProduct(null)}>
                  <IconX size={16} />
                </button>
              </div>

              <div className="tab-bar">
                <button type="button" className={`tab-btn${auditModalTab === 'overview' ? ' active' : ''}`} onClick={() => setAuditModalTab('overview')}>
                  Overview &amp; LQI ({apLqs.score}/100)
                </button>
                <button type="button" className={`tab-btn${auditModalTab === 'ads' ? ' active' : ''}`} onClick={() => setAuditModalTab('ads')}>
                  Ads &amp; PPC Intel
                </button>
                <button type="button" className={`tab-btn${auditModalTab === 'keywords' ? ' active' : ''}`} onClick={() => setAuditModalTab('keywords')}>
                  Keywords &amp; Bullets ({(ap.keywords || []).length})
                </button>
              </div>

              <div className="modal-body" style={{ display: 'grid', gap: 14, maxHeight: '68vh', overflowY: 'auto' }}>
                {auditModalTab === 'overview' && (
                  <>
                    <div className="amz-metrics-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
                      <div>
                        <small>SP (Selling Price)</small>
                        <strong>{apOos && !apProf.price ? <span style={{ color: '#b91c1c' }}>Out of Stock</span> : fmtInr(apProf.price)}</strong>
                      </div>
                      <div>
                        <small>MRP</small>
                        <strong>{ap.mrp > 0 ? fmtInr(ap.mrp) : '—'}{ap.discountPct > 0 ? ` (-${ap.discountPct}%)` : ''}</strong>
                      </div>
                      <div>
                        <small>Sold By (Buy Box)</small>
                        <strong>{ap.soldBy || (apOos ? 'No Buy Box' : '—')}</strong>
                      </div>
                      <div>
                        <small>BSR Rank</small>
                        <strong>
                          {ap.bsr > 0 ? `#${ap.bsr.toLocaleString('en-IN')}` : '—'}
                          {ap.bsrSubRank > 0 && ap.bsrSubCategory ? ` (#${Number(ap.bsrSubRank).toLocaleString('en-IN')} ${ap.bsrSubCategory})` : ''}
                        </strong>
                      </div>
                      <div>
                        <small>Rating / Reviews</small>
                        <strong>★ {ap.rating || 0} ({ap.reviewCount || 0})</strong>
                      </div>
                      <div>
                        <small>Net Profit / Margin</small>
                        <strong style={{ color: apProf.netProfit >= 0 ? '#047857' : '#b91c1c' }}>
                          {apOos && !apProf.price ? '—' : `${fmtInr(apProf.netProfit)} (${apProf.marginPct}%)`}
                        </strong>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
                      {[
                        ['Stock Status', apOos ? 'Out of Stock / No Buy Box' : (ap.stockText || 'In stock')],
                        ['Images Uploaded', `${ap.imageCount || 0} images`],
                        ['Product Video', ap.hasVideo ? '✓ Uploaded' : '✗ Missing'],
                        ['A+ Content', ap.hasAPlus ? `✓ Uploaded (${ap.aPlusImageCount || 0} imgs)` : '✗ Missing'],
                        ['Brand Store', ap.hasBrandStore ? '✓ Active' : '✗ Not linked'],
                        ['Brand Story', ap.hasBrandStory ? '✓ Uploaded' : '✗ Not uploaded'],
                        ['Variations', String(ap.variations || 1)],
                      ].map(([k, v]) => (
                        <div key={k} style={{ padding: '9px 11px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                          <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>{k}</div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>{v}</div>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'grid', gap: 6 }}>
                      <strong style={{ fontSize: 13 }}>LQI Audit Checklist</strong>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
                        {apLqs.checks.map(c => (
                          <div key={c.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', background: c.pass ? '#f0fdf4' : '#fff7ed' }}>
                            <span style={{ fontSize: 12.5, fontWeight: 600 }}>{c.label}</span>
                            <span className={`badge ${c.pass ? 'completed' : 'pending'}`}>{c.pass ? 'Great' : 'Improve'}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {auditModalTab === 'ads' && (() => {
                  const apAds = computeProductAdsModel(ap, modalAdsOpts);
                  const visibleAdsKw = apAds.topKeywords.filter(k => modalAdsOpts.matchFilter === 'all' || k.matchType.toLowerCase() === modalAdsOpts.matchFilter);
                  return (
                    <div style={{ display: 'grid', gap: 12 }}>
                      <div className="amz-ads-modal-banner">
                        <div>
                          <strong>Amazon.in Ads &amp; Bid Intelligence ({apAds.source})</strong>
                          <div style={{ fontSize: 11.5, color: '#563054', marginTop: 2 }}>
                            Placement: <strong>{apAds.placement}</strong> · Detected Formats: <strong>{apAds.detectedAdTypes.join(', ')}</strong>{apAds.searchQuery ? ` · Matched Search: "${apAds.searchQuery}"` : ''}
                          </div>
                          <div className="amz-ads-trust-row">
                            <span className="amz-trust-pill is-fact">✓ Live Verified: Best Seller / Ad Formats &amp; Break-Even Math ({apAds.breakEvenAcos}% ACoS)</span>
                            <span className="amz-trust-pill is-est">◐ India Benchmark Estimate: CPC Bid &amp; Daily Budget (Amazon hides private Seller Central console bids)</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => {
                            const exactTerms = apAds.topKeywords.filter(k => k.matchType === 'Exact').map(k => k.term);
                            navigator.clipboard?.writeText(exactTerms.join('\n'));
                            toast?.success(`Copied ${exactTerms.length} Exact target keywords!`);
                          }}
                        >
                          Copy Exact Keywords
                        </button>
                      </div>

                      <div className="amz-ads-modal-ctrls" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
                        <label>
                          <span>Target ACoS (%)</span>
                          <input
                            type="number"
                            min="4"
                            max="80"
                            value={modalAdsOpts.targetAcos}
                            onChange={e => setModalAdsOpts(o => ({ ...o, targetAcos: Number(e.target.value) || 18 }))}
                          />
                        </label>
                        <label>
                          <span>Est. CVR (%)</span>
                          <input
                            type="number"
                            min="2"
                            max="35"
                            step="0.5"
                            value={modalAdsOpts.cvrPct}
                            onChange={e => setModalAdsOpts(o => ({ ...o, cvrPct: Number(e.target.value) || 10 }))}
                          />
                        </label>
                        <label>
                          <span>Strategy</span>
                          <select
                            value={modalAdsOpts.goal}
                            onChange={e => setModalAdsOpts(o => ({ ...o, goal: e.target.value }))}
                          >
                            <option value="balanced">Balanced Scale</option>
                            <option value="launch">Aggressive Launch</option>
                            <option value="profit">Profit Defense</option>
                          </select>
                        </label>
                      </div>

                      {Array.isArray(ap.adsAnalysis?.reverseChecks) && ap.adsAnalysis.reverseChecks.length > 0 && (
                        <div>
                          <strong style={{ fontSize: 13 }}>
                            Live Competitor Ad Scan ({ap.adsAnalysis.reverseChecks.length} Keywords Checked on Amazon.in)
                          </strong>
                          <div className="table-wrap" style={{ marginTop: 8 }}>
                            <table className="data-table">
                              <thead>
                                <tr>
                                  <th>Keyword</th>
                                  <th>Ad Status</th>
                                  <th>Organic Rank</th>
                                  <th>Page-1 Ads</th>
                                  <th>Counter-Ad Strategy</th>
                                </tr>
                              </thead>
                              <tbody>
                                {ap.adsAnalysis.reverseChecks.map((rc, ri) => (
                                  <tr key={`${rc.keyword}-${ri}`}>
                                    <td><strong>{rc.keyword}</strong></td>
                                    <td>
                                      {rc.isSponsored ? (
                                        <span className="badge pending">● Sponsored #{rc.sponsoredPos}</span>
                                      ) : (
                                        <span className="badge">No Ad Seen</span>
                                      )}
                                    </td>
                                    <td>{rc.organicPos > 0 ? `#${rc.organicPos}` : '—'}</td>
                                    <td>{rc.totalSpAds} SP · {(rc.adFormats || ['SP']).join('/')}</td>
                                    <td style={{ fontSize: 12 }}>{rc.counterAction}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      <div className="amz-metrics-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
                        <div>
                          <small>Est. Daily Budget</small>
                          <strong>{fmtInr(apAds.estDailyBudget)}/day</strong>
                        </div>
                        <div>
                          <small>Suggested Target Bid</small>
                          <strong>{fmtInr(apAds.suggestedBid)} / click</strong>
                        </div>
                        <div>
                          <small>Max Break-Even CPC</small>
                          <strong style={{ color: '#047857' }}>{fmtInr(apAds.maxBreakEvenCpc)} / click</strong>
                        </div>
                        <div>
                          <small>Break-Even ACoS Ceiling</small>
                          <strong>{apAds.breakEvenAcos}%</strong>
                        </div>
                      </div>

                      <div>
                        <strong style={{ fontSize: 13 }}>Ad Types Breakdown (SP · SB · SBV · SD)</strong>
                        <div className="amz-adformats-grid" style={{ marginTop: 8 }}>
                          {apAds.adFormats.map(af => (
                            <div key={af.code} className={`amz-adformat-card${af.detected ? ' is-detected' : ''}`}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                                <strong>{af.name}</strong>
                                <span className={`badge ${af.detected ? 'completed' : 'info'}`}>{af.status}</span>
                              </div>
                              <div style={{ fontSize: 17, fontWeight: 800, color: '#563054' }}>
                                {fmtInr(af.budget)} <small style={{ fontSize: 11, fontWeight: 600 }}>/ day ({af.sharePct}%)</small>
                              </div>
                              <div style={{ fontSize: 11.5, color: '#047857', fontWeight: 700 }}>Bid Range: {af.bidRange}</div>
                              <div style={{ fontSize: 11, color: '#64748b' }}>{af.placement}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                          <strong style={{ fontSize: 13 }}>Top Targeting Keywords &amp; Bid Plan ({visibleAdsKw.length})</strong>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {['all', 'exact', 'phrase', 'broad'].map(m => (
                              <button
                                key={m}
                                type="button"
                                className={`chip${modalAdsOpts.matchFilter === m ? ' active' : ''}`}
                                onClick={() => setModalAdsOpts(o => ({ ...o, matchFilter: m }))}
                              >
                                {m === 'all' ? 'All' : m.charAt(0).toUpperCase() + m.slice(1)}
                              </button>
                            ))}
                          </div>
                        </div>
                        {visibleAdsKw.length === 0 ? (
                          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>No keywords in this match filter.</div>
                        ) : (
                          <div className="table-wrap">
                            <table className="data-table">
                              <thead>
                                <tr>
                                  <th>Keyword</th>
                                  <th>Match</th>
                                  <th style={{ textAlign: 'right' }}>Bid Range</th>
                                  <th style={{ textAlign: 'right' }}>Suggested Bid</th>
                                  <th style={{ textAlign: 'right' }}>Daily Budget</th>
                                  <th style={{ textAlign: 'center' }}>Est. Clicks/d</th>
                                  <th>Priority</th>
                                </tr>
                              </thead>
                              <tbody>
                                {visibleAdsKw.map((k, idx) => (
                                  <tr key={`${k.term}-${idx}`}>
                                    <td><strong>{k.term}</strong></td>
                                    <td><span className="badge info">{k.matchType}</span></td>
                                    <td style={{ textAlign: 'right' }}>₹{k.minBid} – ₹{k.maxBid}</td>
                                    <td style={{ textAlign: 'right' }}><strong>₹{k.suggestedBid}</strong></td>
                                    <td style={{ textAlign: 'right' }}><strong>₹{k.kwDailyBudget}/d</strong></td>
                                    <td style={{ textAlign: 'center' }}>~{k.estClicks}</td>
                                    <td><span className={`badge ${k.priority === 'Core Winner' ? 'completed' : 'pending'}`}>{k.priority}</span></td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {auditModalTab === 'keywords' && (
                  <>
                    <div>
                      <strong style={{ fontSize: 13 }}>Synced Keywords ({(ap.keywords || []).length})</strong>
                      <div className="mtg-draft-items" style={{ marginTop: 8 }}>
                        {(ap.keywords || []).length === 0 ? (
                          <span style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>No keywords recorded yet.</span>
                        ) : (
                          ap.keywords.map((kw, i) => (
                            <span key={i} className="badge info">{kw}</span>
                          ))
                        )}
                      </div>
                    </div>
                    <div>
                      <strong style={{ fontSize: 13 }}>Bullet Points ({(ap.bullets || []).filter(Boolean).length})</strong>
                      <ul style={{ margin: '8px 0 0', paddingLeft: 18, display: 'grid', gap: 6, fontSize: 12.5 }}>
                        {(ap.bullets || []).filter(Boolean).length === 0 ? (
                          <li style={{ color: 'var(--text-muted)' }}>No bullet points recorded yet.</li>
                        ) : (
                          ap.bullets.filter(Boolean).map((b, i) => <li key={i}>{b}</li>)
                        )}
                      </ul>
                    </div>
                    {ap.description && (
                      <div>
                        <strong style={{ fontSize: 13 }}>Description</strong>
                        <p style={{ margin: '6px 0 0', fontSize: 12.5, color: '#334155', lineHeight: 1.5 }}>{ap.description}</p>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="modal-foot" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn" onClick={() => setAuditModalProduct(null)}>Close</button>
              </div>
            </div>
          </div>
        );
      })(), document.body)}
    </div>
  );
}
