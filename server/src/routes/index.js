// All API addresses under /api/v1
import { Router } from 'express';
import * as c from '../controllers/api.controller.js';
import * as m from '../controllers/modules.controller.js';
import { validate } from '../middlewares/validate.js';
import { createAnimalSchema, nameSchema, bulkVaccinationSchema, updateAnimalSchema } from '../validators/animal.validator.js';
import { uploadPhoto } from '../middlewares/upload.js';
import { requireNumericParams } from '../middlewares/params.js';
import * as v from '../validators/modules.validator.js';
import * as a from '../controllers/auth.controller.js';
import * as av from '../validators/auth.validator.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import rateLimit from 'express-rate-limit';

const router = Router();

// At most 10 login attempts per 15 minutes from one computer (stops password guessing)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { success: false, message: 'Çok fazla deneme yaptınız. 15 dakika sonra tekrar deneyin.' },
});

// ---- Open to everyone ----
router.get('/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }));
router.get('/auth/status', a.getStatus);
router.post('/auth/setup', loginLimiter, validate(av.setupSchema), a.postSetup);
router.post('/auth/login', loginLimiter, validate(av.loginSchema), a.postLogin);
router.post('/auth/logout', a.postLogout);

// ---- Everything below needs a logged-in staff member ----
router.use(requireAuth);
requireNumericParams(router); // "/animals/abc" -> 404

router.get('/auth/me', a.getMe);
router.post('/auth/change-password', validate(av.changePasswordSchema), a.postChangePassword);

// Staff accounts: only the admin can add or close them
router.get('/users', requireRole('admin'), a.getUsers);
router.post('/users', requireRole('admin'), validate(av.createUserSchema), a.postUser);
router.patch('/users/:id/active', requireRole('admin'), validate(av.userActiveSchema), a.patchUserActive);
router.post('/users/:id/reset-password', requireRole('admin'), validate(av.resetPasswordSchema), a.postResetPassword);

router.get('/species', c.getSpecies);
router.post('/species', validate(nameSchema), c.postSpecies);
router.get('/sections', c.getSections);
router.post('/sections', validate(nameSchema), c.postSection);
router.get('/vaccine-types', c.getVaccineTypes);

router.get('/animals', c.getAnimals);
router.post('/animals', validate(createAnimalSchema), c.postAnimal);
router.get('/animals/:id', c.getAnimal);
router.put('/animals/:id', validate(updateAnimalSchema), c.putAnimal);
router.post('/animals/:id/photos', uploadPhoto, c.postPhoto);
router.delete('/animals/:id/photos/:photoId', c.deletePhoto);
router.patch('/animals/:id/photos/:photoId/primary', c.patchPrimaryPhoto);

router.get('/vaccinations/due', c.getDueVaccinations);
router.get('/vaccinations/missing', c.getMissingVaccinations);
router.get('/required-vaccines', c.getRequiredVaccines);
router.put('/species/:id/required-vaccines', validate(v.requiredVaccinesSchema), c.putRequiredVaccines);
router.post('/vaccinations/bulk', validate(bulkVaccinationSchema), c.postBulkVaccination);

router.patch('/animals/:id/adoptable', validate(v.adoptableSchema), m.patchAdoptable);

router.get('/dashboard', c.getDashboard);

router.get('/donations', m.getDonations);
router.post('/donations', validate(v.donationSchema), m.postDonation);
router.post('/donations/:id/received', m.postDonationReceived);

router.get('/expense-categories', m.getExpenseCategories);
router.post('/expense-categories', validate(nameSchema), m.postExpenseCategory);
router.get('/expenses', m.getExpenses);
router.post('/expenses', validate(v.expenseSchema), m.postExpense);

router.get('/supplies', m.getSupplies);
router.post('/supplies', validate(v.supplySchema), m.postSupply);
router.put('/supplies/:id', validate(v.supplyUpdateSchema), m.putSupply);
router.patch('/supplies/:id/quantity', validate(v.supplyChangeSchema), m.patchSupplyQuantity);
router.delete('/supplies/:id', m.deleteSupply);

router.get('/volunteers', m.getVolunteers);
router.post('/volunteers', validate(v.volunteerSchema), m.postVolunteer);
router.put('/volunteers/:id', validate(v.volunteerSchema), m.putVolunteer);
router.delete('/volunteers/:id', m.deleteVolunteer);
router.get('/volunteer-tasks', m.getVolunteerTasks);
router.post('/volunteer-tasks', validate(v.taskSchema), m.postVolunteerTask);
router.put('/volunteer-tasks/:id', validate(v.taskSchema), m.putVolunteerTask);
router.patch('/volunteer-tasks/:id/done', validate(v.taskDoneSchema), m.patchVolunteerTaskDone);
router.delete('/volunteer-tasks/:id', m.deleteVolunteerTask);

router.get('/adoption-applications', m.getApplications);
router.post('/adoption-applications', validate(v.applicationSchema), m.postApplication);
router.post('/adoption-applications/:id/decision', validate(v.decisionSchema), m.postDecision);

router.get('/rescue-cases', m.getRescueCases);
router.post('/rescue-cases', validate(v.rescueSchema), m.postRescueCase);
router.patch('/rescue-cases/:id/status', validate(v.rescueStatusSchema), m.patchRescueStatus);

router.get('/settings/profile', m.getProfile);
router.put('/settings/profile', validate(v.profileSchema), m.putProfile);
router.patch('/settings/show-adoption', validate(v.toggleSchema), m.patchShowAdoption);
router.patch('/settings/show-rescue-form', validate(v.toggleSchema), m.patchShowRescueForm);
router.patch('/settings/show-supply-needs', validate(v.toggleSchema), m.patchShowSupplyNeeds);
router.post('/settings/logo', uploadPhoto, m.postLogo);
router.delete('/settings/logo', m.deleteLogo);
router.post('/privacy/search', requireRole('admin'), validate(v.privacySearchSchema), m.postPrivacySearch);
router.post('/privacy/contacts/:id/erase', requireRole('admin'), m.postPrivacyErase);
router.post('/vaccine-types', validate(v.vaccineTypeSchema), m.postVaccineType);

export default router;
