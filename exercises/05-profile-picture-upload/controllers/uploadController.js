import { httpError } from '../utils/httpError.js';

// POST /upload/profile-picture  (protect + multer have already run)
export const profilePictureUpload = async (req, res, next) => {
  try {
    if (!req.file) throw httpError(400, 'No file uploaded');

    // multer-storage-cloudinary puts the public Cloudinary URL in req.file.path
    const fileUrl = req.file.path;

    // Save it on the logged-in user so GET /auth/profile shows the picture
    req.user.profilePicture = fileUrl;
    await req.user.save();

    res.status(201).json({ success: true, fileUrl });
  } catch (err) {
    next(err);
  }
};
