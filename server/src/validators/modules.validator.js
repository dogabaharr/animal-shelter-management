// Rules for donations, expenses, adoption, rescue and settings forms
import { z } from 'zod';
import { pastDate, optionalText, phone, money, isoDate } from './common.js';

const requiredPhone = phone.refine((v) => v !== null, 'Telefon numarası yazın.');
const id = (msg) => z.coerce.number({ message: msg }).int().positive(msg);

export const donationSchema = z.object({
  amount: money,
  paymentMethod: z.enum(['bank_transfer', 'cash', 'other'], { message: 'Ödeme şeklini seçin.' }),
  date: pastDate('Tarih'),
  donorName: optionalText(100),
  note: optionalText(500),
});

export const expenseSchema = z.object({
  amount: money,
  categoryId: id('Gider türünü seçin.'),
  date: pastDate('Tarih'),
  description: optionalText(255),
});

export const applicationSchema = z.object({
  animalId: id('Hayvan numarasını yazın.'),
  fullName: z.string().trim().min(2, 'Adı soyadı yazın.').max(100),
  phone: requiredPhone,
  note: optionalText(1000),
});

export const decisionSchema = z.object({
  decision: z.enum(['approve', 'reject'], { message: 'Karar seçin.' }),
});

export const adoptableSchema = z.object({ adoptable: z.boolean() });

export const rescueSchema = z.object({
  location: z.string().trim().min(2, 'Yeri yazın (mahalle, sokak, tarif).').max(255),
  description: optionalText(2000),
  speciesId: z.coerce.number().int().positive().optional().nullable().transform((v) => v || null),
  urgency: z.enum(['low', 'normal', 'urgent']).default('normal'),
  reporterName: optionalText(100),
  reporterPhone: phone,
});

export const rescueStatusSchema = z.object({
  status: z.enum(['new', 'assessing', 'transport_planned', 'in_transport', 'at_clinic', 'admitted', 'closed'], { message: 'Durum seçin.' }),
  note: optionalText(500),
});

export const requiredVaccinesSchema = z.object({
  vaccineTypeIds: z.array(z.coerce.number().int().positive()).max(50),
});

export const toggleSchema = z.object({ enabled: z.boolean({ message: 'Açık ya da kapalı seçin.' }) });

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Barınak adını yazın.').max(120),
  phone,
  city: optionalText(50),
  district: optionalText(50),
  address: optionalText(255),
  iban: z.string().trim().transform((v) => v.replace(/\s/g, '').toUpperCase())
    .refine((v) => v === '' || /^TR\d{24}$/.test(v), 'IBAN TR ile başlamalı ve 26 karakter olmalı.')
    .optional().transform((v) => (v ? v : null)),
  ibanHolder: optionalText(120),
  instagramUrl: optionalText(255),
  xUrl: optionalText(255),
  facebookUrl: optionalText(255),
  tiktokUrl: optionalText(255),
  youtubeUrl: optionalText(255),
  aboutText: optionalText(2000),
  kvkkText: optionalText(8000),
});

export const privacySearchSchema = z.object({ phone: requiredPhone });

export const vaccineTypeSchema = z.object({
  name: z.string().trim().min(1, 'Aşı adını yazın.').max(80),
  repeatDays: z.coerce.number().int().positive('Gün sayısı sıfırdan büyük olmalı.').max(3650).optional().nullable()
    .transform((v) => v || null),
});

// Supplies (stock)
const supplyAmount = (label) => z.coerce.number({ message: `${label} sayı olmalı.` })
  .min(0, `${label} eksi olamaz.`).max(1000000, `${label} çok büyük.`);
const supplyFields = {
  name: z.string().trim().min(2, 'Malzemenin adını yazın.').max(80, 'En fazla 80 karakter.'),
  unit: z.string().trim().min(1, 'Birim seçin.').max(20),
  minQuantity: z.union([z.literal(''), z.null(), supplyAmount('Uyarı miktarı')]).optional()
    .transform((v) => (v === '' || v === undefined ? null : v)),
};
export const supplySchema = z.object({ ...supplyFields, quantity: supplyAmount('Miktar').default(0) });
export const supplyUpdateSchema = z.object(supplyFields);
export const supplyChangeSchema = z.object({
  change: z.coerce.number({ message: 'Miktar yazın.' })
    .refine((v) => v !== 0, 'Miktar sıfır olamaz.')
    .refine((v) => Math.abs(v) <= 1000000, 'Miktar çok büyük.'),
});

// Volunteers and their tasks
export const volunteerSchema = z.object({
  fullName: z.string().trim().min(2, 'Gönüllünün adını yazın.').max(100, 'En fazla 100 karakter.'),
  phone,
  note: optionalText(200),
});
export const taskSchema = z.object({
  title: z.string().trim().min(2, 'Görevi yazın.').max(120, 'En fazla 120 karakter.'),
  volunteerId: z.union([z.literal(''), z.null(), z.coerce.number().int().positive()]).optional()
    .transform((v) => (v === '' || v === undefined ? null : v)),
  dueOn: z.union([z.literal(''), z.null(), isoDate]).optional().transform((v) => v || null),
});
export const taskDoneSchema = z.object({ done: z.boolean() });
