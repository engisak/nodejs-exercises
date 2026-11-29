import path from 'node:path';
import multer from 'multer';
import { isCloudinaryConfigured } from '../config/cloudinary.js';
import { httpError } from '../utils/httpError.js';

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png'];
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'];

// memoryStorage: the file stays in RAM (req.file.buffer) and the controller streams it to Cloudinary.
// Nothing is written to disk — important on Render, whose disk is wiped on every deploy.
export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 }, // 2 MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_EXTENSIONS.includes(ext) && ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(null, true);
    }
    cb(httpError(400, 'Only .jpg, .jpeg and .png images are allowed'));
  },
});

export const requireCloudinary = (req, res, next) => {
  if (!isCloudinaryConfigured) {
    return next(httpError(503, 'File uploads are not configured on the server'));
  }
  next();
};
