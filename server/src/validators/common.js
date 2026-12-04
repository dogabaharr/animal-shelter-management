// Small building blocks shared by all validators
import { z } from 'zod';

// Turkish fallback messages, so the user never sees Zod's English defaults
z.config(z.locales.tr());
z.config({ customError: (issue) => (issue.input === undefined ? 'Bu alanı doldurun.' : undefined) });

// Local date "2026-12-04" (toISOString would give the UTC date, one day behind after midnight in Turkey)
export function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tarih seçin.');
export const pastDate = (label) => isoDate.refine((d) => d <= today(), `${label} bugünden sonra olamaz.`);
export const optionalText = (max) => z.string().trim().max(max, `En fazla ${max} karakter yazabilirsiniz.`).optional()
  .transform((v) => (v ? v : null)); // empty text is saved as NULL
export const phone = z.string().trim()
  .transform((v) => v.replace(/[\s()-]/g, ''))                 // "0555 111 22 33" -> "05551112233"
  .refine((v) => v === '' || /^\+?\d{10,13}$/.test(v), 'Telefon numarası geçersiz.')
  .optional()
  .transform((v) => (v ? v : null));
export const money = z.coerce.number({ message: 'Tutar girin.' }).positive('Tutar sıfırdan büyük olmalı.').max(10000000, 'Tutar çok büyük.');
