import mongoose from 'mongoose';
import { env } from './config/env.js'; // validates .env first (exits on bad config)
import { connectDB } from './config/db.js';
import { isCloudinaryConfigured } from './config/cloudinary.js';
import app from './app.js';

if (env.NODE_ENV !== 'production') {
  console.log('👨‍💻 Development mode: logs and debug info enabled');
}
if (!isCloudinaryConfigured) {
  console.warn('⚠️  Cloudinary keys are missing: POST /upload/profile-picture will return 503');
}

try {
  await connectDB();
} catch (err) {
  console.error('❌ MongoDB connection error:', err.message);
  process.exit(1);
}

const server = app.listen(env.PORT, () => {
  console.log(`🚀 Server running on http://localhost:${env.PORT}`);
  console.log(`📘 Docs: http://localhost:${env.PORT}/docs`);
});

// Graceful shutdown: Render sends SIGTERM on every deploy/restart
const shutdown = (signal) => {
  console.log(`${signal} received, closing server...`);
  server.close(async () => {
    await mongoose.connection.close();
    process.exit(0);
  });
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
