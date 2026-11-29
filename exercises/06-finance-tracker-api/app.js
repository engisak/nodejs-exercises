import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';

import { env, isProduction } from './config/env.js';
import { swaggerSpec } from './config/swagger.js';
import { apiLimiter } from './middlewares/rateLimiter.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';

import authRoutes from './routes/auth.js';
import transactionRoutes from './routes/transactions.js';
import categoryRoutes from './routes/categories.js';
import uploadRoutes from './routes/upload.js';
import adminRoutes from './routes/admin.js';

const app = express();

// Render (and most hosts) sit behind a proxy: needed so rate limiting sees the real client IP
app.set('trust proxy', 1);

// ---- Security ----
app.use(helmet()); // secure headers, hides X-Powered-By
const origins = env.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean);
app.use(cors({ origin: origins.includes('*') ? '*' : origins }));
app.use(apiLimiter); // 100 requests / 15 min per IP (configurable)

// ---- Logging ----
if (env.NODE_ENV === 'development') app.use(morgan('dev'));
else if (isProduction) app.use(morgan('combined'));

// ---- Body parsing ----
app.use(express.json({ limit: '10kb' })); // reject huge JSON bodies

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check (used by Render)
 *     tags: [System]
 *     responses:
 *       200:
 *         description: API and database status
 */
app.get('/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({ success: dbUp, status: dbUp ? 'ok' : 'database unavailable', uptime: Math.round(process.uptime()) });
});

app.get('/', (req, res) => {
  res.json({ success: true, message: 'Personal Finance Tracker API', docs: '/docs' });
});

// ---- Docs ----
app.get('/docs.json', (req, res) => res.json(swaggerSpec));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'Finance Tracker API Docs',
  swaggerOptions: { persistAuthorization: true }, // keep the token after a page refresh
}));

// ---- Routes ----
app.use('/auth', authRoutes);
app.use('/transactions', transactionRoutes);
app.use('/categories', categoryRoutes);
app.use('/upload', uploadRoutes);
app.use('/admin', adminRoutes);

// ---- Errors (always last) ----
app.use(notFound);
app.use(errorHandler);

export default app;
