import { uploadBuffer } from '../config/cloudinary.js';
import { httpError } from '../utils/httpError.js';

// POST /upload/profile-picture  (form-data field "file")
export const uploadProfilePicture = async (req, res) => {
  if (!req.file) throw httpError(400, 'No file uploaded');

  const result = await uploadBuffer(req.file.buffer, {
    folder: 'profile_pictures',
    public_id: `user_${req.user._id}`, // one picture per user: a new upload replaces the old one
    overwrite: true,
    invalidate: true, // clear Cloudinary's CDN cache for the old picture
    resource_type: 'image', // Cloudinary rejects files that aren't real images
    transformation: [{ width: 500, height: 500, crop: 'fill', gravity: 'face' }],
  });

  req.user.profilePicture = result.secure_url;
  await req.user.save();

  res.status(201).json({ success: true, fileUrl: result.secure_url });
};
