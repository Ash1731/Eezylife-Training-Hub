import mongoose from 'mongoose';

const assignmentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  training: { type: mongoose.Schema.Types.ObjectId, ref: 'Training', required: true },
  source: { type: String, enum: ['assigned', 'submitted'], default: 'assigned' },
  status: { type: String, enum: ['pending', 'completed', 'missed'], default: 'pending' },
  quizScore: Number,
  pointsEarned: { type: Number, default: 0 },
  attempts: { type: Number, default: 0 },
  reminderSentAt: Date,
  completedAt: Date,
}, { timestamps: true });

assignmentSchema.index({ user: 1, training: 1 }, { unique: true });

export default mongoose.model('Assignment', assignmentSchema);
