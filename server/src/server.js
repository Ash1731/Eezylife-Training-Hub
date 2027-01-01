import 'dotenv/config';            // must be first so env vars exist for all modules
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import trainingRoutes from './routes/trainings.js';
import meetingRoutes from './routes/meetings.js';
import amazonRoutes, { readExtensionMeta } from './routes/amazon.js';
import accountAuditRoutes from './routes/accountAudits.js';
import { startJobs } from './jobs/scheduler.js';

const app = express();
app.use(helmet());
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true);
    if (allowedOrigins.includes(origin) || origin.startsWith('chrome-extension://')) {
      return cb(null, true);
    }
    return cb(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: false }));

app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 30 }), authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/trainings', trainingRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/amazon', amazonRoutes);
app.use('/api/account-audits', accountAuditRoutes);

app.get('/api/health', (req, res) => {
  const extMeta = readExtensionMeta();
  res.json({ ok: true, version: extMeta.version, features: ['mrp', 'bsrSubRank', 'bulk-delete', 'stockStatus', 'blinkitAudit', 'autoUpdate'], ts: Date.now() });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

await mongoose.connect(process.env.MONGO_URI);
console.log('MongoDB connected');
startJobs();
app.listen(process.env.PORT || 5000, () => console.log('API running on port', process.env.PORT || 5000));
