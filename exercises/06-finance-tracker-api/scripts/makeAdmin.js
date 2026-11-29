// Promote an existing user to admin:  npm run make-admin -- ayaan@example.com
// (Uses MONGO_URI from .env — point it at Atlas to promote a user on the live database.)
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

const email = process.argv[2]?.toLowerCase().trim();
if (!email) {
  console.error('Usage: npm run make-admin -- <email>');
  process.exit(1);
}

await connectDB();
const user = await User.findOneAndUpdate({ email }, { role: 'admin' }, { returnDocument: 'after' });
console.log(user ? `✅ ${user.email} is now an admin` : `❌ No user with email ${email}`);
await mongoose.connection.close();
process.exit(user ? 0 : 1);
