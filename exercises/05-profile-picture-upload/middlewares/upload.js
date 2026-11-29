import path from 'node:path';
import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import cloudinary from '../utils/cloudinary.js';
import { httpError } from '../utils/httpError.js';

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png'];
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'];
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

// Files go straight to Cloudinary, into the "profile_pictures" folder
const profilePictureStorage = new CloudinaryStorage({
  cloudinary,
  params: (req, file) => ({
    folder: 'profile_pictures',
    allowed_formats: ['jpg', 'jpeg', 'png'], // Cloudinary double-checks the format too
    public_id: `user_${req.user._id}_${Date.now()}`, // protect runs first, so req.user exists
    transformation: [{ width: 500, height: 500, crop: 'limit' }], // keep profile pictures small
  }),
});

// Reject wrong file types BEFORE anything is sent to Cloudinary
const imageFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_EXTENSIONS.includes(ext) && ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(null, true);
  }
  cb(httpError(400, 'Only .jpg, .jpeg and .png images are allowed'));
};

export const uploadProfilePicture = multer({
  storage: profilePictureStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
});
