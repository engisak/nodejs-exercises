import 'dotenv/config'; // must be the first import
import express from 'express';
import mongoose from 'mongoose';

import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import { logger } from './middlewares/logger.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';

// Fail fast if required config is missing
for (const key of ['MONGO_URI', 'JWT_SECRET']) {
  if (!process.env[key]) {
    console.error(`❌ Missing ${key} in .env`);
    process.exit(1);
  }
}

const app = express();
const PORT = process.env.PORT || 5000;

// 1. Parse JSON body
app.use(express.json());

// 2. Log every request
app.use(logger);

// 3. Routes
app.get('/', (req, res) => res.json({ message: 'Auth API is running' }));
app.use('/auth', authRoutes);
app.use('/admin', adminRoutes);

// 4. No route matched -> 404
app.use(notFound);

// 5. Every error ends up here (must be last)
app.use(errorHandler);

// 6. Connect DB, then start server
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
