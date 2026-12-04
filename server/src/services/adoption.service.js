// Adoption: applications, approving them, and the adoption record
import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { findOrCreateContact } from './contact.service.js';
import { logActivity } from './log.service.js';

const label = (a) => a.name || `#${a.id}`;

export async function listApplications() {
  const [rows] = await pool.query(
    `SELECT ap.id, ap.status, ap.motivation, ap.source, DATE(ap.created_at) AS day,
            a.id AS animal_id, a.name AS animal_name, s.name AS species,
            c.full_name, c.phone
       FROM adoption_applications ap
       JOIN animals a ON a.id = ap.animal_id
       JOIN species s ON s.id = a.species_id
       JOIN contacts c ON c.id = ap.contact_id
      WHERE ap.status IN ('pending', 'reviewing', 'on_hold')
         OR ap.updated_at >= NOW() - INTERVAL 30 DAY
      ORDER BY FIELD(ap.status, 'pending', 'reviewing', 'on_hold', 'approved', 'rejected', 'cancelled'), ap.id DESC`);
  return rows;
}

// Staff enter an application that came by phone or in person
export async function createApplication(data) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [animals] = await conn.query('SELECT id, name, status FROM animals WHERE id = ?', [data.animalId]);
    if (animals.length === 0) throw new AppError(400, `#${data.animalId} numaralı hayvan bulunamadı.`);
    if (['adopted', 'deceased', 'transferred'].includes(animals[0].status)) {
      throw new AppError(400, 'Bu hayvan artık barınakta değil.');
    }
    const contactId = await findOrCreateContact(conn, data);
    const [result] = await conn.query(
      `INSERT INTO adoption_applications (animal_id, contact_id, motivation, source)
       VALUES (?, ?, ?, 'phone')`,
      [data.animalId, contactId, data.note],
    );
    await logActivity(conn, 'adoption_application', result.insertId, `${label(animals[0])} için başvuru alındı`);
    await conn.commit();
    return { id: result.insertId };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// Approve = the animal goes home today. Reject = the application is closed.
export async function decide(id, decision) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [apps] = await conn.query(
      `SELECT ap.id, ap.status, ap.animal_id, a.name, c.full_name
         FROM adoption_applications ap
         JOIN animals a ON a.id = ap.animal_id
         JOIN contacts c ON c.id = ap.contact_id
        WHERE ap.id = ? FOR UPDATE`, [id]);
    const app = apps[0];
    if (!app) throw new AppError(404, 'Başvuru bulunamadı.');
    if (!['pending', 'reviewing', 'on_hold'].includes(app.status)) throw new AppError(400, 'Bu başvuru zaten sonuçlanmış.');

    const animal = label({ id: app.animal_id, name: app.name });
    if (decision === 'approve') {
      await conn.query("UPDATE adoption_applications SET status = 'approved', reviewed_at = NOW() WHERE id = ?", [id]);
      await conn.query('INSERT INTO adoptions (application_id, adopted_on) VALUES (?, CURDATE())', [id]);
      await conn.query("UPDATE animals SET status = 'adopted', exit_date = CURDATE() WHERE id = ?", [app.animal_id]);
      // Other open applications for the same animal are closed automatically
      await conn.query(
        `UPDATE adoption_applications SET status = 'cancelled', review_note = 'Hayvan başka birine sahiplendirildi'
          WHERE animal_id = ? AND id <> ? AND status IN ('pending', 'reviewing', 'on_hold')`, [app.animal_id, id]);
      await logActivity(conn, 'adoption', id, `${animal} sahiplendirildi 🎉`);
    } else {
      await conn.query("UPDATE adoption_applications SET status = 'rejected', reviewed_at = NOW() WHERE id = ?", [id]);
      await logActivity(conn, 'adoption_application', id, `${animal} için başvuru reddedildi`);
    }
    await conn.commit();
    return { id };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// Animals shown on the public site as "yuva arıyor"
export async function setAdoptable(animalId, adoptable) {
  const [result] = await pool.query(
    `UPDATE animals SET status = ?, is_public_listed = ?
      WHERE id = ? AND status IN ('in_shelter', 'adoptable')`,
    [adoptable ? 'adoptable' : 'in_shelter', adoptable, animalId]);
  if (result.affectedRows === 0) throw new AppError(400, 'Bu hayvanın durumu değiştirilemez.');
  return { id: animalId };
}
