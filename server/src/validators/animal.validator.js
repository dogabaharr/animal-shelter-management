// Rules for incoming data. Messages are Turkish because the user sees them.
import { z } from 'zod';
import { today } from './common.js';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tarih YYYY-AA-GG biçiminde olmalı.');
const notInFuture = (d) => d <= today();

export const createAnimalSchema = z.object({
  speciesId: z.coerce.number().int().positive('Tür seçin.'),
  sex: z.enum(['male', 'female', 'unknown'], { message: 'Cinsiyet seçin.' }),
  intakeDate: isoDate.refine(notInFuture, 'Geliş tarihi bugünden sonra olamaz.'),
  name: z.string().trim().max(60, 'Ad en fazla 60 karakter olabilir.').optional(),
  marks: z.string().trim().max(120, 'En fazla 120 karakter yazabilirsiniz.').optional(),
  sectionId: z.coerce.number().int().positive().optional().nullable(),
});

export const nameSchema = z.object({
  name: z.string().trim().min(1, 'Ad boş olamaz.').max(40, 'En fazla 40 karakter.'),
});

export const bulkVaccinationSchema = z.object({
  vaccineTypeId: z.coerce.number().int().positive('Aşı seçin.'),
  date: isoDate.refine(notInFuture, 'Aşı tarihi bugünden sonra olamaz.'),
  animalIds: z.array(z.coerce.number().int().positive()).min(1, 'En az bir hayvan seçin.').max(2000),
});

// Editing an animal card
export const updateAnimalSchema = z.object({
  name: z.string().trim().max(60, 'Ad en fazla 60 karakter olabilir.').optional().transform((v) => v || null),
  sex: z.enum(['male', 'female', 'unknown'], { message: 'Cinsiyet seçin.' }),
  marks: z.string().trim().max(120, 'En fazla 120 karakter yazabilirsiniz.').optional().transform((v) => v || null),
  birthDate: z.union([isoDate.refine(notInFuture, 'Doğum tarihi bugünden sonra olamaz.'), z.literal(''), z.null()])
    .optional().transform((v) => v || null),
  microchipNo: z.string().trim().max(20, 'Çip numarası en fazla 20 karakter.').optional().transform((v) => v || null),
  healthStatus: z.enum(['healthy', 'under_treatment', 'chronic', 'critical'], { message: 'Sağlık durumunu seçin.' }),
  publicDescription: z.string().trim().max(1000, 'Tanıtım yazısı en fazla 1000 karakter.').optional().transform((v) => v || null),
  status: z.enum(['in_shelter', 'adoptable', 'reserved', 'adopted', 'deceased', 'transferred'], { message: 'Durum seçin.' }),
});
