import 'dotenv/config'; // must be the first import
import express from 'express';
import mongoose from 'mongoose';

import authRoutes from './routes/auth.js';
import uploadRoutes from './routes/upload.js';
import { logger } from './middlewares/logger.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { isCloudinaryConfigured } from './utils/cloudinary.js';

// Fail fast if required config is missing
for (const key of ['MONGO_URI', 'JWT_SECRET']) {
  if (!process.env[key]) {
    console.error(`❌ Missing ${key} in .env`);
    process.exit(1);
  }
}
if (!isCloudinaryConfigured) {
  console.warn('⚠️  Cloudinary keys missing in .env, so uploads will return 503 until they are added');
}

const app = express();
const PORT = process.env.PORT || 5002;

app.use(express.json());
app.use(logger);

app.get('/', (req, res) => res.json({ message: 'Upload API is running' }));
app.use('/auth', authRoutes); // register / login to get a token
app.use('/upload', uploadRoutes);

app.use(notFound);
app.use(errorHandler);

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });
