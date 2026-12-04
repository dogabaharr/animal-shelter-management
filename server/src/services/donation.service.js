// Donations: money that came in (bank transfer or cash)
import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { logActivity } from './log.service.js';

// "2026-12" -> donations of that month, newest first, plus totals
export async function listDonations(month) {
  const [rows] = await pool.query(
    `SELECT id, donor_name, amount, payment_method, status, reference_code, message,
            DATE(COALESCE(received_at, created_at)) AS day
       FROM donations
      WHERE status <> 'cancelled'
        AND DATE_FORMAT(COALESCE(received_at, created_at), '%Y-%m') = ?
      ORDER BY COALESCE(received_at, created_at) DESC, id DESC`,
    [month],
  );
  const total = rows.filter((r) => r.status === 'received').reduce((sum, r) => sum + Number(r.amount), 0);
  const [pending] = await pool.query(
    `SELECT id, donor_name, amount, payment_method, reference_code, message, DATE(created_at) AS day
       FROM donations WHERE status = 'pledged' ORDER BY id DESC`);
  return { month, total, donations: rows.filter((r) => r.status === 'received'), pending };
}

// Staff record a donation that has already arrived
export async function createDonation(data) {
  const [result] = await pool.query(
    `INSERT INTO donations (donor_name, amount, payment_method, message, status, received_at)
     VALUES (?, ?, ?, ?, 'received', ?)`,
    [data.donorName, data.amount, data.paymentMethod, data.note, `${data.date} 12:00:00`],
  );
  const who = data.donorName || 'İsimsiz bağışçı';
  await logActivity(pool, 'donation', result.insertId, `${who}: ${formatMoney(data.amount)} bağış`);
  return { id: result.insertId };
}

// A promised donation (e.g. from the website) is marked as arrived
export async function markReceived(id) {
  const [result] = await pool.query(
    "UPDATE donations SET status = 'received', received_at = NOW() WHERE id = ? AND status = 'pledged'", [id]);
  if (result.affectedRows === 0) throw new AppError(404, 'Bekleyen bağış bulunamadı.');
  return { id };
}

export const formatMoney = (n) => `${Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} TL`;
