// İhbar ve nakil: calls about injured/stray animals, followed until closed
import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { findOrCreateContact } from './contact.service.js';
import { logActivity } from './log.service.js';

export async function listCases(showClosed) {
  const [rows] = await pool.query(
    `SELECT r.id, r.city, r.district, r.location_detail, r.latitude, r.longitude, r.description, r.urgency,
            r.status, r.source, r.created_at,
            sp.name AS species, c.full_name AS reporter_name, c.phone AS reporter_phone
       FROM rescue_cases r
       LEFT JOIN species sp ON sp.id = r.species_id
       LEFT JOIN contacts c ON c.id = r.reporter_contact_id
      ${showClosed ? '' : "WHERE r.status NOT IN ('admitted', 'closed')"}
      ORDER BY FIELD(r.urgency, 'urgent', 'normal', 'low'), r.id DESC
      LIMIT 200`);
  return rows;
}

// source 'phone' = typed in by staff, 'website' = sent by a citizen from the public site
export async function createCase(data, source = 'phone') {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // Reporter is saved only if a phone number was given (we may need to call back)
    const contactId = data.reporterPhone
      ? await findOrCreateContact(conn, { fullName: data.reporterName || 'İhbarcı', phone: data.reporterPhone },
        source === 'website' ? 'web_form' : 'verbal')
      : null;
    const [result] = await conn.query(
      `INSERT INTO rescue_cases (reporter_contact_id, city, district, location_detail, latitude, longitude,
                                 species_id, description, urgency, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [contactId, data.city ?? null, data.district ?? null, data.location, data.latitude ?? null, data.longitude ?? null,
        data.speciesId, data.description, data.urgency, source],
    );
    const prefix = source === 'website' ? 'Siteden ' : '';
    await logActivity(conn, 'rescue_case', result.insertId,
      `${prefix}${data.urgency === 'urgent' ? 'acil ihbar' : 'ihbar'}: ${data.location}`.replace(/^./, (c) => c.toLocaleUpperCase('tr')).slice(0, 255));
    await conn.commit();
    return { id: result.insertId };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// Every status change is also written to rescue_case_updates (history)
export async function updateStatus(id, status, note) {
  const [result] = await pool.query('UPDATE rescue_cases SET status = ? WHERE id = ?', [status, id]);
  if (result.affectedRows === 0) throw new AppError(404, 'İhbar bulunamadı.');
  await pool.query('INSERT INTO rescue_case_updates (case_id, status, note) VALUES (?, ?, ?)',
    [id, status, note || 'Durum değişti']);
  return { id, status };
}
