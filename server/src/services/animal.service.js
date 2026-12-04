// Everything about reading and writing animals.
// All values go in as ? placeholders, never glued into the SQL text,
// so a user can't inject SQL (SQL injection protection).
import { pool } from '../config/db.js';

// Last rabies date per animal, found by the vaccine type named "Kuduz"
const LAST_RABIES = `
  (SELECT MAX(v.administered_on)
     FROM vaccinations v
     JOIN vaccine_types vt ON vt.id = v.vaccine_type_id
    WHERE v.animal_id = a.id AND vt.name = 'Kuduz') AS last_rabies`;

export async function listAnimals({ q, speciesId }) {
  const where = [];
  const params = [];
  if (speciesId) {
    where.push('a.species_id = ?');
    params.push(speciesId);
  }
  if (q) {
    // "#214" or "214" searches the number; any text searches name and marks
    const text = q.replace('#', '').trim();
    where.push('(a.id = ? OR a.name LIKE ? OR a.color LIKE ? OR a.microchip_no = ?)');
    params.push(Number(text) || 0, `%${text}%`, `%${text}%`, text);
  }
  const sql = `
    SELECT a.id, a.name, a.sex, a.color AS marks, a.status, a.health_status, a.intake_date,
           s.name AS species, sec.name AS section, ${LAST_RABIES},
           (SELECT CONCAT('/uploads/', p.file_path) FROM animal_photos p
             WHERE p.animal_id = a.id ORDER BY p.is_primary DESC, p.id LIMIT 1) AS photo_url
      FROM animals a
      JOIN species s ON s.id = a.species_id
      LEFT JOIN sections sec ON sec.id = a.section_id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY a.id DESC
     LIMIT 5000`; // big shelters have 600+ animals
  const [rows] = await pool.query(sql, params);
  return rows;
}

export async function createAnimal(data) {
  const [result] = await pool.query(
    `INSERT INTO animals (species_id, sex, intake_date, name, color, section_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [data.speciesId, data.sex, data.intakeDate, data.name || null, data.marks || null, data.sectionId || null],
  );
  await pool.query(
    "INSERT INTO activity_logs (action, entity_type, entity_id, description) VALUES ('create', 'animal', ?, ?)",
    [result.insertId, `${data.name || `#${result.insertId}`} kaydedildi`],
  );
  return { id: result.insertId };
}
