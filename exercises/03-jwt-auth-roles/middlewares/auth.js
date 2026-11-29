import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';

// AUTHENTICATION: who are you? Verifies the JWT and attaches req.user
export const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw httpError(401, 'No token provided');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      throw httpError(401, 'Invalid or expired token');
    }

    // The token may belong to a user that has since been deleted
    const user = await User.findById(decoded.id);
    if (!user) throw httpError(401, 'User for this token no longer exists');

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};
