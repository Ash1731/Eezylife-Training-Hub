import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['admin', 'employee'], default: 'employee' },
  department: { type: String, default: '' },
  designation: { type: String, default: '' },
  manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  managerName: { type: String, default: '', trim: true },
  assignedTopic: { type: String, default: '' },
  trainingDate: { type: Date },
  managedAccounts: {
    type: [
      {
        accountName: { type: String, default: '', trim: true },
        name: { type: String, required: true, trim: true },
        category: { type: String, enum: ['ecommerce', 'quickcommerce', 'other'], default: 'ecommerce' },
      },
    ],
    default: [],
  },
  tempPassword: { type: String, default: '' },
  welcomeEmailSentAt: { type: Date },
  active: { type: Boolean, default: true },
  mustChangePassword: { type: Boolean, default: true },
  extensionStatus: {
    connected: { type: Boolean, default: false },
    version: { type: String, default: '' },
    lastSeenAt: { type: Date, default: null },
    lastAsin: { type: String, default: '' },
    source: { type: String, default: '' }, // 'userscript' | 'extension'
    auditCount: { type: Number, default: 0 },
  },
}, { timestamps: true });

export default mongoose.model('User', userSchema);
