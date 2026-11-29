import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

const tooMany = (message) => ({ success: false, status: 429, message });

// Every route: stops spam / simple DoS
export const apiLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: env.RATE_LIMIT_MAX,
  standardHeaders: 'draft-8', // RateLimit header tells clients how many requests are left
  legacyHeaders: false,
  message: tooMany('Too many requests. Please try again later.'),
});

// Login/register only: much stricter, stops password brute-force
export const authLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: tooMany('Too many login attempts. Please try again in 15 minutes.'),
});
