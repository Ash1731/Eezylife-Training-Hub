import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  actorName: { type: String, default: 'System' },
  actorEmail: { type: String, default: '' },
  actorRole: { type: String, default: 'system' },
  action: { type: String, required: true, index: true },
  category: {
    type: String,
    enum: ['auth', 'employee', 'training', 'compliance', 'meeting', 'amazon', 'system'],
    default: 'system',
    index: true,
  },
  targetType: { type: String, default: '' },
  targetLabel: { type: String, default: '' },
  details: { type: String, default: '' },
  ip: { type: String, default: '' },
}, { timestamps: true });

auditLogSchema.index({ createdAt: -1 });

export default mongoose.model('AuditLog', auditLogSchema);
