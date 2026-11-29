import express from 'express';
import { uploadProfilePicture } from '../controllers/uploadController.js';
import { protect } from '../middlewares/auth.js';
import { uploadImage, requireCloudinary } from '../middlewares/upload.js';

const router = express.Router();

/**
 * @swagger
 * /upload/profile-picture:
 *   post:
 *     summary: Upload my profile picture (jpg, jpeg, png · max 2 MB)
 *     description: Stored on Cloudinary in `profile_pictures/`. A new upload replaces the old picture.
 *     tags: [Upload]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file]
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Uploaded
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 fileUrl:
 *                   type: string
 *                   example: https://res.cloudinary.com/demo/image/upload/profile_pictures/user_665a.png
 *       400:
 *         description: No file, wrong type, too large or wrong field name
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       503:
 *         description: Cloudinary is not configured on the server
 */
// protect first: no file is accepted from someone who isn't logged in
router.post('/profile-picture', protect, requireCloudinary, uploadImage.single('file'), uploadProfilePicture);

export default router;
