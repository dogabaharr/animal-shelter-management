// Receives one photo from a form. Kept in memory, then shrunk by sharp before saving.
import multer from 'multer';
import { AppError } from '../utils/AppError.js';

export const uploadPhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 }, // 15 MB is more than any phone photo
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|heic|heif)$/.test(file.mimetype)) cb(null, true);
    else cb(new AppError(400, 'Sadece fotoğraf yükleyebilirsiniz (JPG, PNG, WebP).'));
  },
}).single('photo');
