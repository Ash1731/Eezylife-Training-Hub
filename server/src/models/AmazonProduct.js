import mongoose from 'mongoose';

const amazonProductSchema = new mongoose.Schema({
  brandName: { type: String, required: true, trim: true },
  asin: { type: String, required: true, uppercase: true, trim: true },
  title: { type: String, required: true, trim: true },
  imageUrl: { type: String, default: '', trim: true },
  category: { type: String, default: 'Home & Kitchen', trim: true },
  fulfillment: { type: String, enum: ['FBA', 'Easy Ship', 'Self Ship'], default: 'FBA' },
  sellingPrice: { type: Number, default: 0, min: 0 },
  cogs: { type: Number, default: 0, min: 0 },
  referralPct: { type: Number, default: 12, min: 0, max: 100 },
  shippingFee: { type: Number, default: 65, min: 0 },
  gstPct: { type: Number, default: 18, min: 0, max: 100 },
  miscFee: { type: Number, default: 20, min: 0 },
  bsr: { type: Number, default: 0, min: 0 },
  rating: { type: Number, default: 4.2, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0, min: 0 },
  imageCount: { type: Number, default: 5, min: 0, max: 20 },
  hasAPlus: { type: Boolean, default: false },
  bullets: { type: [String], default: [] },
  description: { type: String, default: '', trim: true },
  keywords: { type: [String], default: [] },
  notes: { type: String, default: '', trim: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

amazonProductSchema.index({ brandName: 1, asin: 1 });
amazonProductSchema.index({ owner: 1 });

export default mongoose.model('AmazonProduct', amazonProductSchema);
