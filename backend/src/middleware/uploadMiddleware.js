import crypto from 'crypto';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const UPLOAD_DIR = fileURLToPath(
  new URL('../../uploads/doctors', import.meta.url)
);

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `doctor-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 3 * 1024 * 1024, // 3 MB limit
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error(
        'Only JPG, JPEG, PNG, and WEBP image files are allowed'
      );
      err.statusCode = 400;
      cb(err);
      return;
    }
    cb(null, true);
  },
});

/**
 * Upload a validated local file to Cloudinary when credentials are configured.
 * Falls back silently to local disk storage in development.
 */
async function uploadToCloudinaryIfConfigured(file) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret || !file) {
    return null;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'queueless/doctors';
  const signaturePayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto
    .createHash('sha1')
    .update(signaturePayload)
    .digest('hex');

  const fileBuffer = await fs.promises.readFile(file.path);
  const formData = new FormData();
  formData.append(
    'file',
    new Blob([fileBuffer], { type: file.mimetype || 'image/jpeg' }),
    file.originalname || file.filename
  );
  formData.append('api_key', apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('folder', folder);
  formData.append('signature', signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    { method: 'POST', body: formData }
  );

  const result = await response.json();
  if (!response.ok || !result?.secure_url) {
    throw new Error(
      result?.error?.message || 'Cloudinary image upload failed'
    );
  }

  // Remove temporary local file after successful persistent upload
  await fs.promises.unlink(file.path).catch(() => {});
  return result.secure_url;
}

/**
 * Accepts multipart/form-data with optional `profileImage` file,
 * or passes straight through for standard application/json requests.
 */
export function uploadDoctorPhoto(req, res, next) {
  const contentType = req.headers['content-type'] || '';
  if (!contentType.includes('multipart/form-data')) {
    next();
    return;
  }

  upload.single('profileImage')(req, res, async (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        err.statusCode = 400;
        err.message = 'Profile photograph must be 3 MB or smaller';
      } else if (!err.statusCode) {
        err.statusCode = 400;
      }
      next(err);
      return;
    }

    try {
      const cloudinaryUrl = await uploadToCloudinaryIfConfigured(req.file);
      if (cloudinaryUrl) {
        req.file.cloudinaryUrl = cloudinaryUrl;
      }
      next();
    } catch (uploadErr) {
      uploadErr.statusCode = 502;
      next(uploadErr);
    }
  });
}
