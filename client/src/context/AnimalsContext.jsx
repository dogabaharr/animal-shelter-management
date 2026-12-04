// Loads animals and the short lists (species, sections, vaccines) from the API
// and shares them with every page.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { SEX_LABELS, SEX_CODES, STATUS_LABELS } from '../utils/labels.js';

const AnimalsContext = createContext(null);

// API row -> the shape our pages use
function toAnimal(row) {
  return {
    id: row.id,
    name: row.name || '',
    species: row.species,
    sex: SEX_LABELS[row.sex],
    section: row.section || '',
    marks: row.marks || '',
    statusCode: row.status,
    status: STATUS_LABELS[row.status],
    lastRabies: row.last_rabies || '',
    photoUrl: row.photo_url || '',
  };
}

export function AnimalsProvider({ children }) {
  const [animals, setAnimals] = useState([]);
  const [species, setSpecies] = useState([]);       // [{ id, name }]
  const [sections, setSections] = useState([]);     // [{ id, name }]
  const [vaccines, setVaccines] = useState([]);     // [{ id, name, repeat_interval_days }]
  const [required, setRequired] = useState([]);     // [{ speciesId, vaccineTypeId }]
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const reloadAnimals = useCallback(async () => {
    const rows = await api.get('/animals');
    setAnimals(rows.map(toAnimal));
  }, []);

  // Short lists can change on the Settings page, so they can be reloaded too
  const reloadLists = useCallback(async () => {
    const [sp, sec, vac, req] = await Promise.all([
      api.get('/species'), api.get('/sections'), api.get('/vaccine-types'), api.get('/required-vaccines')]);
    setSpecies(sp);
    setSections(sec);
    setVaccines(vac);
    setRequired(req);
  }, []);

  useEffect(() => {
    // Load everything once when the panel opens
    Promise.all([reloadAnimals(), reloadLists()])
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [reloadAnimals, reloadLists]);

  const idOf = (list, name) => list.find((item) => item.name === name)?.id;

  async function addAnimal({ species: speciesName, sex, intakeDate, name, marks, section }) {
    const body = {
      speciesId: idOf(species, speciesName),
      sex: SEX_CODES[sex],
      intakeDate,
      name: name || undefined,
      marks: marks || undefined,
      sectionId: section ? idOf(sections, section) : null,
    };
    const { id } = await api.post('/animals', body);
    await reloadAnimals();
    return { id };
  }

  // Returns the saved name ("tavşan" comes back as "Tavşan")
  async function addSpecies(name) {
    if (!name.trim()) return null;
    const saved = await api.post('/species', { name: name.trim() });
    setSpecies((list) => (list.some((s) => s.id === saved.id) ? list : [...list, saved]));
    return saved.name;
  }

  async function addSection(name) {
    if (!name.trim()) return null;
    const saved = await api.post('/sections', { name: name.trim() });
    setSections((list) => (list.some((s) => s.id === saved.id) ? list : [...list, saved]));
    return saved.name;
  }

  // Names of the vaccines the shelter marked as required for a species ("Köpek" -> ["Kuduz"])
  function requiredFor(speciesName) {
    const sp = species.find((s) => s.name === speciesName);
    if (!sp) return [];
    return required.filter((r) => r.speciesId === sp.id)
      .map((r) => vaccines.find((v) => v.id === r.vaccineTypeId)?.name).filter(Boolean);
  }

  async function setRequiredVaccines(speciesName, vaccineNames) {
    const saved = await api.put(`/species/${idOf(species, speciesName)}/required-vaccines`,
      { vaccineTypeIds: vaccineNames.map((n) => idOf(vaccines, n)) });
    setRequired(saved);
  }

  async function recordVaccination(animalIds, vaccineName, date) {
    await api.post('/vaccinations/bulk', { animalIds, vaccineTypeId: idOf(vaccines, vaccineName), date });
    await reloadAnimals();
  }

  const value = {
    animals,
    reloadAnimals,
    reloadLists,
    vaccineList: vaccines,
    loading,
    loadError,
    speciesList: species.map((s) => s.name),
    sectionList: sections.map((s) => s.name),
    vaccineTypes: vaccines.map((v) => v.name),
    addAnimal,
    addSpecies,
    addSection,
    recordVaccination,
    requiredFor,
    setRequiredVaccines,
  };

  return <AnimalsContext.Provider value={value}>{children}</AnimalsContext.Provider>;
}

// Any page calls useAnimals() to read or change the data
export function useAnimals() {
  return useContext(AnimalsContext);
}
