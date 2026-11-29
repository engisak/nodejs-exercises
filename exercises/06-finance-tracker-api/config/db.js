import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDB = async (uri = env.MONGO_URI) => {
  await mongoose.connect(uri);
  console.log(`✅ MongoDB connected (${mongoose.connection.name})`);
};
