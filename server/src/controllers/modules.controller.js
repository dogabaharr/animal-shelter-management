// Controllers for donations, expenses, adoption, rescue and settings
import * as donations from '../services/donation.service.js';
import * as expenses from '../services/expense.service.js';
import * as adoption from '../services/adoption.service.js';
import * as rescue from '../services/rescue.service.js';
import * as settings from '../services/settings.service.js';
import * as privacy from '../services/privacy.service.js';
import * as supplies from '../services/supply.service.js';
import * as volunteers from '../services/volunteer.service.js';
import { today } from '../validators/common.js';

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });
// ?month=2026-12, or the current month
const monthOf = (req) => (/^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : today().slice(0, 7));

export const getDonations = async (req, res) => ok(res, await donations.listDonations(monthOf(req)));
export const postDonation = async (req, res) => ok(res, await donations.createDonation(req.body), 201);
export const postDonationReceived = async (req, res) => ok(res, await donations.markReceived(Number(req.params.id)));

export const getExpenseCategories = async (req, res) => ok(res, await expenses.listCategories());
export const getExpenses = async (req, res) => ok(res, await expenses.listExpenses(monthOf(req)));
export const postExpense = async (req, res) => ok(res, await expenses.createExpense(req.body), 201);

export const getApplications = async (req, res) => ok(res, await adoption.listApplications());
export const postApplication = async (req, res) => ok(res, await adoption.createApplication(req.body), 201);
export const postDecision = async (req, res) => ok(res, await adoption.decide(Number(req.params.id), req.body.decision));
export const patchAdoptable = async (req, res) => ok(res, await adoption.setAdoptable(Number(req.params.id), req.body.adoptable));

export const getRescueCases = async (req, res) => ok(res, await rescue.listCases(req.query.closed === '1'));
export const postRescueCase = async (req, res) => ok(res, await rescue.createCase(req.body), 201);
export const patchRescueStatus = async (req, res) => ok(res, await rescue.updateStatus(Number(req.params.id), req.body.status, req.body.note));

export const getProfile = async (req, res) => ok(res, await settings.getProfile());
export const putProfile = async (req, res) => ok(res, await settings.updateProfile(req.body));
export const patchShowAdoption = async (req, res) => ok(res, await settings.setShowAdoption(req.body.enabled));
export const patchShowSupplyNeeds = async (req, res) => ok(res, await settings.setShowSupplyNeeds(req.body.enabled));
export const patchShowRescueForm = async (req, res) => ok(res, await settings.setShowRescueForm(req.body.enabled));
export const postLogo = async (req, res) => ok(res, await settings.setLogo(req.file));
export const deleteLogo = async (req, res) => ok(res, await settings.removeLogo());
export const postVaccineType = async (req, res) => ok(res, await settings.addVaccineType(req.body), 201);
export const postExpenseCategory = async (req, res) => ok(res, await settings.addExpenseCategory(req.body.name), 201);

// KVKK: find a person by phone and delete their data when they ask (admin only)
export const postPrivacySearch = async (req, res) => ok(res, await privacy.findContactsByPhone(req.body.phone));
export const postPrivacyErase = async (req, res) => ok(res, await privacy.eraseContact(Number(req.params.id)));

// Supplies (stock): panel only
export const getSupplies = async (req, res) => ok(res, await supplies.listSupplies());
export const postSupply = async (req, res) => ok(res, await supplies.createSupply(req.body), 201);
export const putSupply = async (req, res) => ok(res, await supplies.updateSupply(Number(req.params.id), req.body));
export const patchSupplyQuantity = async (req, res) => ok(res, await supplies.changeQuantity(Number(req.params.id), req.body.change));
export const deleteSupply = async (req, res) => ok(res, await supplies.deleteSupply(Number(req.params.id)));

export const getVolunteers = async (req, res) => ok(res, await volunteers.listVolunteers());
export const postVolunteer = async (req, res) => ok(res, await volunteers.createVolunteer(req.body), 201);
export const putVolunteer = async (req, res) => ok(res, await volunteers.updateVolunteer(Number(req.params.id), req.body));
export const deleteVolunteer = async (req, res) => ok(res, await volunteers.deleteVolunteer(Number(req.params.id)));
export const getVolunteerTasks = async (req, res) => ok(res, await volunteers.listTasks());
export const postVolunteerTask = async (req, res) => ok(res, await volunteers.createTask(req.body), 201);
export const putVolunteerTask = async (req, res) => ok(res, await volunteers.updateTask(Number(req.params.id), req.body));
export const patchVolunteerTaskDone = async (req, res) => ok(res, await volunteers.setTaskDone(Number(req.params.id), req.body.done));
export const deleteVolunteerTask = async (req, res) => ok(res, await volunteers.deleteTask(Number(req.params.id)));
