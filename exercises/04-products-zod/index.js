import 'dotenv/config'; // must be the first import
import express from 'express';
import mongoose from 'mongoose';

import productRoutes from './routes/products.js';
import { logger } from './middlewares/logger.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 5001;

app.use(express.json());
app.use(logger);

app.get('/', (req, res) => res.json({ success: true, message: 'Products API is running' }));
app.use('/products', productRoutes);

app.use(notFound); // no route matched
app.use(errorHandler); // must be last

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
