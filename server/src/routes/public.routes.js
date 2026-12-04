// Public website API (/api/v1/public). No login; only whitelisted data.
import { Router } from 'express';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import * as pub from '../services/public.service.js';
import { validate } from '../middlewares/validate.js';
import { phone } from '../validators/common.js';
import { requireNumericParams } from '../middlewares/params.js';

const router = Router();
const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });

// A person can send a few applications, but a bot can't flood us
const applicationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  skipFailedRequests: true, // a form with a typo doesn't count
  message: { success: false, message: 'Çok fazla başvuru gönderildi. Lütfen daha sonra tekrar deneyin.' },
});

const applicationSchema = z.object({
  animalId: z.coerce.number().int().positive(),
  fullName: z.string().trim().min(2, 'Adınızı ve soyadınızı yazın.').max(100),
  phone: phone.refine((v) => v !== null, 'Telefon numaranızı yazın.'),
  about: z.string().trim().max(1000, 'En fazla 1000 karakter yazabilirsiniz.').optional().transform((v) => v || null),
  consent: z.literal(true, { message: 'Lütfen aydınlatma metnini okuduğunuzu işaretleyin.' }),
});

const rescueLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  skipFailedRequests: true,
  message: { success: false, message: 'Çok fazla ihbar gönderildi. Acil durumlarda lütfen telefonla arayın.' },
});

const rescueReportSchema = z.object({
  city: z.string().trim().min(2, 'İli yazın.').max(50),
  district: z.string().trim().min(2, 'İlçeyi yazın.').max(50),
  location: z.string().trim().min(5, 'Hayvanın nerede olduğunu biraz tarif edin.').max(255),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  species: z.string().trim().max(40).optional().nullable(),
  urgent: z.boolean().default(false),
  description: z.string().trim().max(1000, 'En fazla 1000 karakter yazabilirsiniz.').optional().transform((v) => v || null),
  fullName: z.string().trim().min(2, 'Adınızı ve soyadınızı yazın.').max(100),
  phone: phone.refine((v) => v !== null, 'Telefon numaranızı yazın, gerekirse sizi arayalım.'),
  consent: z.literal(true, { message: 'Lütfen aydınlatma metnini okuduğunuzu işaretleyin.' }),
});

router.get('/site', async (req, res) => ok(res, await pub.getSite()));
router.get('/animals', async (req, res) => ok(res, await pub.listAnimals()));
requireNumericParams(router);
router.get('/animals/:id', async (req, res) => ok(res, await pub.getAnimal(Number(req.params.id))));
router.post('/adoption-applications', applicationLimiter, validate(applicationSchema),
  async (req, res) => ok(res, await pub.createApplication(req.body), 201));

router.post('/rescue-reports', rescueLimiter, validate(rescueReportSchema),
  async (req, res) => ok(res, await pub.createRescueReport(req.body), 201));

export default router;
