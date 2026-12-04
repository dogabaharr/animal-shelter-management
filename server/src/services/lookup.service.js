// Short lists each shelter manages: species, sections, vaccine types
import { pool } from '../config/db.js';

export async function listSpecies() {
  const [rows] = await pool.query('SELECT id, name FROM species ORDER BY id');
  return rows;
}

// Adding "tavşan" when "Tavşan" exists returns the existing one (collation ignores case)
// "tavşan" -> "Tavşan" so lists look tidy
const capitalize = (text) => text.charAt(0).toLocaleUpperCase('tr') + text.slice(1);

export async function addSpecies(rawName) {
  const name = capitalize(rawName);
  const [found] = await pool.query('SELECT id, name FROM species WHERE name = ?', [name]);
  if (found.length > 0) return found[0];
  const [result] = await pool.query('INSERT INTO species (name) VALUES (?)', [name]);
  return { id: result.insertId, name };
}

export async function listSections() {
  const [rows] = await pool.query('SELECT id, name FROM sections ORDER BY name');
  return rows;
}

export async function addSection(rawName) {
  const name = capitalize(rawName);
  const [found] = await pool.query('SELECT id, name FROM sections WHERE name = ?', [name]);
  if (found.length > 0) return found[0];
  const [result] = await pool.query('INSERT INTO sections (name) VALUES (?)', [name]);
  return { id: result.insertId, name };
}

export async function listVaccineTypes() {
  // species = NULL means the vaccine is for every species
  const [rows] = await pool.query(
    `SELECT vt.id, vt.name, vt.repeat_interval_days, s.name AS species
       FROM vaccine_types vt LEFT JOIN species s ON s.id = vt.species_id
      ORDER BY vt.id`);
  return rows;
}

// Required vaccines per species: [{ speciesId, vaccineTypeId }]
export async function listRequiredVaccines() {
  const [rows] = await pool.query(
    'SELECT species_id AS speciesId, vaccine_type_id AS vaccineTypeId FROM species_required_vaccines');
  return rows;
}

// Replaces the required list of one species
export async function setRequiredVaccines(speciesId, vaccineTypeIds) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('DELETE FROM species_required_vaccines WHERE species_id = ?', [speciesId]);
    if (vaccineTypeIds.length > 0) {
      await conn.query('INSERT INTO species_required_vaccines (species_id, vaccine_type_id) VALUES ?',
        [vaccineTypeIds.map((v) => [speciesId, v])]);
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  return listRequiredVaccines();
}
