import mongoose from 'mongoose';

const quizSchema = new mongoose.Schema({
  question: { type: String, required: true },
  options: { type: [String], validate: v => v.length >= 2 },
  answerIndex: { type: Number, required: true }, // never sent to employees
});

const commentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userName: { type: String, required: true },
  userRole: { type: String, default: 'employee' },
  text: { type: String, required: true, trim: true, maxlength: 800 },
}, { timestamps: true });

const trainingSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  topic: { type: String, required: true, trim: true },
  points: { type: Number, default: 10, min: 0 },
  provider: { type: String, enum: ['onedrive', 'youtube', 'gdrive'], default: 'onedrive' },
  embedUrl: { type: String, required: true },
  originalUrl: { type: String, default: '' },
  thumbnailUrl: { type: String, default: '' },
  scheduledAt: { type: Date, required: true },
  windowEnd: { type: Date, required: true },
  passMark: { type: Number, default: 70 },
  quiz: { type: [quizSchema], default: [] },
  views: { type: Number, default: 0 },
  likes: { type: [mongoose.Schema.Types.ObjectId], ref: 'User', default: [] },
  comments: { type: [commentSchema], default: [] },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  submittedByRole: { type: String, enum: ['admin', 'employee'], default: 'admin' },
}, { timestamps: true });

export default mongoose.model('Training', trainingSchema);
