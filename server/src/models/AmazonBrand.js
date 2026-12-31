import mongoose from 'mongoose';

const amazonBrandSchema = new mongoose.Schema({
  brandKey: { type: String, required: true, unique: true, lowercase: true, trim: true },
  brandName: { type: String, required: true, trim: true, maxlength: 120 },
  logoDataUrl: { type: String, default: '' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

export default mongoose.model('AmazonBrand', amazonBrandSchema);
