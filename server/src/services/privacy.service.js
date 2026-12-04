// KVKK: personal data is kept only as long as it is needed (KVKK Art. 7, storage limitation).
// People are told these periods in the aydınlatma metni on the public site.
//
//  - Rejected or cancelled adoption applications: 6 months after the decision
//  - Closed rescue reports: 1 year after closing (reporter's name and phone; the animal's record stays)
//  - Approved adopters and donors are kept: the adoption and the donation records still need them
//
// "Anonymize" = the contact row stays (so the statistics still add up) but the name and
// phone are removed and cannot be brought back.
import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

const APPLICATION_MONTHS = 6;
const RESCUE_MONTHS = 12;

// Contacts that no longer have any reason to be kept
const EXPIRED_CONTACTS = `
  SELECT c.id FROM contacts c
   WHERE c.anonymized_at IS NULL
     AND c.created_at < NOW() - INTERVAL 30 DAY
     AND NOT EXISTS (SELECT 1 FROM adoption_applications a WHERE a.contact_id = c.id
                       AND (a.status NOT IN ('rejected', 'cancelled')
                            OR a.updated_at > NOW() - INTERVAL ${APPLICATION_MONTHS} MONTH))
     AND NOT EXISTS (SELECT 1 FROM rescue_cases r WHERE r.reporter_contact_id = c.id
                       AND (r.status <> 'closed' OR r.updated_at > NOW() - INTERVAL ${RESCUE_MONTHS} MONTH))
     AND NOT EXISTS (SELECT 1 FROM donations d WHERE d.contact_id = c.id)`;

async function anonymize(conn, contactIds) {
  if (contactIds.length === 0) return 0;
  await conn.query(
    `UPDATE contacts SET full_name = 'Silinmiş kişi', email = NULL, phone = NULL, city = NULL, district = NULL,
            anonymized_at = NOW()
      WHERE id IN (?)`, [contactIds]);
  // What people wrote about themselves in the application goes too
  await conn.query(
    'UPDATE adoption_applications SET experience = NULL, motivation = NULL WHERE contact_id IN (?)', [contactIds]);
  return contactIds.length;
}

// Runs when the server starts and once a day
export async function runRetention() {
  const [rows] = await pool.query(EXPIRED_CONTACTS);
  const count = await anonymize(pool, rows.map((r) => r.id));
  if (count > 0) console.log(`KVKK: süresi dolan ${count} kişinin bilgileri silindi.`);
  return count;
}

export function scheduleRetention() {
  const run = () => runRetention().catch((err) => console.error('KVKK temizliği çalışmadı:', err.message));
  run();
  setInterval(run, 24 * 60 * 60 * 1000).unref();
}

// A person asks the shelter to delete their data (KVKK Art. 11). Found by phone number.
export async function findContactsByPhone(phone) {
  const [rows] = await pool.query(
    `SELECT c.id, c.full_name AS fullName, c.created_at AS createdAt,
            (SELECT COUNT(*) FROM adoption_applications a WHERE a.contact_id = c.id) AS applications,
            (SELECT COUNT(*) FROM adoption_applications a JOIN adoptions ad ON ad.application_id = a.id
              WHERE a.contact_id = c.id) AS adoptions,
            (SELECT COUNT(*) FROM rescue_cases r WHERE r.reporter_contact_id = c.id) AS rescueReports,
            (SELECT COUNT(*) FROM donations d WHERE d.contact_id = c.id) AS donations
       FROM contacts c WHERE c.phone = ? AND c.anonymized_at IS NULL`, [phone]);
  return rows.map((r) => ({ ...r, applications: Number(r.applications), adoptions: Number(r.adoptions),
    rescueReports: Number(r.rescueReports), donations: Number(r.donations) }));
}

export async function eraseContact(id) {
  const [[contact]] = await pool.query('SELECT id FROM contacts WHERE id = ? AND anonymized_at IS NULL', [id]);
  if (!contact) throw new AppError(404, 'Kişi bulunamadı ya da bilgileri zaten silinmiş.');
  // Pending applications of this person are closed: nobody can call them back any more
  await pool.query(
    "UPDATE adoption_applications SET status = 'cancelled', review_note = 'Kişi verilerinin silinmesini istedi.' WHERE contact_id = ? AND status IN ('pending', 'reviewing', 'on_hold')",
    [id]);
  await anonymize(pool, [id]);
  return { erased: true };
}
