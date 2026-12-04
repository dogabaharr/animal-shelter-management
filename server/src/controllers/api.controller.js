// Controllers: read the request, call a service, send the answer.
// They don't contain SQL; that lives in services.
import * as lookups from '../services/lookup.service.js';
import * as animals from '../services/animal.service.js';
import * as vaccinations from '../services/vaccination.service.js';
import * as dashboard from '../services/dashboard.service.js';
import * as detail from '../services/animalDetail.service.js';

const send = (res, data, status = 200) => res.status(status).json({ success: true, data });
export const getAnimal = async (req, res) => send(res, await detail.getAnimal(Number(req.params.id)));
export const putAnimal = async (req, res) => send(res, await detail.updateAnimal(Number(req.params.id), req.body));
export const postPhoto = async (req, res) => send(res, await detail.addPhoto(Number(req.params.id), req.file), 201);
export const deletePhoto = async (req, res) => send(res, await detail.deletePhoto(Number(req.params.id), Number(req.params.photoId)));
export const patchPrimaryPhoto = async (req, res) =>
  send(res, await detail.setPrimaryPhoto(Number(req.params.id), Number(req.params.photoId)));

export const getSpecies = async (req, res) => res.json({ success: true, data: await lookups.listSpecies() });
export const postSpecies = async (req, res) => res.status(201).json({ success: true, data: await lookups.addSpecies(req.body.name) });
export const getSections = async (req, res) => res.json({ success: true, data: await lookups.listSections() });
export const postSection = async (req, res) => res.status(201).json({ success: true, data: await lookups.addSection(req.body.name) });
export const getVaccineTypes = async (req, res) => res.json({ success: true, data: await lookups.listVaccineTypes() });

export const getAnimals = async (req, res) => {
  const data = await animals.listAnimals({ q: req.query.q, speciesId: Number(req.query.speciesId) || null });
  res.json({ success: true, data });
};
export const postAnimal = async (req, res) => res.status(201).json({ success: true, data: await animals.createAnimal(req.body) });

export const getRequiredVaccines = async (req, res) => res.json({ success: true, data: await lookups.listRequiredVaccines() });
export const putRequiredVaccines = async (req, res) =>
  res.json({ success: true, data: await lookups.setRequiredVaccines(Number(req.params.id), req.body.vaccineTypeIds) });
export const getMissingVaccinations = async (req, res) => res.json({ success: true, data: await vaccinations.listMissingRequired() });
export const getDueVaccinations = async (req, res) => res.json({ success: true, data: await vaccinations.listDue() });

export const postBulkVaccination = async (req, res) =>
  res.status(201).json({ success: true, data: await vaccinations.recordBulk(req.body) });

export const getDashboard = async (req, res) => res.json({ success: true, data: await dashboard.getSummary() });
