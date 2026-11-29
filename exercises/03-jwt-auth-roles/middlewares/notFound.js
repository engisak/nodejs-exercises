import { httpError } from '../utils/httpError.js';

// Runs only when no route above matched the request
export const notFound = (req, res, next) => {
  next(httpError(404, `Route ${req.method} ${req.originalUrl} not found`));
};
