import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

// Bulk vaccination: one row per animal, saved all together.
// A transaction means "all or nothing": if one row fails, none are saved.
export async function recordBulk({ vaccineTypeId, date, animalIds }) {
  const [types] = await pool.query('SELECT name, repeat_interval_days FROM vaccine_types WHERE id = ?', [vaccineTypeId]);
  if (types.length === 0) throw new AppError(400, 'Aşı türü bulunamadı.');
  const { name, repeat_interval_days: repeatDays } = types[0];

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const rows = animalIds.map((id) => [id, vaccineTypeId, date, repeatDays ? addDays(date, repeatDays) : null]);
    await conn.query(
      'INSERT INTO vaccinations (animal_id, vaccine_type_id, administered_on, next_due_on) VALUES ?',
      [rows],
    );
    await conn.query(
      "INSERT INTO activity_logs (action, entity_type, description) VALUES ('create', 'vaccination', ?)",
      [`${animalIds.length} hayvana toplu ${name} aşısı girildi`],
    );
    await conn.commit();
    return { count: animalIds.length };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release(); // always give the connection back to the pool
  }
}

// Vaccines that are late or due within 30 days, for animals in the shelter.
// Only the LATEST record of each vaccine per animal counts.
export async function listDue() {
  const [rows] = await pool.query(`
    SELECT a.id, a.name, s.name AS species, a.sex, vt.name AS vaccine,
           v.administered_on AS last_date, v.next_due_on
      FROM vaccinations v
      JOIN animals a ON a.id = v.animal_id
      JOIN species s ON s.id = a.species_id
      JOIN vaccine_types vt ON vt.id = v.vaccine_type_id
     WHERE a.status IN ('in_shelter', 'adoptable', 'reserved')
       AND v.next_due_on <= CURDATE() + INTERVAL 30 DAY
       AND v.administered_on = (SELECT MAX(v2.administered_on) FROM vaccinations v2
                                 WHERE v2.animal_id = v.animal_id AND v2.vaccine_type_id = v.vaccine_type_id)
     ORDER BY v.next_due_on, a.id`);
  return rows;
}

function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Animals in the shelter that never had one of the vaccines required for their species
export async function listMissingRequired() {
  const [rows] = await pool.query(
    `SELECT a.id, a.name, s.name AS species, vt.name AS vaccine
       FROM animals a
       JOIN species s ON s.id = a.species_id
       JOIN species_required_vaccines r ON r.species_id = a.species_id
       JOIN vaccine_types vt ON vt.id = r.vaccine_type_id
      WHERE a.status IN ('in_shelter', 'adoptable', 'reserved')
        AND NOT EXISTS (SELECT 1 FROM vaccinations v WHERE v.animal_id = a.id AND v.vaccine_type_id = r.vaccine_type_id)
      ORDER BY vt.name, a.id`);
  return rows;
}
