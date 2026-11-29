import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { httpError } from '../utils/httpError.js';

// AUTHENTICATION: verifies "Authorization: Bearer <token>" and attaches req.user
// (Express 5 forwards errors thrown in async middleware to the error handler automatically)
export const protect = async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw httpError(401, 'No token provided');

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw httpError(401, 'Invalid or expired token');
  }

  const user = await User.findById(payload.id);
  if (!user) throw httpError(401, 'User for this token no longer exists');

  req.user = user;
  next();
};

// AUTHORIZATION: use after protect, e.g. authorize('admin')
export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(httpError(401, 'Not authenticated'));
    if (!roles.includes(req.user.role)) {
      return next(httpError(403, `Access denied: Requires one of [${roles.join(', ')}]`));
    }
    next();
  };
