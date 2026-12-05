// What the public website may see. Only hand-picked fields are returned:
// never internal notes, health details, costs, staff or other people's data.
import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { findOrCreateContact } from './contact.service.js';
import { logActivity } from './log.service.js';
import { createCase } from './rescue.service.js';

export async function getSite() {
  const [[profile]] = await pool.query(
    `SELECT name, logo_path, phone, city, district, address, iban, iban_holder, instagram_url,
            x_url, facebook_url, tiktok_url, youtube_url, about_text, kvkk_text, show_adoption, show_rescue_form, show_supply_needs
       FROM shelter_profile WHERE id = 1`);
  const [[counts]] = await pool.query(
    `SELECT SUM(status = 'adopted') AS adopted, SUM(status = 'adoptable' AND is_public_listed) AS waiting FROM animals`);
  // Supplies running low: only the item NAMES go to the public site, never amounts
  const [low] = profile.show_supply_needs
    ? await pool.query('SELECT name FROM supplies WHERE min_quantity IS NOT NULL AND quantity <= min_quantity ORDER BY name')
    : [[]];
  const { logo_path: logoPath, show_adoption: showAdoption, show_rescue_form: showRescueForm, show_supply_needs: _needs, ...rest } = profile;
  return { ...rest, supplyNeeds: low.map((r) => r.name), showAdoption: Boolean(showAdoption), showRescueForm: Boolean(showRescueForm), logoUrl: logoPath ? `/uploads/${logoPath}` : null, adoptedCount: Number(counts.adopted) || 0, waitingCount: Number(counts.waiting) || 0 };
}

// When a shelter turns off adoptions on its website, no animal is shown or can be applied for
const ADOPTION_ON = '(SELECT show_adoption FROM shelter_profile WHERE id = 1)';

const PUBLIC_ANIMAL = `
  SELECT a.id, a.name, a.sex, a.birth_date, a.public_description, s.name AS species
    FROM animals a JOIN species s ON s.id = a.species_id
   WHERE a.status = 'adoptable' AND a.is_public_listed = TRUE AND ${ADOPTION_ON}`;

async function attachPhotos(animals) {
  if (animals.length === 0) return animals;
  const [photos] = await pool.query(
    `SELECT animal_id, file_path FROM animal_photos WHERE animal_id IN (?)
      ORDER BY is_primary DESC, sort_order, id`, [animals.map((a) => a.id)]);
  return animals.map((a) => ({
    ...a,
    photos: photos.filter((p) => p.animal_id === a.id).map((p) => `/uploads/${p.file_path}`),
  }));
}

export async function listAnimals() {
  // Animals with a photo first: they get adopted faster
  const [rows] = await pool.query(`${PUBLIC_ANIMAL}
    ORDER BY EXISTS (SELECT 1 FROM animal_photos p WHERE p.animal_id = a.id) DESC, a.id DESC`);
  return attachPhotos(rows);
}

export async function getAnimal(id) {
  const [rows] = await pool.query(`${PUBLIC_ANIMAL} AND a.id = ?`, [id]);
  if (rows.length === 0) throw new AppError(404, 'Bu dostumuz artık yuva aramıyor ya da bulunamadı.');
  return (await attachPhotos(rows))[0];
}

export async function createApplication(data) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [animals] = await conn.query(
      `SELECT id, name FROM animals WHERE id = ? AND status = 'adoptable' AND is_public_listed = TRUE AND ${ADOPTION_ON}`, [data.animalId]);
    if (animals.length === 0) throw new AppError(400, 'Bu dostumuz artık yuva aramıyor.');
    const contactId = await findOrCreateContact(conn, data, 'web_form');
    const [result] = await conn.query(
      "INSERT INTO adoption_applications (animal_id, contact_id, motivation, source) VALUES (?, ?, ?, 'website')",
      [data.animalId, contactId, data.about],
    );
    const label = animals[0].name || `#${animals[0].id}`;
    await logActivity(conn, 'adoption_application', result.insertId, `Siteden başvuru geldi: ${label}`);
    await conn.commit();
    return { id: result.insertId };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// A report sent from the public website lands in the panel's "İhbar ve nakil" page
export async function createRescueReport(data) {
  const [[profile]] = await pool.query('SELECT show_rescue_form FROM shelter_profile WHERE id = 1');
  if (!profile?.show_rescue_form) throw new AppError(403, 'Bu barınak siteden ihbar almıyor. Lütfen telefonla arayın.');
  let speciesId = null;
  if (data.species) {
    const [[row]] = await pool.query('SELECT id FROM species WHERE name = ?', [data.species]);
    speciesId = row?.id ?? null;
  }
  return createCase({
    city: data.city, district: data.district, location: data.location,
    latitude: data.latitude, longitude: data.longitude,
    speciesId, description: data.description, urgency: data.urgent ? 'urgent' : 'normal',
    reporterName: data.fullName, reporterPhone: data.phone,
  }, 'website');
}
