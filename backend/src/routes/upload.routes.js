import express from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { protect, restrictTo } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { successResponse } from '../utils/apiResponse.js';
import dotenv from 'dotenv';
import {AppError} from '../middleware/errorHandler.js';

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const router = express.Router();
function validateFile(file){if(!file)throw new AppError('Choose an allowed file',400);const b=file.buffer;const type=file.mimetype;const valid=type==='image/jpeg'?b[0]===255&&b[1]===216&&b[2]===255:type==='image/png'?b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):type==='image/webp'?b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP':type==='video/mp4'?b.toString('ascii',4,8)==='ftyp':type==='video/webm'?b.subarray(0,4).equals(Buffer.from([26,69,223,163])):false;if(!valid)throw new AppError('File signature does not match allowed format',400);}
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => cb(null, file.fieldname === 'image' ? ['image/jpeg','image/png','image/webp'].includes(file.mimetype) : ['video/mp4','video/webm'].includes(file.mimetype)),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MiB
});

// Upload image (thumbnail)
router.post('/image', protect, upload.single('image'), asyncHandler(async (req, res) => {
  validateFile(req.file);

  const b64 = Buffer.from(req.file.buffer).toString('base64');
  const dataURI = `data:${req.file.mimetype};base64,${b64}`;

  const result = await cloudinary.uploader.upload(dataURI, {
    folder: 'lms-pro/thumbnails',
    transformation: [{ width: 1280, height: 720, crop: 'fill' }],
  });

  successResponse(res, {
    url: result.secure_url,
    publicId: result.public_id,
  }, 'Image uploaded');
}));

// Upload video
router.post('/video', protect, restrictTo('instructor', 'admin'), upload.single('video'), asyncHandler(async (req, res) => {
  validateFile(req.file);

  const b64 = Buffer.from(req.file.buffer).toString('base64');
  const dataURI = `data:${req.file.mimetype};base64,${b64}`;

  const result = await cloudinary.uploader.upload(dataURI, {
    resource_type: 'video',
    folder: 'lms-pro/videos',
    eager: [{ format: 'mp4', quality: 'auto' }],
    eager_async: true,
  });

  successResponse(res, {
    url: result.secure_url,
    publicId: result.public_id,
    duration: Math.round(result.duration || 0),
    thumbnail: result.secure_url.replace(/\.[^/.]+$/, '.jpg'),
  }, 'Video uploaded');
}));

// Delete from cloudinary
router.delete('/delete', protect, restrictTo('admin'), asyncHandler(async (req, res) => {
  const { publicId, resourceType = 'image' } = req.body;
  if(typeof publicId!=='string'||!/^lms-pro\/(thumbnails|videos)\/[a-zA-Z0-9_-]+$/.test(publicId)||!['image','video'].includes(resourceType))throw new AppError('Invalid media identifier',400);
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  successResponse(res, null, 'Deleted');
}));

export default router;