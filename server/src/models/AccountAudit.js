import mongoose from 'mongoose';

const accountAuditSchema = new mongoose.Schema({
  accountName: { type: String, required: true, trim: true, maxlength: 140 },
  platform: { type: String, default: 'amazon', trim: true, lowercase: true, maxlength: 40 },
  auditor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  auditorName: { type: String, default: '', trim: true, maxlength: 120 },
  channels: {
    ecom: { type: Boolean, default: true },
    quick: { type: Boolean, default: false },
    social: { type: Boolean, default: false },
  },
  // Map of sectionTitle -> { status, values, remarks, owner, priority, dueDate, shots }
  sections: { type: mongoose.Schema.Types.Mixed, default: {} },
  healthScore: { type: Number, default: null },
  ratedCount: { type: Number, default: 0 },
  totalSections: { type: Number, default: 16 },
  counts: {
    good: { type: Number, default: 0 },
    needsWork: { type: Number, default: 0 },
    critical: { type: Number, default: 0 },
  },
  screenshotCount: { type: Number, default: 0 },
}, { timestamps: true });

accountAuditSchema.index({ updatedAt: -1 });
accountAuditSchema.index({ auditor: 1, updatedAt: -1 });

export default mongoose.model('AccountAudit', accountAuditSchema);
