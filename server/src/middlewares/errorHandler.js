import { AppError } from '../utils/AppError.js';

// Unknown address
export function notFound(req, res) {
  res.status(404).json({ success: false, message: 'Böyle bir adres yok.' });
}

// Every error ends up here (Express 5 also catches errors from async functions)
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ success: false, message: err.message, errors: err.errors });
  }
  // Database rule violations we can explain to the user
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ success: false, message: 'Fotoğraf çok büyük (en fazla 15 MB).' });
  }
  // Broken JSON in the request body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Gönderilen bilgiler okunamadı.' });
  }
  // Missing or forbidden upload files, malformed addresses ("/uploads/%2e%2e/...")
  if (err.status === 403 || err.status === 404 || err instanceof URIError) {
    return res.status(404).json({ success: false, message: 'Dosya bulunamadı.' });
  }
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ success: false, message: 'Bu kayıt zaten var.' });
  }
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ success: false, message: 'Seçilen kayıt bulunamadı.' });
  }
  console.error(err); // details stay in the server log, never sent to the browser
  res.status(500).json({ success: false, message: 'Beklenmeyen bir hata oldu. Lütfen tekrar deneyin.' });
}
