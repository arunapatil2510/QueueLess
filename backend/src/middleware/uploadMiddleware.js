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
 * Accepts multipart/form-data with optional `profileImage` file,
 * or passes straight through for standard application/json requests.
 */
export function uploadDoctorPhoto(req, res, next) {
  const contentType = req.headers['content-type'] || '';
  if (!contentType.includes('multipart/form-data')) {
    next();
    return;
  }

  upload.single('profileImage')(req, res, (err) => {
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
    next();
  });
}
