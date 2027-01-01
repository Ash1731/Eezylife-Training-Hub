import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import api, { getCached, setCached } from '../api.js';
import { useToast } from '../components/Toast.jsx';
import {
  IconCheckCircle,
  IconAlertTriangle,
  IconAlertCircle,
  IconDownload,
  IconTrash,
  IconPlus,
  IconUpload,
  IconEye,
  IconX,
  IconEdit,
  IconSearch,
  IconTrendingUp,
} from '../components/Icons.jsx';
import { exportAccountAuditWorkbook } from '../utils/excelExport.js';
import AuditChannelCards, { CHANNEL_GROUPS, DEFAULT_ENABLED_PORTALS, PORTAL_LOGOS } from '../components/AuditChannelCards.jsx';
import BlinkitAuditWorkspace from '../components/BlinkitAuditWorkspace.jsx';
import { createEmptyBlinkitData } from '../utils/blinkitConfig.js';

const CHANNELS = [
  ['ecom', 'E-Commerce'],
  ['quick', 'Quick Commerce'],
  ['social', 'Social Media'],
];

const YES_NO_PARTLY = ['Yes', 'No', 'Partly'];
const RATINGS = ['Good', 'Needs work', 'Critical'];

const PILLARS = [
  { key: 'Compliance', label: 'Compliance & Payments', color: '#6d28d9' },
  { key: 'Catalog', label: 'Catalog & Brand Assets', color: '#1f6fa8' },
  { key: 'CX', label: 'Fulfilment & CX', color: '#047857' },
  { key: 'Growth', label: 'Growth & Advertising', color: '#b45309' },
];

const AUDIT_SECTIONS = [
  {
    pillar: 'Compliance',
    title: 'Account health',
    fields: [['Account health rating'], ['Policy violations'], ['Late shipment rate / ODR']],
  },
  {
    pillar: 'Compliance',
    title: 'Performance notifications',
    fields: [['Open notifications'], ['Action pending', YES_NO_PARTLY]],
  },
  {
    pillar: 'Compliance',
    title: 'Payment structure',
    fields: [['Settlement cycle'], ['Referral, closing and shipping fees'], ['Pending or held payments']],
  },
  {
    pillar: 'Catalog',
    title: 'Listing optimization',
    fields: [
      ['Titles optimized', YES_NO_PARTLY],
      ['Bullets and description', YES_NO_PARTLY],
      ['Images as per guidelines', YES_NO_PARTLY],
      ['Search keywords added', YES_NO_PARTLY],
    ],
  },
  {
    pillar: 'Catalog',
    title: 'Variations',
    fields: [['Variations created correctly', YES_NO_PARTLY], ['Broken or orphan ASINs']],
  },
  {
    pillar: 'Growth',
    title: 'Competitor analysis',
    fields: [['Top competitors'], ['Price comparison'], ['Gaps found']],
  },
  {
    pillar: 'Catalog',
    title: 'Brand store',
    fields: [['Brand registry', YES_NO_PARTLY], ['Store live', YES_NO_PARTLY]],
  },
  {
    pillar: 'Catalog',
    title: 'A+ content and videos',
    fields: [['Proper A+ content', YES_NO_PARTLY], ['Product videos', YES_NO_PARTLY]],
  },
  {
    pillar: 'CX',
    title: 'Ratings and reviews',
    fields: [['Average rating'], ['Total reviews'], ['Main complaints']],
  },
  {
    pillar: 'Compliance',
    title: 'Account level',
    fields: [['Current level', ['Basic', 'Standard', 'Advanced', 'Premium']]],
  },
  {
    pillar: 'CX',
    title: 'Fulfilment',
    fields: [['Products sold through', ['Easy Ship', 'FBA', 'Both', 'Self Ship']], ['FBA share of sales (%)']],
  },
  {
    pillar: 'CX',
    title: 'Return reasons',
    fields: [['Return rate (%)'], ['Top return reasons']],
  },
  {
    pillar: 'Catalog',
    title: 'Category check',
    fields: [['Products in correct category', YES_NO_PARTLY], ['Wrongly listed ASINs']],
  },
  {
    pillar: 'CX',
    title: 'Customer voice',
    fields: [['Poor / very poor listings'], ['Common feedback']],
  },
  {
    pillar: 'Growth',
    title: 'Ads optimization',
    fields: [['Ad spend'], ['ACoS (%)'], ['ROAS'], ['Wasted keywords']],
  },
  {
    pillar: 'Growth',
    title: 'Brand metrics',
    fields: [['Awareness'], ['Consideration'], ['Purchased']],
    shots: ['Awareness', 'Consideration', 'Purchased'],
  },
];

const RECOMMENDED_ACTIONS = {
  'Account health': 'Clear policy violations first, then bring shipping and defect metrics back within Amazon targets.',
  'Performance notifications': 'Reply to every open notification with a plan of action before its deadline.',
  'Payment structure': 'Reconcile settlements against fees and raise cases for held or missing payments.',
  'Listing optimization': 'Rewrite titles and bullets, add backend keywords and replace non-compliant images.',
  'Variations': 'Fix parent-child mapping and merge orphan ASINs so reviews and traffic are shared.',
  'Competitor analysis': 'Compare price, content and offers with top competitors and close the largest gaps.',
  'Brand store': 'Complete Brand Registry and publish a store organised by category and best sellers.',
  'A+ content and videos': 'Add A+ content and a product video, starting with the best-selling ASINs.',
  'Ratings and reviews': 'Fix the causes behind repeated complaints and request reviews through approved tools.',
  'Account level': 'Review what is needed to reach the next service level and whether it is worth the fee.',
  'Fulfilment': 'Move fast-moving products to FBA where margins allow, to improve delivery speed.',
  'Return reasons': 'Group returns by reason and fix listing accuracy, quality or packaging.',
  'Category check': 'Correct wrongly listed ASINs, as category affects visibility and fees.',
  'Customer voice': 'Work on Poor and Very Poor listings before they are suppressed.',
  'Ads optimization': 'Add negative keywords, pause wasted spend and move budget to converting terms.',
  'Brand metrics': 'Grow awareness with brand ads, consideration with better pages, purchases with offers and retargeting.',
};

const BLINKIT_AUDIT_SECTIONS = [
  {
    pillar: 'Compliance',
    title: 'Dark-store & city coverage',
    fields: [['Active cities'], ['Live dark stores'], ['Serviceable pin-codes']],
  },
  {
    pillar: 'Compliance',
    title: 'Inventory & stockout rate',
    fields: [['Stockout SKUs'], ['Replenishment TAT (hrs)'], ['Days of Inventory (DOI)']],
  },
  {
    pillar: 'Compliance',
    title: 'Pricing & MRP compliance',
    fields: [['MRP vs Selling Price synced', YES_NO_PARTLY], ['Margin / commission (%)']],
  },
  {
    pillar: 'Catalog',
    title: 'Packshots & catalog hygiene',
    fields: [
      ['High-res packshots', YES_NO_PARTLY],
      ['Nutrition / back-of-pack images', YES_NO_PARTLY],
      ['Pack size variants linked', YES_NO_PARTLY],
    ],
  },
  {
    pillar: 'Catalog',
    title: 'Titles & shelf attributes',
    fields: [['Brand & variant title clear', YES_NO_PARTLY], ['Correct category & shelf', YES_NO_PARTLY]],
  },
  {
    pillar: 'Growth',
    title: 'Search rank & visibility',
    fields: [['Top 5 keyword rank'], ['Organic vs sponsored share']],
  },
  {
    pillar: 'Growth',
    title: 'Blinkit Ads & ROAS',
    fields: [['Ad spend'], ['ACoS (%)'], ['ROAS'], ['Wasted keywords']],
  },
  {
    pillar: 'Growth',
    title: 'Promotions & flash deals',
    fields: [['Weekend / festive deals live', YES_NO_PARTLY], ['Combo & multipack offers', YES_NO_PARTLY]],
  },
  {
    pillar: 'Growth',
    title: 'Competitor benchmarking',
    fields: [['Top competitors'], ['Price / gram comparison'], ['Gaps found']],
  },
  {
    pillar: 'CX',
    title: 'Ratings & customer voice',
    fields: [['Average rating'], ['Total reviews'], ['Main complaints']],
  },
  {
    pillar: 'CX',
    title: 'Order fill rate & SLA',
    fields: [['PO fill rate (%)'], ['Late dispatch / rejections']],
  },
  {
    pillar: 'Compliance',
    title: 'Payouts & settlements',
    fields: [['Settlement cycle'], ['Pending or disputed deductions']],
  },
];

const BLINKIT_RECOMMENDED_ACTIONS = {
  'Dark-store & city coverage': 'Expand SKU listing into high-velocity Tier-1 dark stores where competitor stockouts occur.',
  'Inventory & stockout rate': 'Trigger PO replenishments before 7 DOI on top-20 fast movers to prevent ranking drops.',
  'Pricing & MRP compliance': 'Keep Blinkit Selling Price competitive with local quick-commerce offers while protecting net margin.',
  'Packshots & catalog hygiene': 'Upload crisp front, back, ingredients, and lifestyle packshots meeting Blinkit specs.',
  'Titles & shelf attributes': 'Include pack weight/count and key use-case keywords in product titles and shelf tags.',
  'Search rank & visibility': 'Target high-intent 10-minute delivery keywords to hold top-3 organic shelf visibility.',
  'Blinkit Ads & ROAS': 'Shift budget toward high-converting category keywords and pause low-ROAS broad terms.',
  'Promotions & flash deals': 'Run weekend flash deals and multipack bundles to boost average order value.',
  'Competitor benchmarking': 'Match pack size and price-per-unit against leading dark-store brands.',
  'Ratings & customer voice': 'Resolve freshness, packaging, or leakage issues driving sub-4★ feedback.',
  'Order fill rate & SLA': 'Maintain 95%+ PO fill rate and timely dispatch to dark-store mother hubs.',
  'Payouts & settlements': 'Reconcile commission, promo co-funding, and damage deductions every payout cycle.',
};

const INSTAGRAM_AUDIT_SECTIONS = [
  {
    pillar: 'Catalog',
    title: 'Profile & bio optimization',
    fields: [['Bio & USP clear', YES_NO_PARTLY], ['Link-in-bio / storefront active', YES_NO_PARTLY], ['Branded highlights organized', YES_NO_PARTLY]],
  },
  {
    pillar: 'Growth',
    title: 'Content mix & Reels cadence',
    fields: [['Reels published / week'], ['Carousels & product posts / week'], ['Visual brand consistency', YES_NO_PARTLY]],
  },
  {
    pillar: 'Growth',
    title: 'Engagement rate & reach',
    fields: [['Avg Reel views'], ['Engagement rate (%)'], ['Saves & shares trend']],
  },
  {
    pillar: 'Growth',
    title: 'Paid Meta ads & boosted posts',
    fields: [['Monthly ad spend'], ['CTR / CPC'], ['ROAS / conversions']],
  },
  {
    pillar: 'Growth',
    title: 'Creator & influencer collabs',
    fields: [['Creators onboarded'], ['UGC reels live']],
  },
  {
    pillar: 'Catalog',
    title: 'Instagram Shop & product tags',
    fields: [['Catalog connected', YES_NO_PARTLY], ['Product tagging on posts', YES_NO_PARTLY]],
  },
  {
    pillar: 'CX',
    title: 'DM & comment response SLA',
    fields: [['Avg reply time'], ['Unanswered DMs / comments']],
  },
  {
    pillar: 'CX',
    title: 'Audience sentiment & feedback',
    fields: [['Common product questions'], ['Negative feedback handled', YES_NO_PARTLY]],
  },
  {
    pillar: 'Compliance',
    title: 'Account security & permissions',
    fields: [['2FA & Business Manager secured', YES_NO_PARTLY], ['Copyright / music rights clean', YES_NO_PARTLY]],
  },
  {
    pillar: 'Growth',
    title: 'Competitor & trend tracking',
    fields: [['Top competing handles'], ['Content gaps found']],
  },
];

const INSTAGRAM_RECOMMENDED_ACTIONS = {
  'Profile & bio optimization': 'Refine the bio hook, include a trackable link-in-bio, and organize highlights (Reviews, Bestsellers, Offers).',
  'Content mix & Reels cadence': 'Publish 4–5 problem-solution Reels + 2 educational carousels weekly in consistent brand styling.',
  'Engagement rate & reach': 'Hook viewers in the first 2 seconds and add clear save/share CTAs to lift organic distribution.',
  'Paid Meta ads & boosted posts': 'Scale winning organic Reels inside Ads Manager with Advantage+ shopping or traffic campaigns.',
  'Creator & Influencer Collabs': 'Seed products to micro-creators monthly to build a steady UGC library.',
  'Creator & influencer collabs': 'Seed products to micro-creators monthly to build a steady UGC library.',
  'Instagram Shop & product tags': 'Sync the product catalog so users can tap directly from Reels/posts to purchase.',
  'DM & comment response SLA': 'Keep DM/comment replies under 4 hours and set automated FAQ quick-replies.',
  'Audience sentiment & feedback': 'Convert top repeated DM questions into pinned FAQ highlights and product carousels.',
  'Account security & permissions': 'Enforce 2FA and remove former staff/agency access from Meta Business Suite.',
  'Competitor & trend tracking': 'Adopt trending audio formats early and bridge content hooks competitors miss.',
};

const QUICK_PLATFORM_IDS = new Set(['blinkit', 'zepto', 'instamart', 'bigbasket']);
const SOCIAL_PLATFORM_IDS = new Set(['instagram', 'facebook', 'linkedin']);

const PORTAL_META_BY_ID = CHANNEL_GROUPS.reduce((acc, grp) => {
  grp.portals.forEach(p => {
    acc[p.id] = { name: p.name, groupTitle: grp.title, groupKey: grp.key };
  });
  return acc;
}, {});

const toNum = val => {
  const n = parseFloat(String(val ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? n : NaN;
};

const METRIC_RULES = [
  ['ACoS (%)', v => toNum(v) > 30, 'ACoS is above 30%, so ads may be eating into margin.'],
  ['ROAS', v => toNum(v) < 3, 'ROAS is below 3, so ad returns are weak.'],
  ['Return rate (%)', v => toNum(v) > 10, 'Return rate is above 10%.'],
  ['Average rating', v => toNum(v) < 4, 'Average rating is below 4 stars, which can hurt conversion.'],
  ['Action pending', v => v && v !== 'No', 'Notifications still need action.'],
];

function analyzeSection(sec, entry = {}) {
  const findings = [];
  for (const [fieldName, options] of sec.fields) {
    const val = entry.values?.[fieldName];
    if (!val) continue;
    if (options?.includes('Partly') && fieldName !== 'Action pending' && val !== 'Yes') {
      findings.push(`${fieldName}: ${val === 'No' ? 'missing' : 'only partly done'}.`);
    }
    for (const [targetField, predicate, msg] of METRIC_RULES) {
      if (targetField === fieldName && predicate(val)) {
        findings.push(msg);
      }
    }
  }
  return findings;
}

const sectionDomId = title => `aa-${title.replace(/\W+/g, '-').toLowerCase()}`;

function computeQuickLqs(p) {
  let pts = 0;
  if ((p.title || '').length >= 80) pts += 20;
  else if ((p.title || '').length >= 40) pts += 10;
  if ((p.bullets || []).length >= 5) pts += 20;
  else if ((p.bullets || []).length >= 3) pts += 10;
  if ((p.imageCount || 0) >= 7) pts += 20;
  else if ((p.imageCount || 0) >= 5) pts += 12;
  if (p.hasAPlus) pts += 15;
  if (p.hasVideo) pts += 15;
  if ((p.keywords || []).length >= 5) pts += 10;
  return pts;
}

function compressImageFile(file) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round((img.width || 800) * scale));
        canvas.height = Math.max(1, Math.round((img.height || 600) * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => resolve(String(reader.result || ''));
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

const DRAFT_KEY = 'eezylife_account_audit_draft_v1';

export default function AccountAudit({ user, employees = [], isAdmin = false, isVisible = true }) {
  const toast = useToast();
  const [savedList, setSavedList] = useState(() => getCached('account-audits') || []);
  const [amazonProducts, setAmazonProducts] = useState(() => getCached('amazon-products') || []);
  const [loadingList, setLoadingList] = useState(() => !getCached('account-audits'));
  const [saving, setSaving] = useState(false);
  const [loadingAuditId, setLoadingAuditId] = useState('');

  // Active audit state
  const [activeId, setActiveId] = useState(null);
  const [accountName, setAccountName] = useState(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw).accountName || '' : '';
    } catch {
      return '';
    }
  });
  const [auditorName, setAuditorName] = useState(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return (raw ? JSON.parse(raw).auditorName : '') || user?.name || '';
    } catch {
      return user?.name || '';
    }
  });
  const [platform, setPlatform] = useState(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      const savedPlat = raw ? JSON.parse(raw).platform : '';
      return savedPlat && PORTAL_META_BY_ID[savedPlat] ? savedPlat : 'amazon';
    } catch {
      return 'amazon';
    }
  });
  const [enabledPortals, setEnabledPortals] = useState(() => ({
    ...DEFAULT_ENABLED_PORTALS,
    ...(getCached('account-audit-portals') || {}),
  }));
  const [togglingPortalId, setTogglingPortalId] = useState('');
  const [channels, setChannels] = useState(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw && JSON.parse(raw).channels ? JSON.parse(raw).channels : { ecom: true, quick: false, social: false };
    } catch {
      return { ecom: true, quick: false, social: false };
    }
  });
  const [sectionData, setSectionData] = useState(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw && JSON.parse(raw).sectionData ? JSON.parse(raw).sectionData : {};
    } catch {
      return {};
    }
  });
  const [sellerName, setSellerName] = useState(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw).sellerName || '' : '';
    } catch {
      return '';
    }
  });
  const [blinkitData, setBlinkitData] = useState(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw && JSON.parse(raw).blinkitData ? JSON.parse(raw).blinkitData : createEmptyBlinkitData();
    } catch {
      return createEmptyBlinkitData();
    }
  });

  const [step, setStep] = useState('setup');
  const [workspaceTab, setWorkspaceTab] = useState('checklist'); // 'checklist' | 'action-plan' | 'history'
  const [sectionFilter, setSectionFilter] = useState('all'); // 'all' | 'issues' | 'unrated' | 'good'
  const [pillarFilter, setPillarFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedSections, setCollapsedSections] = useState({});
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportScope, setReportScope] = useState('all'); // 'all' | 'issues' | 'rated'
  const [hideUnfilledInReport, setHideUnfilledInReport] = useState(false);
  const [lightboxShot, setLightboxShot] = useState(null); // { src, label }

  useEffect(() => {
    if (!showReportModal && !lightboxShot) return undefined;
    const onKey = e => {
      if (e.key === 'Escape') {
        if (lightboxShot) setLightboxShot(null);
        else if (showReportModal) setShowReportModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showReportModal, lightboxShot]);

  useEffect(() => {
    if (activeId) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ accountName, auditorName, sellerName, platform, channels, sectionData, blinkitData }));
    } catch {
      // ignore quota errors
    }
  }, [activeId, accountName, auditorName, sellerName, platform, channels, sectionData, blinkitData]);

  async function fetchSavedList(silent = false) {
    if (!silent) setLoadingList(true);
    try {
      const { data } = await api.get('/account-audits');
      const arr = Array.isArray(data) ? data : [];
      setSavedList(arr);
      setCached('account-audits', arr);
    } catch {
      // keep cached
    } finally {
      setLoadingList(false);
    }
  }

  async function fetchAmazonCatalog() {
    try {
      const { data } = await api.get('/amazon');
      if (Array.isArray(data)) {
        setAmazonProducts(data);
        setCached('amazon-products', data);
      }
    } catch {
      // optional enrichment
    }
  }

  async function fetchEnabledPortals() {
    try {
      const { data } = await api.get('/account-audits/portals');
      if (data?.portals) {
        const merged = { ...DEFAULT_ENABLED_PORTALS, ...data.portals };
        setEnabledPortals(merged);
        setCached('account-audit-portals', merged);
      }
    } catch {
      // keep cached/defaults
    }
  }

  useEffect(() => {
    if (!isVisible) return;
    fetchSavedList(Boolean(getCached('account-audits')));
    fetchAmazonCatalog();
    fetchEnabledPortals();
  }, [isVisible]);

  // Quick brand suggestions combined from Seller Hub ASINs, Saved Audits, & Employees
  const quickBrandSuggestions = useMemo(() => {
    const map = new Map();
    amazonProducts.forEach(p => {
      const b = String(p.brandName || '').trim();
      if (b) map.set(b.toLowerCase(), b);
    });
    savedList.forEach(a => {
      const b = String(a.accountName || '').trim();
      if (b && !map.has(b.toLowerCase())) map.set(b.toLowerCase(), b);
    });
    employees.forEach(e => {
      const b = String(e.assignedTopic || '').trim();
      if (b && !map.has(b.toLowerCase())) map.set(b.toLowerCase(), b);
    });
    return [...map.values()].slice(0, 10);
  }, [amazonProducts, savedList, employees]);

  // Real-time Amazon Seller Hub snapshot for the current account/brand
  const brandSnapshot = useMemo(() => {
    const query = accountName.trim().toLowerCase();
    if (!query || !amazonProducts.length) return null;
    const matches = amazonProducts.filter(p => {
      const b = String(p.brandName || '').toLowerCase();
      return b === query || (query.length >= 3 && (b.includes(query) || query.includes(b)));
    });
    if (!matches.length) return null;

    const totalAsins = matches.length;
    const avgRating = Number((matches.reduce((s, p) => s + (Number(p.rating) || 0), 0) / totalAsins).toFixed(1));
    const totalReviews = matches.reduce((s, p) => s + (Number(p.reviewCount) || 0), 0);
    const lqsScores = matches.map(computeQuickLqs);
    const avgLqs = Math.round(lqsScores.reduce((s, v) => s + v, 0) / totalAsins);
    const lowLqsCount = lqsScores.filter(v => v < 65).length;

    const aPlusCount = matches.filter(p => p.hasAPlus).length;
    const videoCount = matches.filter(p => p.hasVideo).length;
    const storeCount = matches.filter(p => p.hasBrandStore).length;
    const fullImgCount = matches.filter(p => (p.imageCount || 0) >= 7).length;
    const fullBulletsCount = matches.filter(p => (p.bullets || []).length >= 5).length;
    const keywordsCount = matches.filter(p => (p.keywords || []).length > 0).length;
    const titleOkCount = matches.filter(p => (p.title || '').length >= 80).length;
    const fbaCount = matches.filter(p => p.fulfillment === 'FBA').length;
    const easyShipCount = matches.filter(p => p.fulfillment === 'Easy Ship').length;
    const selfShipCount = matches.filter(p => p.fulfillment === 'Self Ship').length;
    const stockIssueAsins = matches.filter(p => p.stockStatus && p.stockStatus !== 'in_stock').map(p => p.asin);
    const lowRatedAsins = matches.filter(p => Number(p.rating) > 0 && Number(p.rating) < 3.8).map(p => `${p.asin} (${p.rating}★)`);
    const multiVarCount = matches.filter(p => (p.variations || 1) > 1).length;

    let fulfillmentMode = 'Easy Ship';
    if (fbaCount === totalAsins) fulfillmentMode = 'FBA';
    else if (selfShipCount === totalAsins) fulfillmentMode = 'Self Ship';
    else if (fbaCount > 0 && (easyShipCount > 0 || selfShipCount > 0)) fulfillmentMode = 'Both';

    return {
      totalAsins,
      asins: matches.map(m => m.asin),
      avgRating,
      totalReviews,
      avgLqs,
      lowLqsCount,
      aPlusPct: Math.round((aPlusCount / totalAsins) * 100),
      videoPct: Math.round((videoCount / totalAsins) * 100),
      storePct: Math.round((storeCount / totalAsins) * 100),
      fbaSharePct: Math.round((fbaCount / totalAsins) * 100),
      fulfillmentMode,
      inStockCount: totalAsins - stockIssueAsins.length,
      stockIssueCount: stockIssueAsins.length,
      stockIssueAsins,
      lowRatedAsins,
      titleRatio: titleOkCount / totalAsins,
      bulletsRatio: fullBulletsCount / totalAsins,
      imgRatio: fullImgCount / totalAsins,
      kwRatio: keywordsCount / totalAsins,
      aPlusRatio: aPlusCount / totalAsins,
      videoRatio: videoCount / totalAsins,
      storeRatio: storeCount / totalAsins,
      varRatio: multiVarCount / totalAsins,
    };
  }, [accountName, amazonProducts]);

  function ratioToYnp(r) {
    if (r >= 0.8) return 'Yes';
    if (r > 0) return 'Partly';
    return 'No';
  }

  function syncFromSellerHub() {
    if (!brandSnapshot) return;
    const s = brandSnapshot;
    const syncUpdates = {
      'Listing optimization': {
        values: {
          'Titles optimized': ratioToYnp(s.titleRatio),
          'Bullets and description': ratioToYnp(s.bulletsRatio),
          'Images as per guidelines': ratioToYnp(s.imgRatio),
          'Search keywords added': ratioToYnp(s.kwRatio),
        },
        status: s.avgLqs >= 75 ? 'Good' : s.avgLqs >= 50 ? 'Needs work' : 'Critical',
        remarks: `Synced from ${s.totalAsins} Amazon Seller Hub ASINs (Avg LQS ${s.avgLqs}/100, ${s.lowLqsCount} ASINs under 65 LQS).`,
      },
      'Variations': {
        values: {
          'Variations created correctly': s.varRatio > 0 ? 'Yes' : 'Partly',
        },
      },
      'Brand store': {
        values: {
          'Store live': ratioToYnp(s.storeRatio),
          'Brand registry': s.storePct > 0 || s.aPlusPct > 0 ? 'Yes' : 'Partly',
        },
        status: s.storePct >= 80 ? 'Good' : 'Needs work',
      },
      'A+ content and videos': {
        values: {
          'Proper A+ content': ratioToYnp(s.aPlusRatio),
          'Product videos': ratioToYnp(s.videoRatio),
        },
        status: s.aPlusPct >= 80 && s.videoPct >= 60 ? 'Good' : s.aPlusPct === 0 && s.videoPct === 0 ? 'Critical' : 'Needs work',
        remarks: `Live Seller Hub coverage: A+ ${s.aPlusPct}%, Product Videos ${s.videoPct}% across ${s.totalAsins} ASINs.`,
      },
      'Ratings and reviews': {
        values: {
          'Average rating': String(s.avgRating),
          'Total reviews': s.totalReviews.toLocaleString('en-IN'),
          ...(s.lowRatedAsins.length ? { 'Main complaints': `Low rated ASINs: ${s.lowRatedAsins.join(', ')}` } : {}),
        },
        status: s.avgRating >= 4.0 ? 'Good' : s.avgRating >= 3.5 ? 'Needs work' : 'Critical',
      },
      'Fulfilment': {
        values: {
          'Products sold through': s.fulfillmentMode,
          'FBA share of sales (%)': `${s.fbaSharePct}%`,
        },
        status: s.fbaSharePct >= 50 ? 'Good' : 'Needs work',
      },
      ...(s.stockIssueCount > 0 || s.lowRatedAsins.length > 0
        ? {
            'Customer voice': {
              values: {
                'Poor / very poor listings': s.lowRatedAsins.join(', ') || 'None detected <3.8★',
                'Common feedback': s.stockIssueCount
                  ? `${s.stockIssueCount} ASIN(s) Out of Stock / No Buy Box: ${s.stockIssueAsins.join(', ')}`
                  : 'Monitor top complaints on low-rated SKUs.',
              },
              status: s.stockIssueCount > 0 ? 'Critical' : 'Needs work',
            },
          }
        : {}),
    };

    setSectionData(prev => {
      const next = { ...prev };
      for (const [secTitle, patch] of Object.entries(syncUpdates)) {
        const cur = next[secTitle] || {};
        next[secTitle] = {
          ...cur,
          status: cur.status || patch.status || '',
          values: { ...(cur.values || {}), ...patch.values },
          remarks: cur.remarks || patch.remarks || '',
        };
      }
      return next;
    });
    toast?.success(`Synced real Seller Hub metrics from ${s.totalAsins} tracked ASINs (${accountName}).`);
  }

  function updateSection(title, updater) {
    setSectionData(prev => {
      const cur = prev[title] || {};
      return { ...prev, [title]: { ...cur, ...updater(cur) } };
    });
  }

  async function addShots(secTitle, group, files) {
    const imgs = [...(files || [])].filter(f => f.type?.startsWith('image/'));
    if (!imgs.length) return;
    const encoded = await Promise.all(imgs.map(compressImageFile));
    updateSection(secTitle, cur => ({
      shots: {
        ...(cur.shots || {}),
        [group]: [...(cur.shots?.[group] || []), ...encoded].slice(0, 8),
      },
    }));
    toast?.success(`Added ${encoded.length} screenshot${encoded.length > 1 ? 's' : ''} to ${secTitle}`);
  }

  function removeShot(secTitle, group, idx) {
    updateSection(secTitle, cur => ({
      shots: {
        ...(cur.shots || {}),
        [group]: (cur.shots?.[group] || []).filter((_, i) => i !== idx),
      },
    }));
  }

  const isQuickPlatform = QUICK_PLATFORM_IDS.has(platform);
  const isSocialPlatform = SOCIAL_PLATFORM_IDS.has(platform);
  const activeSections = isSocialPlatform
    ? INSTAGRAM_AUDIT_SECTIONS
    : isQuickPlatform
      ? BLINKIT_AUDIT_SECTIONS
      : AUDIT_SECTIONS;
  const activeRecommended = isSocialPlatform
    ? INSTAGRAM_RECOMMENDED_ACTIONS
    : isQuickPlatform
      ? BLINKIT_RECOMMENDED_ACTIONS
      : RECOMMENDED_ACTIONS;
  const activeMeta = PORTAL_META_BY_ID[platform] || { name: 'Amazon', groupTitle: 'E-Commerce', groupKey: 'ecom' };
  const activePlatformLabel = `${activeMeta.name} · ${activeMeta.groupTitle}`;

  // Metrics & Pillar summary
  const summary = useMemo(() => {
    let good = 0;
    let needsWork = 0;
    let critical = 0;
    let shots = 0;
    for (const sec of activeSections) {
      const entry = sectionData[sec.title];
      if (!entry) continue;
      if (entry.status === 'Good') good += 1;
      else if (entry.status === 'Needs work') needsWork += 1;
      else if (entry.status === 'Critical') critical += 1;
      for (const arr of Object.values(entry.shots || {})) {
        if (Array.isArray(arr)) shots += arr.length;
      }
    }
    const rated = good + needsWork + critical;
    const healthScore = rated > 0 ? Math.round((good * 100 + needsWork * 50) / rated) : null;

    const pillarScores = PILLARS.map(p => {
      const secs = activeSections.filter(s => s.pillar === p.key);
      const rSecs = secs.filter(s => sectionData[s.title]?.status);
      const pGood = rSecs.filter(s => sectionData[s.title]?.status === 'Good').length;
      const pWarn = rSecs.filter(s => sectionData[s.title]?.status === 'Needs work').length;
      const pScore = rSecs.length ? Math.round((pGood * 100 + pWarn * 50) / rSecs.length) : null;
      return { ...p, total: secs.length, rated: rSecs.length, score: pScore };
    });

    return { good, needsWork, critical, rated, total: activeSections.length, healthScore, shots, pillarScores };
  }, [sectionData, activeSections]);

  // Same-brand historical audits for trend & comparison
  const brandHistory = useMemo(() => {
    const query = accountName.trim().toLowerCase();
    if (!query) return [];
    return savedList
      .filter(item => String(item.accountName || '').trim().toLowerCase() === query && item._id !== activeId)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }, [savedList, accountName, activeId]);

  const previousAudit = brandHistory[0] || null;
  const scoreDelta =
    summary.healthScore !== null && previousAudit?.healthScore !== null && previousAudit?.healthScore !== undefined
      ? summary.healthScore - previousAudit.healthScore
      : null;

  const actionPlanItems = useMemo(() => {
    const order = { Critical: 0, 'Needs work': 1, '': 2, Good: 3 };
    return activeSections
      .map(sec => {
        const entry = sectionData[sec.title] || {};
        const findings = analyzeSection(sec, entry);
        const st = entry.status || '';
        const priority = entry.priority || (st === 'Critical' ? 'High' : st === 'Needs work' ? 'Medium' : 'Low');
        return { sec, entry, findings, st, priority };
      })
      .filter(item => item.st === 'Critical' || item.st === 'Needs work' || item.findings.length > 0 || Boolean(item.entry.remarks?.trim()))
      .sort((a, b) => (order[a.st] ?? 2) - (order[b.st] ?? 2));
  }, [sectionData, activeSections]);

  const selectedChannelNames = [activePlatformLabel];

  const visibleSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeSections.filter(sec => {
      if (pillarFilter !== 'all' && sec.pillar !== pillarFilter) return false;
      const entry = sectionData[sec.title] || {};
      if (sectionFilter === 'issues') {
        const hasIssue = entry.status === 'Critical' || entry.status === 'Needs work' || analyzeSection(sec, entry).length > 0;
        if (!hasIssue) return false;
      } else if (sectionFilter === 'unrated' && entry.status) {
        return false;
      } else if (sectionFilter === 'good' && entry.status !== 'Good') {
        return false;
      }
      if (!q) return true;
      const haystack = [sec.title, sec.pillar, ...sec.fields.map(([f]) => f), entry.remarks || ''].join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [sectionData, sectionFilter, pillarFilter, searchQuery, activeSections]);

  function handleSelectPortal(portal, group) {
    if (!portal.live) {
      toast?.info(`${portal.name} (${group.title}) audit is coming soon!${isAdmin ? ' Use the On/Off switch on the card to enable it.' : ''}`);
      return;
    }
    const nextPlatform = portal.id;
    setPlatform(nextPlatform);
    setChannels({
      ecom: group.key === 'ecom',
      quick: group.key === 'quick',
      social: group.key === 'social',
    });
    setPillarFilter('all');
    setSectionFilter('all');
    toast?.success(`Selected ${portal.name} (${group.title}) audit`);
  }

  async function handleTogglePortal(portalId, nextEnabled, portalName) {
    if (!isAdmin) return;
    setTogglingPortalId(portalId);
    try {
      let data;
      try {
        ({ data } = await api.post('/account-audits/portals', { portalId, enabled: nextEnabled }));
      } catch (postErr) {
        if (postErr.response?.status === 404 || postErr.response?.status === 405) {
          ({ data } = await api.patch('/account-audits/portals', { portalId, enabled: nextEnabled }));
        } else {
          throw postErr;
        }
      }
      const nextMap = { ...DEFAULT_ENABLED_PORTALS, ...(data?.portals || {}), [portalId]: nextEnabled };
      setEnabledPortals(nextMap);
      setCached('account-audit-portals', nextMap);
      if (!nextEnabled && platform === portalId) {
        const fallback = Object.keys(nextMap).find(k => nextMap[k]) || 'amazon';
        setPlatform(fallback);
      }
      toast?.success(`${portalName} is now ${nextEnabled ? 'enabled (Live)' : 'marked Coming Soon'}.`);
    } catch (err) {
      const msg = err.response?.data?.message
        || (err.response?.status === 404
          ? 'Backend is still deploying — wait 1 min and retry.'
          : err.message || 'Could not update portal permission');
      toast?.error(msg);
    } finally {
      setTogglingPortalId('');
    }
  }

  async function saveAudit() {
    if (!accountName.trim()) {
      toast?.warning('Enter an Account / Brand name before saving.');
      return;
    }
    setSaving(true);
    try {
      const payloadSections = platform === 'blinkit'
        ? { _blinkit: { seller: sellerName.trim() || accountName.trim(), modules: blinkitData } }
        : sectionData;
      const payload = {
        accountName: accountName.trim(),
        auditorName: auditorName.trim() || user?.name || '',
        platform,
        channels,
        sections: payloadSections,
      };
      let saved;
      if (activeId) {
        const { data } = await api.put(`/account-audits/${activeId}`, payload);
        saved = data;
        toast?.success(`Updated audit for ${saved.accountName}`);
      } else {
        const { data } = await api.post('/account-audits', payload);
        saved = data;
        setActiveId(saved._id);
        toast?.success(`Saved audit for ${saved.accountName}`);
      }
      fetchSavedList(true);
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not save audit.');
    } finally {
      setSaving(false);
    }
  }

  async function openSavedAudit(id, asDuplicate = false) {
    setLoadingAuditId(id);
    try {
      const { data } = await api.get(`/account-audits/${id}`);
      setActiveId(asDuplicate ? null : data._id);
      setAccountName(data.accountName || '');
      setAuditorName(asDuplicate ? (user?.name || '') : (data.auditorName || data.auditor?.name || ''));
      const loadedPlat = data.platform && PORTAL_META_BY_ID[data.platform]
        ? data.platform
        : (data.channels?.social ? 'instagram' : data.channels?.quick ? 'blinkit' : 'amazon');
      setPlatform(loadedPlat);
      setChannels(data.channels || { ecom: true, quick: false, social: false });
      if (loadedPlat === 'blinkit' && data.sections?._blinkit) {
        setSellerName(asDuplicate ? '' : (data.sections._blinkit.seller || ''));
        const merged = createEmptyBlinkitData();
        Object.entries(data.sections._blinkit.modules || {}).forEach(([k, v]) => {
          if (merged[k] && v) {
            merged[k] = {
              rows: Array.isArray(v.rows) && v.rows.length ? v.rows : [{}],
              shots: asDuplicate ? [] : (Array.isArray(v.shots) ? v.shots : []),
              remarks: v.remarks || '',
            };
          }
        });
        setBlinkitData(merged);
        setSectionData({});
      } else {
        setSectionData(data.sections || {});
      }
      setStep('audit');
      setShowSavedDrawer(false);
      toast?.info(asDuplicate ? `Started new re-audit cloned from ${data.accountName}` : `Loaded audit for ${data.accountName}`);
    } catch {
      toast?.error('Failed to load audit.');
    } finally {
      setLoadingAuditId('');
    }
  }

  async function deleteSavedAudit(item) {
    if (!window.confirm(`Delete saved audit for "${item.accountName}"?`)) return;
    try {
      await api.delete(`/account-audits/${item._id}`);
      const next = savedList.filter(x => x._id !== item._id);
      setSavedList(next);
      setCached('account-audits', next);
      if (activeId === item._id) setActiveId(null);
      toast?.success('Audit deleted.');
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not delete audit.');
    }
  }

  function startNewAudit() {
    setActiveId(null);
    setAccountName('');
    setSellerName('');
    setAuditorName(user?.name || '');
    setPlatform('amazon');
    setChannels({ ecom: true, quick: false, social: false });
    setSectionData({});
    setBlinkitData(createEmptyBlinkitData());
    localStorage.removeItem(DRAFT_KEY);
    setStep('setup');
    setWorkspaceTab('checklist');
    setShowSavedDrawer(false);
  }

  function handleExportExcel() {
    if (!accountName.trim()) {
      toast?.warning('Enter an Account / Brand name to export.');
      return;
    }
    try {
      exportAccountAuditWorkbook({
        accountName: accountName.trim(),
        auditorName: auditorName.trim() || user?.name || 'Eezylife Team',
        channels: selectedChannelNames,
        sectionsMeta: activeSections,
        sectionData,
        analyzeSection,
        recommendedActions: activeRecommended,
        pillarsMeta: PILLARS,
        brandSnapshot: platform === 'amazon' ? brandSnapshot : null,
      });
      toast?.success('Downloaded formatted multi-sheet Excel (.xlsx) Account Audit report!');
    } catch (err) {
      toast?.error(err?.message || 'Failed to generate Excel workbook.');
    }
  }

  function copyClientSummary() {
    const critList = actionPlanItems.filter(i => i.st === 'Critical').map(i => `• [CRITICAL] ${i.sec.title}: ${i.entry.remarks || activeRecommended[i.sec.title]}`);
    const warnList = actionPlanItems.filter(i => i.st === 'Needs work').map(i => `• [NEEDS WORK] ${i.sec.title}: ${i.entry.remarks || activeRecommended[i.sec.title]}`);
    const lines = [
      `*EEZYLIFE SYSTEMS — ${platform === 'blinkit' ? 'BLINKIT QUICK COMMERCE' : 'AMAZON E-COMMERCE'} AUDIT SUMMARY*`,
      `Brand: ${accountName}`,
      `Date: ${new Date().toLocaleDateString('en-IN', { dateStyle: 'medium' })} | Auditor: ${auditorName || user?.name || 'Team'}`,
      `Health Score: ${summary.healthScore !== null ? `${summary.healthScore}/100` : 'N/A'} (${summary.good} Good, ${summary.needsWork} Needs work, ${summary.critical} Critical)`,
      platform === 'amazon' && brandSnapshot ? `Amazon.in Tracked Catalog: ${brandSnapshot.totalAsins} ASINs | Avg Rating: ${brandSnapshot.avgRating}★ (${brandSnapshot.totalReviews} reviews) | Avg LQS: ${brandSnapshot.avgLqs}/100 | FBA: ${brandSnapshot.fbaSharePct}%` : '',
      critList.length ? `\n*Critical Priorities:*\n${critList.join('\n')}` : '',
      warnList.length ? `\n*Needs Work Items:*\n${warnList.join('\n')}` : '',
    ].filter(Boolean);
    navigator.clipboard?.writeText(lines.join('\n')).then(
      () => toast?.success('Copied formatted Client Summary for WhatsApp / Email!'),
      () => toast?.error('Copy failed.'),
    );
  }

  function toggleAllCollapse(collapse) {
    const next = {};
    activeSections.forEach(s => {
      next[s.title] = collapse;
    });
    setCollapsedSections(next);
  }

  // SVG Ring math
  const ringRadius = 34;
  const ringCirc = 2 * Math.PI * ringRadius;
  const scorePct = summary.healthScore ?? 0;
  const ringOffset = ringCirc - (scorePct / 100) * ringCirc;
  const ringColor = summary.healthScore === null ? '#cbd5e1' : scorePct >= 75 ? '#16a34a' : scorePct >= 45 ? '#d97706' : '#dc2626';

  return (
    <div className="aa-wrap">
      {/* Hero Banner */}
      <div className="aa-hero card">
        <div className="aa-hero-left">
          <div className="aa-hero-badge">Eezylife Systems · Seller Intelligence</div>
          <h1>Account Audit</h1>
          <p>Check seller account health across 16 marketplace pillars, sync real ASIN metrics from Seller Hub, track action owners, and export formatted multi-sheet Excel &amp; PDF reports.</p>
        </div>
        <div className="aa-hero-actions">
          {step === 'audit' && (
            <button
              type="button"
              className="btn btn-sm aa-hero-btn"
              onClick={() => setStep('setup')}
            >
              &larr; All Portals
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm aa-hero-btn"
            onClick={() => setShowSavedDrawer(s => !s)}
          >
            Saved Audits ({savedList.length})
          </button>
          {(activeId || accountName.trim()) && (
            <button type="button" className="btn btn-sm aa-hero-btn" onClick={startNewAudit}>
              <IconPlus size={14} /> New Audit
            </button>
          )}
          {accountName.trim() && (
            <>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={saveAudit}
                disabled={saving}
              >
                {saving ? 'Saving...' : activeId ? 'Update Audit' : 'Save Audit'}
              </button>
              {platform !== 'blinkit' && (
                <button
                  type="button"
                  className="btn btn-sm aa-excel-btn"
                  onClick={handleExportExcel}
                >
                  <IconDownload size={14} /> Export Excel (.xlsx)
                </button>
              )}
              {step === 'audit' && (
                <button
                  type="button"
                  className="btn btn-sm aa-hero-btn"
                  onClick={() => setShowReportModal(true)}
                >
                  <IconEye size={14} /> Preview / PDF
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Saved Audits Drawer */}
      {showSavedDrawer && (
        <div className="card aa-saved-panel">
          <div className="aa-saved-head">
            <div>
              <h3>Saved Brand Account Audits</h3>
              <p className="muted">Reopen, clone for a monthly re-audit, or export formatted Excel reports for any saved brand audit.</p>
            </div>
            <button type="button" className="btn btn-sm" onClick={() => setShowSavedDrawer(false)}>
              <IconX size={14} /> Close
            </button>
          </div>
          {loadingList ? (
            <p className="muted" style={{ padding: '12px 0' }}>Loading saved audits...</p>
          ) : savedList.length === 0 ? (
            <p className="muted" style={{ padding: '12px 0' }}>No saved audits yet. Fill an audit below and click Save Audit.</p>
          ) : (
            <div className="aa-saved-grid">
              {savedList.map(item => {
                const canDelete = isAdmin || String(item.auditor?._id || item.auditor) === String(user?._id);
                const scoreColor = item.healthScore >= 75 ? '#15803d' : item.healthScore >= 45 ? '#b45309' : '#b91c1c';
                return (
                  <div key={item._id} className={`aa-saved-card ${activeId === item._id ? 'active' : ''}`}>
                    <div className="aa-saved-top">
                      <strong>{item.accountName}</strong>
                      <span className="aa-score-pill" style={{ color: scoreColor, borderColor: scoreColor }}>
                        {item.healthScore !== null && item.healthScore !== undefined ? `${item.healthScore}/100` : 'Draft'}
                      </span>
                    </div>
                    <div className="aa-saved-meta">
                      <span>By {item.auditorName || item.auditor?.name || 'Team'}</span>
                      <span>{item.ratedCount || 0}/{item.totalSections || 16} rated</span>
                      <span>{new Date(item.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                    </div>
                    <div className="aa-saved-pills">
                      <span className="aa-mini-pill good">{item.counts?.good || 0} Good</span>
                      <span className="aa-mini-pill warn">{item.counts?.needsWork || 0} Needs work</span>
                      <span className="aa-mini-pill crit">{item.counts?.critical || 0} Critical</span>
                    </div>
                    <div className="aa-saved-actions">
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={loadingAuditId === item._id}
                        onClick={() => openSavedAudit(item._id, true)}
                        title="Clone this audit into a fresh re-audit"
                      >
                        Re-Audit
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        disabled={loadingAuditId === item._id}
                        onClick={() => openSavedAudit(item._id, false)}
                      >
                        <IconEdit size={13} /> {loadingAuditId === item._id ? 'Loading...' : 'Open'}
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => deleteSavedAudit(item)}
                          title="Delete saved audit"
                        >
                          <IconTrash size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Setup Card */}
      {step === 'setup' && (
        <div className="aa-setup-stack">
          <AuditChannelCards
            selectedPlatform={platform}
            enabledPortals={enabledPortals}
            isAdmin={isAdmin}
            togglingPortalId={togglingPortalId}
            onSelectPortal={handleSelectPortal}
            onTogglePortal={handleTogglePortal}
          />

          {(() => {
            const SelectedLogo = PORTAL_LOGOS[platform];
            const isBlinkit = platform === 'blinkit';
            const moduleCountLabel = isBlinkit ? '9 Blinkit Operational Modules + .docx Report' : `${activeSections.length} Audit Sections`;
            return (
              <div className="card aa-setup-card aa-setup-card-v2">
                <div className="aa-setup-head">
                  <div className="aa-setup-portal-id">
                    {SelectedLogo && (
                      <div className="aa-setup-logo-pill">
                        <SelectedLogo />
                      </div>
                    )}
                    <div>
                      <div className="aa-setup-kicker">{activeMeta.groupTitle} Workspace</div>
                      <h3>Configure {activeMeta.name} Account Audit</h3>
                    </div>
                  </div>
                  <div className="aa-setup-badges">
                    <span className="aa-portal-count-pill">{moduleCountLabel}</span>
                    {isBlinkit && <span className="aa-portal-live-pill">Dark Store &amp; Fee Calc Ready</span>}
                  </div>
                </div>

                <div className={`aa-setup-grid ${isBlinkit ? 'is-three-col' : ''}`}>
                  <div>
                    <label className="aa-label">
                      Account / Brand Name *
                      <input
                        className="aa-input"
                        placeholder="e.g. Hira Sweets, Fanovation, Longway"
                        value={accountName}
                        onChange={e => setAccountName(e.target.value)}
                      />
                    </label>
                  </div>
                  {isBlinkit && (
                    <div>
                      <label className="aa-label">
                        Seller / Entity Name (Optional)
                        <input
                          className="aa-input"
                          placeholder="e.g. Longway Enterprises"
                          value={sellerName}
                          onChange={e => setSellerName(e.target.value)}
                        />
                      </label>
                    </div>
                  )}
                  <div>
                    <label className="aa-label">
                      Auditor Name
                      <input
                        className="aa-input"
                        placeholder="Your name"
                        value={auditorName}
                        onChange={e => setAuditorName(e.target.value)}
                      />
                    </label>
                  </div>
                </div>

                {quickBrandSuggestions.length > 0 && (
                  <div className="aa-chip-row aa-setup-brands">
                    <span className="muted" style={{ fontSize: 12, fontWeight: 700 }}>Tracked brands:</span>
                    {quickBrandSuggestions.map(b => (
                      <button
                        key={b}
                        type="button"
                        className={`aa-chip ${accountName.toLowerCase() === b.toLowerCase() ? 'on' : ''}`}
                        onClick={() => setAccountName(b)}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                )}

                {platform === 'amazon' && brandSnapshot && (
                  <div className="aa-hub-sync-banner">
                    <div>
                      <strong>Seller Hub Data Found for {accountName}:</strong> {brandSnapshot.totalAsins} tracked ASINs · Avg Rating {brandSnapshot.avgRating}★ ({brandSnapshot.totalReviews.toLocaleString('en-IN')} reviews) · Avg LQS {brandSnapshot.avgLqs}/100 · FBA {brandSnapshot.fbaSharePct}%
                    </div>
                    <span className="badge completed">Ready to auto-sync</span>
                  </div>
                )}

                {isBlinkit && (
                  <div className="aa-hub-sync-banner aa-blinkit-ready-banner">
                    <div>
                      <strong>Blinkit Full Audit Suite:</strong> Includes Listing Status, Sales, Complaints &amp; Returns, Replenishment Orders (RO), Seller Tier, Product Expansion Levels, 9-Cluster Dark Store Coverage, Automated Platform Fee Slab Calculator, Payout Tracking &amp; Formatted <strong>Word (.docx) Report</strong>.
                    </div>
                    <span className="badge completed">9 Modules Ready</span>
                  </div>
                )}

                <div className="aa-setup-footer aa-setup-footer-v2">
                  <span className="aa-selected-portal-note">
                    Selected Portal: <strong>{activePlatformLabel}</strong> · {isBlinkit ? '9 modules + Ctrl+V screenshots + .docx export' : `${activeSections.length} audit sections`}
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary aa-start-btn"
                    disabled={!accountName.trim()}
                    onClick={() => setStep('audit')}
                  >
                    Start {activeMeta.name} Audit &rarr;
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Blinkit Dedicated Quick Commerce Audit Workspace */}
      {step === 'audit' && platform === 'blinkit' && (
        <BlinkitAuditWorkspace
          accountName={accountName}
          auditorName={auditorName || user?.name || ''}
          sellerName={sellerName}
          onSellerNameChange={setSellerName}
          blinkitData={blinkitData}
          onChangeBlinkitData={setBlinkitData}
          onSaveAudit={saveAudit}
          onBackToSetup={() => setStep('setup')}
          onNewAudit={startNewAudit}
          saving={saving}
          activeId={activeId}
          showPreview={showReportModal}
          onOpenPreview={() => setShowReportModal(true)}
          onClosePreview={() => setShowReportModal(false)}
          toast={toast}
        />
      )}

      {/* Main Audit Workspace */}
      {step === 'audit' && platform !== 'blinkit' && (
        <>
          {/* Live Executive Scorecard + Pillar Breakdown */}
          <div className="card aa-exec-board">
            <div className="aa-exec-gauge">
              <svg width="86" height="86" viewBox="0 0 86 86" className="aa-ring-svg">
                <circle cx="43" cy="43" r={ringRadius} fill="none" stroke="#e2e8f0" strokeWidth="8" />
                <circle
                  cx="43"
                  cy="43"
                  r={ringRadius}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={summary.healthScore === null ? ringCirc : ringOffset}
                  transform="rotate(-90 43 43)"
                  style={{ transition: 'stroke-dashoffset 0.4s ease, stroke 0.3s ease' }}
                />
                <text x="43" y="42" textAnchor="middle" className="aa-ring-val">
                  {summary.healthScore !== null ? summary.healthScore : '—'}
                </text>
                <text x="43" y="56" textAnchor="middle" className="aa-ring-sub">
                  / 100
                </text>
              </svg>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h2 style={{ margin: 0, fontSize: 19 }}>{accountName}</h2>
                  <span className="aa-portal-count-pill">{activePlatformLabel}</span>
                  {scoreDelta !== null && (
                    <span className={`badge ${scoreDelta >= 0 ? 'completed' : 'missed'}`}>
                      {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} pts vs last audit
                    </span>
                  )}
                </div>
                <div className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>
                  Auditor: <strong>{auditorName || user?.name || 'Team'}</strong> · {selectedChannelNames.join(', ')} · {summary.rated}/{summary.total} rated · {summary.shots} screenshots
                </div>
                <div className="aa-exec-counts">
                  <span className="aa-mini-pill good">{summary.good} Good</span>
                  <span className="aa-mini-pill warn">{summary.needsWork} Needs work</span>
                  <span className="aa-mini-pill crit">{summary.critical} Critical</span>
                </div>
              </div>
            </div>

            <div className="aa-pillar-grid">
              {summary.pillarScores.map(p => (
                <button
                  key={p.key}
                  type="button"
                  className={`aa-pillar-card ${pillarFilter === p.key ? 'active' : ''}`}
                  onClick={() => {
                    setWorkspaceTab('checklist');
                    setPillarFilter(prev => (prev === p.key ? 'all' : p.key));
                  }}
                  title="Click to filter checklist by this pillar"
                >
                  <div className="aa-pillar-top">
                    <span>{p.label}</span>
                    <strong style={{ color: p.color }}>{p.score !== null ? `${p.score}%` : `${p.rated}/${p.total}`}</strong>
                  </div>
                  <div className="aa-pillar-track">
                    <div
                      className="aa-pillar-fill"
                      style={{ width: `${p.score ?? Math.round((p.rated / p.total) * 100)}%`, background: p.color }}
                    />
                  </div>
                  <small>{p.rated} of {p.total} sections rated</small>
                </button>
              ))}
            </div>
          </div>

          {/* Seller Hub Live Auto-Sync Strip */}
          {platform === 'amazon' && brandSnapshot && (
            <div className="card aa-hub-sync-card">
              <div className="aa-hub-sync-info">
                <div className="aa-hub-sync-title">
                  <IconTrendingUp size={16} />
                  <strong>Amazon.in Seller Hub Live Snapshot ({brandSnapshot.totalAsins} ASINs)</strong>
                </div>
                <div className="aa-hub-stats">
                  <span>Avg Rating: <strong>{brandSnapshot.avgRating}★</strong> ({brandSnapshot.totalReviews.toLocaleString('en-IN')} reviews)</span>
                  <span>Avg LQS: <strong>{brandSnapshot.avgLqs}/100</strong></span>
                  <span>A+: <strong>{brandSnapshot.aPlusPct}%</strong></span>
                  <span>Videos: <strong>{brandSnapshot.videoPct}%</strong></span>
                  <span>Store Live: <strong>{brandSnapshot.storePct}%</strong></span>
                  <span>FBA Share: <strong>{brandSnapshot.fbaSharePct}%</strong></span>
                  {brandSnapshot.stockIssueCount > 0 && (
                    <span className="aa-hub-alert">{brandSnapshot.stockIssueCount} Stock / Buy Box alert(s)</span>
                  )}
                </div>
              </div>
              <button type="button" className="btn btn-sm btn-primary" onClick={syncFromSellerHub}>
                Auto-Fill from Seller Hub
              </button>
            </div>
          )}

          {/* Workspace View Switcher + Filter Controls */}
          <div className="card aa-progress-bar">
            <div className="aa-progress-top">
              <div className="aa-account-info">
                <button type="button" className="btn btn-sm" onClick={() => setStep('setup')}>
                  &larr; Channels &amp; Setup
                </button>
                <div className="aa-view-tabs">
                  {[
                    ['checklist', `Audit Checklist (${activeSections.length})`],
                    ['action-plan', `Action Plan Matrix (${actionPlanItems.length})`],
                    ['history', `History & Compare (${brandHistory.length})`],
                  ].map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      className={`aa-view-tab ${workspaceTab === k ? 'on' : ''}`}
                      onClick={() => setWorkspaceTab(k)}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-sm" onClick={copyClientSummary}>
                  Copy Client Summary
                </button>
                {workspaceTab === 'checklist' && (
                  <>
                    <button type="button" className="btn btn-sm" onClick={() => toggleAllCollapse(false)}>
                      Expand All
                    </button>
                    <button type="button" className="btn btn-sm" onClick={() => toggleAllCollapse(true)}>
                      Collapse All
                    </button>
                  </>
                )}
              </div>
            </div>

            {workspaceTab === 'checklist' && (
              <>
                <div className="aa-meter-row">
                  <div className="aa-search-box">
                    <IconSearch size={14} />
                    <input
                      placeholder="Search sections, fields, notes..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button type="button" className="aa-clear-q" onClick={() => setSearchQuery('')}>
                        &times;
                      </button>
                    )}
                  </div>

                  <div className="aa-filter-pills">
                    {[
                      ['all', `All (${activeSections.length})`],
                      ['issues', `Gaps (${summary.needsWork + summary.critical})`],
                      ['unrated', `Unrated (${activeSections.length - summary.rated})`],
                      ['good', `Good (${summary.good})`],
                    ].map(([fKey, fLabel]) => (
                      <button
                        key={fKey}
                        type="button"
                        className={`aa-chip ${sectionFilter === fKey ? 'on' : ''}`}
                        onClick={() => setSectionFilter(fKey)}
                      >
                        {fLabel}
                      </button>
                    ))}
                    {pillarFilter !== 'all' && (
                      <button type="button" className="aa-chip on" onClick={() => setPillarFilter('all')}>
                        Pillar: {pillarFilter} &times;
                      </button>
                    )}
                  </div>
                </div>

                <progress className="aa-progress" value={summary.rated} max={summary.total} />

                <nav className="aa-jump-nav" aria-label="Jump to section">
                  {activeSections.map(sec => {
                    const st = sectionData[sec.title]?.status;
                    return (
                      <button
                        key={sec.title}
                        type="button"
                        data-s={st || ''}
                        className="aa-jump-btn"
                        onClick={() => {
                          setSectionFilter('all');
                          setPillarFilter('all');
                          setSearchQuery('');
                          setCollapsedSections(prev => ({ ...prev, [sec.title]: false }));
                          setTimeout(() => {
                            document.getElementById(sectionDomId(sec.title))?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          }, 40);
                        }}
                      >
                        {sec.title}
                      </button>
                    );
                  })}
                </nav>
              </>
            )}
          </div>

          {/* TAB 1: Audit Checklist (16 Pillars) */}
          {workspaceTab === 'checklist' && (
            <div className="aa-sections-list">
              {visibleSections.length === 0 ? (
                <div className="card empty-state">
                  <h3>No sections match these filters</h3>
                  <p>Clear your search or switch back to All sections.</p>
                </div>
              ) : visibleSections.map(sec => {
                const entry = sectionData[sec.title] || {};
                const shotGroups = sec.shots || ['Screenshots'];
                const findings = analyzeSection(sec, entry);
                const recAction = activeRecommended[sec.title];
                const showAdvice = (entry.status && entry.status !== 'Good') || findings.length > 0;
                const filledFields = sec.fields.filter(([f]) => String(entry.values?.[f] || '').trim()).length;
                const isCollapsed = Boolean(collapsedSections[sec.title]);
                const secNumber = activeSections.findIndex(x => x.title === sec.title) + 1;

                return (
                  <section
                    key={sec.title}
                    id={sectionDomId(sec.title)}
                    data-s={entry.status || ''}
                    className="card aa-sec-card"
                    onPaste={e => {
                      if (!sec.shots && e.clipboardData?.files?.length) {
                        addShots(sec.title, shotGroups[0], e.clipboardData.files);
                      }
                    }}
                  >
                    <header className="aa-sec-head">
                      <div className="aa-sec-title-wrap">
                        <span className="aa-sec-num">{String(secNumber).padStart(2, '0')}</span>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <h3>{sec.title}</h3>
                            <span className="aa-pillar-tag">{sec.pillar}</span>
                            <span className="muted" style={{ fontSize: 11.5 }}>{filledFields}/{sec.fields.length} filled</span>
                          </div>
                        </div>
                      </div>
                      <div className="aa-status-group">
                        {RATINGS.map(rating => (
                          <button
                            key={rating}
                            type="button"
                            data-s={rating}
                            className={`aa-status-btn ${entry.status === rating ? 'on' : ''}`}
                            onClick={() => updateSection(sec.title, cur => ({
                              status: cur.status === rating ? '' : rating,
                            }))}
                          >
                            {rating === 'Good' && <IconCheckCircle size={14} />}
                            {rating === 'Needs work' && <IconAlertTriangle size={14} />}
                            {rating === 'Critical' && <IconAlertCircle size={14} />}
                            {rating}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setCollapsedSections(prev => ({ ...prev, [sec.title]: !isCollapsed }))}
                          title={isCollapsed ? 'Expand section' : 'Collapse section'}
                        >
                          {isCollapsed ? 'Expand' : 'Hide'}
                        </button>
                      </div>
                    </header>

                    {!isCollapsed && (
                      <>
                        <div className="aa-fields-grid">
                          {sec.fields.map(([fieldName, options]) => {
                            const value = entry.values?.[fieldName] || '';
                            const onChange = e => {
                              const v = e.target.value;
                              updateSection(sec.title, cur => ({
                                values: { ...(cur.values || {}), [fieldName]: v },
                              }));
                            };
                            return (
                              <label key={fieldName} className="aa-field-label">
                                <span>{fieldName}</span>
                                {options ? (
                                  <select className="aa-input" value={value} onChange={onChange}>
                                    <option value="">Select</option>
                                    {options.map(opt => (
                                      <option key={opt} value={opt}>{opt}</option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    className="aa-input"
                                    placeholder="Enter observation / metric"
                                    value={value}
                                    onChange={onChange}
                                  />
                                )}
                              </label>
                            );
                          })}
                        </div>

                        {showAdvice && (
                          <div className={`aa-insight-box ${entry.status === 'Critical' ? 'crit' : 'warn'}`}>
                            {findings.length > 0 && (
                              <div>
                                <strong>Auto-detected flags:</strong> {findings.join(' · ')}
                              </div>
                            )}
                            {recAction && (
                              <div>
                                <strong>Recommended action:</strong> {recAction}
                              </div>
                            )}
                          </div>
                        )}

                        <div className="aa-action-meta">
                          <label className="aa-field-label aa-remarks-col">
                            <span>Remarks &amp; Action Plan</span>
                            <textarea
                              rows={2}
                              className="aa-input"
                              placeholder="Write concrete next steps, ASINs to fix, or observations..."
                              value={entry.remarks || ''}
                              onChange={e => {
                                const v = e.target.value;
                                updateSection(sec.title, () => ({ remarks: v }));
                              }}
                            />
                          </label>
                          <label className="aa-field-label">
                            <span>Priority</span>
                            <select
                              className="aa-input"
                              value={entry.priority || ''}
                              onChange={e => updateSection(sec.title, () => ({ priority: e.target.value }))}
                            >
                              <option value="">Auto ({entry.status === 'Critical' ? 'High' : entry.status === 'Needs work' ? 'Medium' : 'Low'})</option>
                              <option value="High">High</option>
                              <option value="Medium">Medium</option>
                              <option value="Low">Low</option>
                            </select>
                          </label>
                          <label className="aa-field-label">
                            <span>Owner</span>
                            <input
                              className="aa-input"
                              placeholder="Assignee name"
                              value={entry.owner || ''}
                              onChange={e => updateSection(sec.title, () => ({ owner: e.target.value }))}
                            />
                          </label>
                          <label className="aa-field-label">
                            <span>Target Date</span>
                            <input
                              type="date"
                              className="aa-input"
                              value={entry.dueDate || ''}
                              onChange={e => updateSection(sec.title, () => ({ dueDate: e.target.value }))}
                            />
                          </label>
                        </div>

                        <div className="aa-shots-grid">
                          {shotGroups.map(group => (
                            <div key={group}>
                              <label
                                className="aa-dropzone"
                                onDragOver={e => e.preventDefault()}
                                onDrop={e => {
                                  e.preventDefault();
                                  addShots(sec.title, group, e.dataTransfer.files);
                                }}
                              >
                                <IconUpload size={14} />
                                <span>
                                  + Upload {sec.shots ? `${group} screenshot` : 'screenshots (or Ctrl+V inside card)'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  hidden
                                  onChange={e => {
                                    addShots(sec.title, group, e.target.files);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              {(entry.shots?.[group]?.length || 0) > 0 && (
                                <div className="aa-thumbs">
                                  {entry.shots[group].map((src, sIdx) => (
                                    <div key={sIdx} className="aa-thumb-btn">
                                      <img
                                        src={src}
                                        alt={`${group} ${sIdx + 1}`}
                                        title="Click to zoom"
                                        onClick={() => setLightboxShot({ src, label: `${sec.title} · ${group} #${sIdx + 1}` })}
                                      />
                                      <button
                                        type="button"
                                        className="aa-thumb-remove"
                                        title="Remove screenshot"
                                        onClick={() => removeShot(sec.title, group, sIdx)}
                                      >
                                        &times;
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          {/* TAB 2: Action Plan Matrix */}
          {workspaceTab === 'action-plan' && (
            <div className="card" style={{ padding: 18 }}>
              <div className="aa-matrix-head">
                <div>
                  <h3 style={{ margin: 0 }}>Prioritized Action Plan Matrix</h3>
                  <p className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>
                    Edit Priority, Owner, Target Date, and Remarks directly here. Changes sync automatically with the checklist and Excel export.
                  </p>
                </div>
                <button type="button" className="btn btn-sm aa-excel-btn" onClick={handleExportExcel}>
                  <IconDownload size={14} /> Export Action Plan (.xlsx)
                </button>
              </div>
              {actionPlanItems.length === 0 ? (
                <div className="empty-state" style={{ padding: 28 }}>
                  <h3>No Critical or Needs Work gaps flagged yet</h3>
                  <p>Rate sections in the Audit Checklist or enter metrics to auto-populate prioritized action items.</p>
                </div>
              ) : (
                <div className="table-wrap" style={{ marginTop: 12 }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Area &amp; Pillar</th>
                        <th>Status</th>
                        <th>Detected / Suggested Fix</th>
                        <th>Action Plan / Remarks</th>
                        <th>Priority</th>
                        <th>Owner</th>
                        <th>Target Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {actionPlanItems.map(({ sec, entry, findings, st, priority }) => (
                        <tr key={sec.title}>
                          <td>
                            <strong>{sec.title}</strong>
                            <div className="muted" style={{ fontSize: 11 }}>{sec.pillar}</div>
                          </td>
                          <td>
                            <span className={`aa-mini-pill ${st === 'Critical' ? 'crit' : st === 'Needs work' ? 'warn' : 'good'}`}>
                              {st || 'Flagged'}
                            </span>
                          </td>
                          <td style={{ maxWidth: 260, fontSize: 12.5 }}>
                            {findings.length > 0 && <div style={{ color: '#991b1b', fontWeight: 600 }}>{findings.join(' ')}</div>}
                            <div className="muted">{activeRecommended[sec.title]}</div>
                          </td>
                          <td style={{ minWidth: 220 }}>
                            <textarea
                              rows={2}
                              className="aa-input"
                              style={{ fontSize: 12.5, padding: '6px 8px' }}
                              placeholder="Enter owner instructions..."
                              value={entry.remarks || ''}
                              onChange={e => updateSection(sec.title, () => ({ remarks: e.target.value }))}
                            />
                          </td>
                          <td>
                            <select
                              className="aa-input"
                              style={{ fontSize: 12.5, padding: '5px 8px', width: 96 }}
                              value={entry.priority || priority}
                              onChange={e => updateSection(sec.title, () => ({ priority: e.target.value }))}
                            >
                              <option value="High">High</option>
                              <option value="Medium">Medium</option>
                              <option value="Low">Low</option>
                            </select>
                          </td>
                          <td>
                            <input
                              className="aa-input"
                              style={{ fontSize: 12.5, padding: '5px 8px', width: 125 }}
                              placeholder="Owner"
                              value={entry.owner || ''}
                              onChange={e => updateSection(sec.title, () => ({ owner: e.target.value }))}
                            />
                          </td>
                          <td>
                            <input
                              type="date"
                              className="aa-input"
                              style={{ fontSize: 12.5, padding: '5px 8px', width: 132 }}
                              value={entry.dueDate || ''}
                              onChange={e => updateSection(sec.title, () => ({ dueDate: e.target.value }))}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: History & Score Comparison */}
          {workspaceTab === 'history' && (
            <div className="card" style={{ padding: 18 }}>
              <h3 style={{ margin: 0 }}>Brand Audit History &amp; Score Comparison ({accountName})</h3>
              <p className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>
                Compare your current audit score against earlier saved audits for {accountName}.
              </p>
              {brandHistory.length === 0 ? (
                <div className="empty-state" style={{ padding: 28 }}>
                  <h3>No previous audits saved for {accountName}</h3>
                  <p>Save this audit now; future re-audits will show month-over-month score improvements and section diffs here.</p>
                </div>
              ) : (
                <div className="aa-history-grid">
                  {brandHistory.map(prev => {
                    const delta = summary.healthScore !== null && prev.healthScore !== null ? summary.healthScore - prev.healthScore : null;
                    return (
                      <div key={prev._id} className="aa-history-card">
                        <div className="aa-saved-top">
                          <strong>{new Date(prev.updatedAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</strong>
                          <span className="aa-score-pill">
                            {prev.healthScore ?? '—'}/100
                            {delta !== null && ` (${delta >= 0 ? `+${delta}` : delta} now)`}
                          </span>
                        </div>
                        <div className="aa-saved-meta">
                          <span>Auditor: {prev.auditorName || prev.auditor?.name || 'Team'}</span>
                          <span>Good: {prev.counts?.good || 0}</span>
                          <span>Needs work: {prev.counts?.needsWork || 0}</span>
                          <span>Critical: {prev.counts?.critical || 0}</span>
                        </div>
                        <div className="aa-diff-list">
                          {activeSections.map(sec => {
                            const oldSt = prev.sections?.[sec.title]?.status || '—';
                            const curSt = sectionData[sec.title]?.status || '—';
                            if (oldSt === curSt) return null;
                            return (
                              <div key={sec.title} className="aa-diff-row">
                                <span>{sec.title}</span>
                                <span><strong>{oldSt}</strong> &rarr; <strong>{curSt}</strong></span>
                              </div>
                            );
                          }).filter(Boolean)}
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ marginTop: 8 }}
                          onClick={() => openSavedAudit(prev._id, false)}
                        >
                          Open Historical Audit
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Sticky Bottom Export Bar */}
          <div className="card aa-bottom-bar">
            <div className="muted" style={{ fontSize: 13 }}>
              <strong>{accountName}</strong> · Health Score: <strong>{summary.healthScore ?? '—'}/100</strong> ({summary.rated}/{summary.total} rated)
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={saveAudit} disabled={saving}>
                {saving ? 'Saving...' : activeId ? 'Update Audit' : 'Save Audit'}
              </button>
              <button type="button" className="btn aa-excel-btn" onClick={handleExportExcel}>
                <IconDownload size={15} /> Export Formatted Excel (.xlsx)
              </button>
              <button type="button" className="btn" onClick={() => setShowReportModal(true)}>
                <IconEye size={15} /> Preview / Print PDF Report
              </button>
            </div>
          </div>
        </>
      )}

      {/* Image Lightbox Modal */}
      {lightboxShot && createPortal(
        <div className="aa-lightbox" onClick={() => setLightboxShot(null)}>
          <div className="aa-lightbox-inner" onClick={e => e.stopPropagation()}>
            <div className="aa-lightbox-bar">
              <strong>{lightboxShot.label}</strong>
              <button type="button" className="btn btn-sm" onClick={() => setLightboxShot(null)}>
                <IconX size={14} /> Close
              </button>
            </div>
            <img src={lightboxShot.src} alt={lightboxShot.label} />
          </div>
        </div>,
        document.body,
      )}

      {/* Printable Report Preview Modal */}
      {showReportModal && platform !== 'blinkit' && createPortal(
        <div className="aa-report-overlay" onClick={() => setShowReportModal(false)}>
          <div className="aa-report-toolbar noprint" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-sm" onClick={() => setShowReportModal(false)}>
                &larr; Back to Editor
              </button>
              <div className="aa-report-scope-pills">
                {[
                  ['all', `All (${activeSections.length})`],
                  ['rated', `Rated (${summary.rated})`],
                  ['issues', `Gaps Only (${summary.needsWork + summary.critical})`],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={`aa-chip ${reportScope === k ? 'on' : ''}`}
                    onClick={() => setReportScope(k)}
                  >
                    {lbl}
                  </button>
                ))}
                <button
                  type="button"
                  className={`aa-chip ${hideUnfilledInReport ? 'on' : ''}`}
                  onClick={() => setHideUnfilledInReport(v => !v)}
                  title="Hide empty fields to keep the PDF clean"
                >
                  {hideUnfilledInReport ? 'Filled Only ✓' : 'Hide Empty Fields'}
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-sm" onClick={copyClientSummary}>
                Copy Summary
              </button>
              <button type="button" className="btn btn-sm aa-excel-btn" onClick={handleExportExcel}>
                <IconDownload size={14} /> Export Excel (.xlsx)
              </button>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => window.print()}>
                Print / Save PDF
              </button>
            </div>
          </div>

          <div className="aa-report-sheet" onClick={e => e.stopPropagation()}>
            {/* Report Banner Header */}
            <div className="aa-report-banner">
              <div>
                <div className="aa-report-brand-pill">EEZYLIFE SYSTEMS · ACCOUNT AUDIT REPORT</div>
                <h1>{accountName}</h1>
                <p className="aa-report-meta">
                  {new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })} · Auditor: <strong>{auditorName || user?.name || 'Eezylife Team'}</strong> · Channels: <strong>{selectedChannelNames.join(', ')}</strong>
                </p>
                {scoreDelta !== null && (
                  <div style={{ marginTop: 8 }}>
                    <span className={`aa-mini-pill ${scoreDelta >= 0 ? 'good' : 'crit'}`}>
                      {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} pts vs previous audit
                    </span>
                  </div>
                )}
              </div>

              <div className="aa-report-gauge-box">
                <svg width="80" height="80" viewBox="0 0 86 86">
                  <circle cx="43" cy="43" r={ringRadius} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="8" />
                  <circle
                    cx="43"
                    cy="43"
                    r={ringRadius}
                    fill="none"
                    stroke={summary.healthScore === null ? '#cbd5e1' : scorePct >= 75 ? '#4ade80' : scorePct >= 45 ? '#fbbf24' : '#f87171'}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={summary.healthScore === null ? ringCirc : ringOffset}
                    transform="rotate(-90 43 43)"
                  />
                  <text x="43" y="42" textAnchor="middle" fill="#ffffff" fontSize="19" fontWeight="800">
                    {summary.healthScore !== null ? summary.healthScore : '—'}
                  </text>
                  <text x="43" y="55" textAnchor="middle" fill="#e9d5ff" fontSize="9.5" fontWeight="700">
                    / 100
                  </text>
                </svg>
                <div className="aa-report-counts-col">
                  <span className="aa-report-count-row"><i style={{ background: '#4ade80' }} /> {summary.good} Good</span>
                  <span className="aa-report-count-row"><i style={{ background: '#fbbf24' }} /> {summary.needsWork} Needs work</span>
                  <span className="aa-report-count-row"><i style={{ background: '#f87171' }} /> {summary.critical} Critical</span>
                  <small>{summary.rated}/{summary.total} Sections Rated</small>
                </div>
              </div>
            </div>

            {/* 4-Pillar Scorecard */}
            <div className="aa-report-pillars">
              {summary.pillarScores.map(p => (
                <div key={p.key} className="aa-report-pillar">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <small>{p.label}</small>
                    <strong style={{ color: p.color }}>{p.score !== null ? `${p.score}%` : `${p.rated}/${p.total}`}</strong>
                  </div>
                  <div className="aa-pillar-track">
                    <div className="aa-pillar-fill" style={{ width: `${p.score ?? Math.round((p.rated / p.total) * 100)}%`, background: p.color }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Seller Hub Snapshot */}
            {platform === 'amazon' && brandSnapshot && (
              <div className="aa-report-hub-box">
                <strong>Live Amazon.in Seller Hub Snapshot ({brandSnapshot.totalAsins} Tracked ASINs):</strong> Avg Rating {brandSnapshot.avgRating}★ ({brandSnapshot.totalReviews.toLocaleString('en-IN')} reviews) · Avg LQS {brandSnapshot.avgLqs}/100 · A+ {brandSnapshot.aPlusPct}% · Video {brandSnapshot.videoPct}% · FBA {brandSnapshot.fbaSharePct}%
              </div>
            )}

            {/* Executive Priority Action Plan Table */}
            {actionPlanItems.length > 0 && (
              <div className="aa-report-plan-wrap">
                <h2 className="aa-report-subhead">Priority Action Plan ({actionPlanItems.length})</h2>
                <table className="aa-report-table">
                  <thead>
                    <tr>
                      <th>Priority</th>
                      <th>Area</th>
                      <th>Status</th>
                      <th>Action / Remarks</th>
                      <th>Owner &amp; Due</th>
                    </tr>
                  </thead>
                  <tbody>
                    {actionPlanItems.map(({ sec, entry, st, priority }) => (
                      <tr key={sec.title}>
                        <td>
                          <span className={`aa-mini-pill ${priority === 'High' ? 'crit' : priority === 'Medium' ? 'warn' : 'good'}`}>
                            {priority}
                          </span>
                        </td>
                        <td><strong>{sec.title}</strong></td>
                        <td>
                          <span className={`aa-mini-pill ${st === 'Critical' ? 'crit' : st === 'Needs work' ? 'warn' : 'good'}`}>
                            {st || 'Flagged'}
                          </span>
                        </td>
                        <td>{entry.remarks || activeRecommended[sec.title]}</td>
                        <td>
                          {entry.owner || 'Team'}
                          {entry.dueDate ? ` · ${entry.dueDate}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Detailed Sections */}
            <h2 className="aa-report-subhead">Detailed Section Breakdown</h2>
            {activeSections.filter(sec => {
              const st = sectionData[sec.title]?.status;
              if (reportScope === 'rated') return Boolean(st);
              if (reportScope === 'issues') return st === 'Critical' || st === 'Needs work' || analyzeSection(sec, sectionData[sec.title] || {}).length > 0;
              return true;
            }).map(sec => {
              const secIdx = activeSections.findIndex(x => x.title === sec.title) + 1;
              const entry = sectionData[sec.title] || {};
              const findings = analyzeSection(sec, entry);
              const fieldsToShow = hideUnfilledInReport
                ? sec.fields.filter(([fName]) => String(entry.values?.[fName] || '').trim())
                : sec.fields;
              return (
                <section key={sec.title} className="aa-report-sec" data-s={entry.status || ''}>
                  <div className="aa-report-sec-head">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="aa-sec-num">{String(secIdx).padStart(2, '0')}</span>
                      <h2>{sec.title}</h2>
                      <span className="aa-pillar-tag">{sec.pillar}</span>
                    </div>
                    <span className="aa-report-status" data-s={entry.status || ''}>
                      {entry.status || 'Not rated'}
                    </span>
                  </div>
                  {fieldsToShow.length > 0 && (
                    <div className="aa-report-fields">
                      {fieldsToShow.map(([fName]) => (
                        <div key={fName} className="aa-report-kv">
                          <span>{fName}</span>
                          <strong>{entry.values?.[fName] || 'Not filled'}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                  {findings.length > 0 && (
                    <p className="aa-report-flags"><strong>Auto-Detected Flags:</strong> {findings.join(' ')}</p>
                  )}
                  {(entry.remarks || (entry.status && entry.status !== 'Good')) && (
                    <p className="aa-report-action">
                      <strong>Action Plan:</strong> {entry.remarks || activeRecommended[sec.title]}
                      {entry.owner ? ` (Owner: ${entry.owner}` : ''}
                      {entry.dueDate ? `${entry.owner ? ', ' : ' ('}Due: ${entry.dueDate})` : entry.owner ? ')' : ''}
                    </p>
                  )}
                  {Object.values(entry.shots || {}).some(a => a?.length > 0) && (
                    <div className="aa-report-shots">
                      {Object.entries(entry.shots || {}).map(([group, arr]) =>
                        (arr || []).map((src, i) => (
                          <figure key={`${group}-${i}`}>
                            <img src={src} alt={`${group} ${i + 1}`} />
                            <figcaption>{group} #{i + 1}</figcaption>
                          </figure>
                        )),
                      )}
                    </div>
                  )}
                </section>
              );
            })}

            <div className="aa-report-footer">
              <span>Generated by Eezylife Systems Seller Portal</span>
              <span>{accountName} · {new Date().toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
