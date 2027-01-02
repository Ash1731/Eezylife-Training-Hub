import mongoose from 'mongoose';

const deliveryTimelineSchema = new mongoose.Schema({
  stateCode: { type: String, trim: true, uppercase: true, default: '' },
  stateName: { type: String, trim: true, default: '' },
  capital: { type: String, trim: true, default: '' },
  pin: { type: String, trim: true, default: '' },
  etaLabel: { type: String, trim: true, default: '' },
  days: { type: Number, default: null },
  stockText: { type: String, trim: true, default: '' },
  soldBy: { type: String, trim: true, default: '' },
  price: { type: Number, default: 0 },
  checkedAt: { type: String, trim: true, default: '' },
}, { _id: false });

const adsKeywordSchema = new mongoose.Schema({
  term: { type: String, trim: true, default: '' },
  matchType: { type: String, trim: true, default: 'Exact' },
  minBid: { type: Number, default: 0 },
  maxBid: { type: Number, default: 0 },
  suggestedBid: { type: Number, default: 0 },
  kwDailyBudget: { type: Number, default: 0 },
  estClicks: { type: Number, default: 0 },
  priority: { type: String, trim: true, default: 'Scale' },
}, { _id: false });

const adsFormatSchema = new mongoose.Schema({
  code: { type: String, trim: true, default: '' },
  name: { type: String, trim: true, default: '' },
  status: { type: String, trim: true, default: '' },
  detected: { type: Boolean, default: false },
  sharePct: { type: Number, default: 0 },
  budget: { type: Number, default: 0 },
  bidRange: { type: String, trim: true, default: '' },
  suggestedBid: { type: Number, default: 0 },
  placement: { type: String, trim: true, default: '' },
  note: { type: String, trim: true, default: '' },
}, { _id: false });

const reverseAdCheckSchema = new mongoose.Schema({
  keyword: { type: String, trim: true, default: '' },
  isSponsored: { type: Boolean, default: false },
  sponsoredPos: { type: Number, default: 0 },
  organicPos: { type: Number, default: 0 },
  totalSpAds: { type: Number, default: 0 },
  adFormats: { type: [String], default: [] },
  estBid: { type: Number, default: 0 },
  counterAction: { type: String, trim: true, default: '' },
  checkedAt: { type: String, trim: true, default: '' },
}, { _id: false });

const adsAnalysisSchema = new mongoose.Schema({
  detectedAdTypes: { type: [String], default: [] },
  placement: { type: String, trim: true, default: '' },
  competitionLevel: { type: String, trim: true, default: '' },
  searchQuery: { type: String, trim: true, default: '' },
  targetAcos: { type: Number, default: 18 },
  cvrPct: { type: Number, default: 10 },
  breakEvenAcos: { type: Number, default: 22 },
  maxBreakEvenCpc: { type: Number, default: 0 },
  suggestedBid: { type: Number, default: 0 },
  estDailyBudget: { type: Number, default: 0 },
  adFormats: { type: [adsFormatSchema], default: [] },
  topKeywords: { type: [adsKeywordSchema], default: [] },
  reverseChecks: { type: [reverseAdCheckSchema], default: [] },
}, { _id: false });

const amazonProductSchema = new mongoose.Schema({
  brandName: { type: String, required: true, trim: true },
  asin: { type: String, required: true, uppercase: true, trim: true },
  title: { type: String, required: true, trim: true },
  imageUrl: { type: String, default: '', trim: true },
  category: { type: String, default: 'Home & Kitchen', trim: true },
  fulfillment: { type: String, enum: ['FBA', 'Easy Ship', 'Self Ship'], default: 'FBA' },
  sellingPrice: { type: Number, default: 0, min: 0 },
  mrp: { type: Number, default: 0, min: 0 },
  discountPct: { type: Number, default: 0, min: 0, max: 100 },
  stockStatus: { type: String, enum: ['in_stock', 'out_of_stock', 'no_buybox'], default: 'in_stock' },
  hasBuyBox: { type: Boolean, default: true },
  stockText: { type: String, default: 'In stock', trim: true },
  soldBy: { type: String, default: '', trim: true },
  sellerCount: { type: Number, default: 1, min: 0 },
  cogs: { type: Number, default: 0, min: 0 },
  referralPct: { type: Number, default: 12, min: 0, max: 100 },
  shippingFee: { type: Number, default: 65, min: 0 },
  gstPct: { type: Number, default: 18, min: 0, max: 100 },
  miscFee: { type: Number, default: 20, min: 0 },
  bsr: { type: Number, default: 0, min: 0 },
  bsrCategory: { type: String, default: '', trim: true },
  bsrSubRank: { type: Number, default: 0, min: 0 },
  bsrSubCategory: { type: String, default: '', trim: true },
  isBestSeller: { type: Boolean, default: false },
  bestSellerBadge: { type: String, default: '', trim: true },
  boughtText: { type: String, default: '', trim: true },
  rating: { type: Number, default: 4.2, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0, min: 0 },
  imageCount: { type: Number, default: 5, min: 0, max: 20 },
  hasVideo: { type: Boolean, default: false },
  hasAPlus: { type: Boolean, default: false },
  aPlusImageCount: { type: Number, default: 0, min: 0 },
  hasBrandStore: { type: Boolean, default: false },
  brandStoreUrl: { type: String, default: '', trim: true },
  hasBrandStory: { type: Boolean, default: false },
  variations: { type: Number, default: 1, min: 1 },
  etaLabel: { type: String, default: '', trim: true },
  locationLabel: { type: String, default: '', trim: true },
  deliveryTimelines: { type: [deliveryTimelineSchema], default: [] },
  bullets: { type: [String], default: [] },
  description: { type: String, default: '', trim: true },
  keywords: { type: [String], default: [] },
  adsAnalysis: { type: adsAnalysisSchema, default: undefined },
  notes: { type: String, default: '', trim: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

amazonProductSchema.index({ brandName: 1, asin: 1 });
amazonProductSchema.index({ owner: 1 });

export default mongoose.model('AmazonProduct', amazonProductSchema);
