import { isCloudinaryConfigured } from '../utils/cloudinary.js';
import { httpError } from '../utils/httpError.js';

// Clear error instead of a confusing Cloudinary failure when .env keys are missing
export const requireCloudinary = (req, res, next) => {
  if (!isCloudinaryConfigured) {
    return next(httpError(503, 'File uploads are not configured on the server (missing Cloudinary keys)'));
  }
  next();
};
