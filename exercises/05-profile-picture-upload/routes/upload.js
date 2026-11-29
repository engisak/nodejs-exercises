import express from 'express';
import { protect } from '../middlewares/auth.js';
import { requireCloudinary } from '../middlewares/requireCloudinary.js';
import { uploadProfilePicture } from '../middlewares/upload.js';
import { profilePictureUpload } from '../controllers/uploadController.js';

const router = express.Router();

// Order matters: check the token BEFORE accepting (and uploading) any file
router.post(
  '/profile-picture',
  protect,
  requireCloudinary,
  uploadProfilePicture.single('file'), // form-data key must be "file"
  profilePictureUpload
);

export default router;
