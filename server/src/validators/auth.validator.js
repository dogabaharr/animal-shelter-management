import { z } from 'zod';
import { phone } from './common.js';

const requiredPhone = phone.refine((v) => v !== null, 'Telefon numarası yazın.');
const newPassword = z.string().min(8, 'Şifre en az 8 karakter olmalı.').max(72, 'Şifre en fazla 72 karakter olabilir.');

export const loginSchema = z.object({
  phone: requiredPhone,
  password: z.string().min(1, 'Şifrenizi yazın.'),
});

export const setupSchema = z.object({
  fullName: z.string().trim().min(2, 'Adınızı yazın.').max(100),
  phone: requiredPhone,
  password: newPassword,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Şu anki şifrenizi yazın.'),
  newPassword,
});

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2, 'Adı soyadı yazın.').max(100),
  phone: requiredPhone,
  role: z.enum(['admin', 'veterinarian', 'staff'], { message: 'Görev seçin.' }),
  password: newPassword,
});

export const userActiveSchema = z.object({ isActive: z.boolean() });
export const resetPasswordSchema = z.object({ password: newPassword });
