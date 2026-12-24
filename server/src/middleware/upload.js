import multer from 'multer';
import { MAX_PHOTOS } from '../models/Report.js';
import { AppError } from '../utils/AppError.js';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const unsupportedType = () =>
  new AppError(415, 'UNSUPPORTED_FILE_TYPE', 'Photos must be JPEG, PNG or WebP images');

// The client-declared MIME type is only a first filter; the file's own bytes decide.
export function detectImageExtension(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (buffer.subarray(0, 8).equals(PNG_SIGNATURE)) return 'png';
  if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') {
    return 'webp';
  }
  return null;
}

// Files stay in memory until the whole request has been validated, so a rejected
// request never leaves files on disk.
const parsePhotos = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: MAX_PHOTOS, fields: 20 },
  fileFilter: (req, file, accept) =>
    ALLOWED_MIME_TYPES.has(file.mimetype) ? accept(null, true) : accept(unsupportedType()),
}).array('photos', MAX_PHOTOS);

export function receivePhotos(req, res, next) {
  parsePhotos(req, res, (err) => {
    if (err) return next(err);

    for (const file of req.files ?? []) {
      file.extension = detectImageExtension(file.buffer);
      if (!file.extension) return next(unsupportedType());
    }
    next();
  });
}
