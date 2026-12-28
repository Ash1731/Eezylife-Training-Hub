import mongoose from 'mongoose';

const brandMeetingSchema = new mongoose.Schema({
  brandName: { type: String, required: true, trim: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  frequency: { type: String, enum: ['weekly', 'monthly'], default: 'weekly' },
  meetingDate: { type: Date, required: true },
  status: {
    type: String,
    enum: ['scheduled', 'completed', 'rescheduled', 'missed'],
    default: 'scheduled',
  },
  meetingLink: { type: String, default: '', trim: true },
  secondaryEmail: { type: String, default: '', lowercase: true, trim: true },
  agenda: { type: String, default: '', trim: true },
  notes: { type: String, default: '', trim: true },
  actionItems: {
    type: [
      {
        text: { type: String, required: true, trim: true },
        done: { type: Boolean, default: false },
      },
    ],
    default: [],
  },
  lastCompletedAt: { type: Date, default: null },
  remarkStatus: {
    type: String,
    enum: ['pending', 'done', 'not_done'],
    default: 'pending',
  },
  remarkReason: { type: String, default: '', trim: true },
  remarkUpdatedAt: { type: Date, default: null },
  reminderSentAt: { type: Date, default: null },
  reminderCount: { type: Number, default: 0 },
  dayBeforeSlot1SentAt: { type: Date, default: null },
  dayBeforeSlot2SentAt: { type: Date, default: null },
}, { timestamps: true });

brandMeetingSchema.index({ owner: 1, meetingDate: 1 });
brandMeetingSchema.index({ frequency: 1, status: 1 });

export default mongoose.model('BrandMeeting', brandMeetingSchema);
