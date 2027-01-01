// Blinkit Account Audit configuration integrated from blinkit-audit.zip
// [key, title, columns, hint]. A column "Name:a|b" is a dropdown.
export const BLINKIT_SECTIONS = [
  ['listing', 'Listing status', ['Product', 'Request date', 'Status:Active|Draft|Pending Pay & Submit|Created (Trial)|Expired']],
  ['sales', 'Sales performance', ['Product:@product', 'Units', 'Sales (₹)']],
  ['complaints', 'Complaints and returns', ['Product:@product', 'Complaints', 'Returns', 'Reason', 'Rating'], 'Active products only'],
  [
    'ro',
    'Replenishment orders (RO)',
    [
      'RO number',
      'Warehouse:Pune P3 - Feeder Warehouse|Bengaluru B5 - Feeder|Mumbai M12 - Feeder Warehouse|Farukhnagar - SR|Kundli Feeder|Kolkata K6 - Feeder Warehouse|Hyderabad H3 - Feeder|Faridabad - Feeder',
      'Status:Open|Fulfilled|Expired|Cancelled',
      'RO qty',
      'GRN qty',
      'Created date',
      'Expiry date',
    ],
  ],
  ['tier', 'Seller tier', ['Current tier:Iron|Bronze|Silver|Gold|Platinum', 'Target tier:Iron|Bronze|Silver|Gold|Platinum', 'Total sales (₹)', 'Fill rate %', 'Complaint score %']],
  ['levels', 'Product expansion levels', ['Product:@product', 'Level:Launch Awaited|Trial|L1|L2|L3|L4', 'Assessment period']],
  ['cities', 'City and dark store coverage', [], 'Pick a cluster, then tick the stores where the product is live'],
  ['charges', 'Platform charges', ['Product:@product', 'Selling price (₹)', 'Quantity received', 'Storage days'], 'Fees are calculated automatically'],
  ['payments', 'Payments and billing', ['Payout date', 'Amount received (₹)', 'Invoice / note']],
];

export const BLINKIT_CLUSTERS = {
  'Cluster 1 - Pune': {
    city: 'Pune',
    warehouse: 'Pune P3 - Feeder Warehouse',
    stores: [
      'Pune Hinjewadi Wakad ES138', 'Pune Kharadi ES168', 'Pune Baner ES166', 'LT Pune Crescent Road ES181',
      'LT Pune Wakad ES174', 'Pune Undri ES118', 'LT Pune Ghorpadi BT Kawade ES178', 'Pune Chinchwad ES157',
      'Pune Wagholi 2 ES38', 'Pune Hinjawadi Megapolis ES169',
    ],
  },
  'Cluster 2 - Bengaluru': {
    city: 'Bengaluru',
    warehouse: 'Bengaluru B5 - Feeder',
    stores: [
      'LT Bengaluru HBR Layout ES333', 'LT Bengaluru JP Nagar ES323', 'Bengaluru Yelahanka Anantapura ES307',
      'LT Bengaluru Rajajinagar ES312', 'Bengaluru Devarabisanahalli ES273', 'LT Bengaluru Hulimavu ES315',
      'LT Bengaluru Frazer Town ES318', 'Bengaluru Tavarekere SG Palya ES304', 'LT Bengaluru Thanisandra Kannuru ES295',
      'Bengaluru Gopalan Colony Whitefield ES282',
    ],
  },
  'Cluster 3 - Mumbai': {
    city: 'Mumbai',
    warehouse: 'Mumbai M12 - Feeder Warehouse',
    stores: [
      'Mumbai Nahar Amritshakti ES287', 'LT Mumbai Nalasopara North ES290', 'Mumbai Dadar TT Circle ES228',
      'LT Mumbai GMLR Nahur ES294', 'Mumbai Vinay Nagar ES254', 'Mumbai Thane Ovale ES256',
      'Mumbai Koparkhairane Sec 7 ES238', 'Mumbai Nerul West ES267', 'Mumbai Nilje Palava ES278',
      'Mumbai Subhash Nagar ES273',
    ],
  },
  'Cluster 4 - HR/NCR': {
    city: 'Gurgaon',
    warehouse: 'Farukhnagar - SR',
    stores: [
      'LT Gurgaon Palam Vihar ES191', 'Gurgaon Sector 77 ES134', 'Gurgaon Sector 22 ES181',
      'Gurgaon Sector 48 ES180', 'Gurgaon Sector 33 ES104', 'Gurgaon Sector 106 ES169',
      'Gurgaon Sector 54 ES108', 'Gurgaon Nirvana Country ES44',
    ],
  },
  'Cluster 5 - Delhi/NCR': {
    city: 'Delhi',
    warehouse: 'Kundli Feeder',
    stores: [
      'Delhi Dabri ES431', 'Delhi East Patel Nagar ES484', 'Delhi Sainik Farm ES394',
      'LT Delhi Jungpura ES487', 'LT Delhi Paschim Vihar ES413', 'LT Delhi Phool Bagh ES418',
      'LT Delhi Rohini Sector 17 ES446', 'LT Delhi Shakti Vihar ES496',
    ],
  },
  'Cluster 7 - Kolkata': {
    city: 'Kolkata',
    warehouse: 'Kolkata K6 - Feeder Warehouse',
    stores: [
      'Kolkata Madhyamgram ES119', 'Kolkata NSC ES175', 'Kolkata Ruby ES126', 'LT Kolkata Ripon Street ES201',
      'Kolkata Hind Motor ES191', 'Kolkata Shibtalla ES109', 'ES Kolkata Birati ES174',
      'Kolkata South Sinthee ES108', 'LT Kolkata Central ES199',
    ],
  },
  'Cluster 8 - Chennai': {
    city: 'Chennai',
    warehouse: 'Bengaluru B5 - Feeder',
    stores: [
      'Chennai MMDA ES106', 'LT Chennai Mogapair ES104', 'Chennai Madhavaram ES110',
      'Chennai Navalur ES98', 'LT Chennai Potheri ES118', 'Chennai Adayar ES101',
    ],
  },
  'Cluster 9 - Hyderabad': {
    city: 'Hyderabad',
    warehouse: 'Hyderabad H3 - Feeder',
    stores: [
      'Hyderabad Gowlidoddy ES171', 'Hyderabad Anjaiah Nagar ES176', 'Hyderabad Attapur ES166',
      'Hyderabad Yakutpura ES179', 'Hyderabad Tirumalagiri ES168', 'Hyderabad Narsingi ES186',
      'SS Hyderabad Vijay Nagar ES175', 'Hyderabad Pbel City ES161',
    ],
  },
  'Cluster 10 - UP/NCR': {
    city: 'UP/NCR',
    warehouse: 'Faridabad - Feeder',
    stores: [
      'LT UP-NCR Avantika Colony ES220', 'LT UP-NCR Indirapuram ES233', 'ES UP-NCR Noida Sector 46 ES188',
      'UP-NCR Capetown Road ES226', 'UP-NCR Sector 141 ES217', 'SS UP-NCR Noida Ithera ES191',
      'UP-NCR Gr. Noida Delta 1 ES194',
    ],
  },
};

// Blinkit fee structure
export const INWARD_FEE = 5; // per quantity received
export const FULFILMENT_FEE = 50; // per order (one unit per order assumed)
const SLABS = [
  [300, 2],
  [400, 4],
  [500, 13],
  [700, 18],
  [900, 23],
  [1200, 27],
  [Infinity, 30],
]; // [price up to, commission %]

export function calculateBlinkitFees(row = {}) {
  const n = (v) => parseFloat(String(v ?? '').replace(/[^0-9.]/g, '')) || 0;
  const price = n(row['Selling price (₹)']);
  const qty = n(row['Quantity received']);
  const days = n(row['Storage days']);
  const rate = price ? SLABS.find(([max]) => price <= max)[1] : 0;
  const storage = Math.min(days, 30) + Math.max(Math.min(days, 60) - 30, 0) * 1.25 + Math.max(days - 60, 0) * 1.5;
  const commission = (price * rate) / 100;
  const fulfilment = price ? FULFILMENT_FEE : 0;
  const total = INWARD_FEE + storage + commission + fulfilment;
  return {
    price,
    qty,
    days,
    rate,
    storage,
    commission,
    fulfilment,
    total,
    inward: qty * INWARD_FEE,
    share: price ? (total / price) * 100 : 0,
  };
}

export function createEmptyBlinkitData() {
  const obj = {};
  BLINKIT_SECTIONS.forEach(([key]) => {
    obj[key] = { rows: [{}], shots: [], remarks: '' };
  });
  return obj;
}

export function computeBlinkitSummary(data = {}) {
  const num = (v) => parseFloat(String(v ?? '').replace(/[^0-9.-]/g, '')) || 0;
  const nonEmptyRows = (k) => (data[k]?.rows || []).filter((r) => {
    if (!r || typeof r !== 'object') return false;
    if (k === 'cities') return Boolean(r.Cluster || r.Product || (r.stores && Object.keys(r.stores).length));
    return Object.values(r).some((val) => val !== undefined && val !== null && String(val).trim() !== '');
  });

  const listing = nonEmptyRows('listing');
  const sales = nonEmptyRows('sales');
  const complaints = nonEmptyRows('complaints');
  const ro = nonEmptyRows('ro');
  const tier = nonEmptyRows('tier');
  const levels = nonEmptyRows('levels');
  const charges = nonEmptyRows('charges');
  const payments = nonEmptyRows('payments');
  const cityStoreRows = (data.cities?.rows || []).flatMap((r) =>
    Object.entries(r.stores || {}).map(([store, m]) => ({
      Product: r.Product || '',
      City: BLINKIT_CLUSTERS[r.Cluster]?.city || '',
      store,
      ...m,
    })),
  );

  const activeListings = listing.filter((r) => r.Status === 'Active' || r.Status === 'Created (Trial)').length;
  const pendingPay = listing.filter((r) => r.Status === 'Pending Pay & Submit').length;
  const drafts = listing.filter((r) => r.Status === 'Draft').length;
  const totalSales = sales.reduce((acc, r) => acc + num(r['Sales (₹)']), 0);
  const totalUnits = sales.reduce((acc, r) => acc + num(r.Units), 0);
  const totalComplaints = complaints.reduce((acc, r) => acc + num(r.Complaints), 0);
  const totalReturns = complaints.reduce((acc, r) => acc + num(r.Returns), 0);
  const complaintRate = totalUnits > 0 ? (totalComplaints / totalUnits) * 100 : null;
  const roQty = ro.reduce((acc, r) => acc + num(r['RO qty']), 0);
  const grnQty = ro.reduce((acc, r) => acc + num(r['GRN qty']), 0);
  const fillRate = roQty > 0 ? (grnQty / roQty) * 100 : null;
  const liveStores = new Set(cityStoreRows.map((c) => c.store).filter(Boolean)).size;
  const liveCities = new Set(cityStoreRows.map((c) => c.City).filter(Boolean)).size;
  const totalPaid = payments.reduce((acc, r) => acc + num(r['Amount received (₹)']), 0);
  const ageingCount = charges.filter((r) => calculateBlinkitFees(r).days > 30).length;
  const shotsCount = BLINKIT_SECTIONS.reduce((acc, [k]) => acc + (data[k]?.shots?.length || 0), 0);

  const sectionCounts = {
    listing: listing.length,
    sales: sales.length,
    complaints: complaints.length,
    ro: ro.length,
    tier: tier.length,
    levels: levels.length,
    cities: cityStoreRows.length,
    charges: charges.length,
    payments: payments.length,
  };
  const completedModules = Object.values(sectionCounts).filter((cnt) => cnt > 0).length;

  return {
    totalListings: listing.length,
    activeListings,
    pendingPay,
    drafts,
    totalSales,
    totalUnits,
    totalComplaints,
    totalReturns,
    complaintRate,
    roCount: ro.length,
    fillRate,
    currentTier: tier[0]?.['Current tier'] || '',
    targetTier: tier[0]?.['Target tier'] || '',
    liveStores,
    liveCities,
    totalPaid,
    ageingCount,
    shotsCount,
    completedModules,
    totalModules: BLINKIT_SECTIONS.length,
    completionPct: Math.round((completedModules / BLINKIT_SECTIONS.length) * 100),
    sectionCounts,
  };
}
