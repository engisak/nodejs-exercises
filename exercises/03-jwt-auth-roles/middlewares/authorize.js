import { httpError } from '../utils/httpError.js';

// AUTHORIZATION: are you allowed? Use after protect, e.g. authorize('admin')
export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) {
      return next(httpError(401, 'Not authenticated')); // protect was not used before authorize
    }
    if (!roles.includes(req.user.role)) {
      return next(httpError(403, `Access denied: Requires one of [${roles.join(', ')}]`));
    }
    next();
  };
