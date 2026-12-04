// Saves uploaded pictures as small WebP files under uploads/ and removes old ones
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

// folder: 'animals', 'users' or 'site'. Returns the path saved in the database, e.g. "users/3-ab12.webp"
export async function saveImage(file, { folder, prefix, size = 1280, square = false }) {
  if (!file) throw new AppError(400, 'Fotoğraf seçin.');
  let image;
  try {
    image = await sharp(file.buffer).rotate() // .rotate() fixes sideways phone photos
      .resize(size, size, { fit: square ? 'cover' : 'inside', withoutEnlargement: !square })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    throw new AppError(400, 'Bu dosya bir fotoğraf olarak okunamadı.');
  }
  const dir = new URL(`${folder}/`, env.uploadDir);
  await fs.mkdir(dir, { recursive: true });
  const fileName = `${prefix}-${crypto.randomUUID()}.webp`; // random name: no clashes, no guessing
  await fs.writeFile(new URL(fileName, dir), image);
  return `${folder}/${fileName}`;
}

export async function removeImage(filePath) {
  if (filePath) await fs.rm(new URL(filePath, env.uploadDir), { force: true });
}

export const imageUrl = (filePath) => (filePath ? `/uploads/${filePath}` : null);
