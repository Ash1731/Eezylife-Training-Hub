import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from './src/models/User.js';

await mongoose.connect(process.env.MONGO_URI);
const email = process.env.ADMIN_EMAIL?.toLowerCase();
if (!email || !process.env.ADMIN_PASSWORD) {
  console.log('Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env first');
} else if (await User.findOne({ email })) {
  console.log('Admin already exists');
} else {
  await User.create({
    name: 'Admin', email, role: 'admin', mustChangePassword: false,
    passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12),
  });
  console.log('Admin created:', email);
}
await mongoose.disconnect();
