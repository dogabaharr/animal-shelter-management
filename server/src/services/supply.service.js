// Supplies on hand: food, litter, medicine, cleaning... Visible only inside the panel.
import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { logActivity } from './log.service.js';

const toItem = (r) => ({
  id: r.id,
  name: r.name,
  unit: r.unit,
  quantity: Number(r.quantity),
  minQuantity: r.min_quantity === null ? null : Number(r.min_quantity),
  low: r.min_quantity !== null && Number(r.quantity) <= Number(r.min_quantity),
  updatedAt: r.updated_at,
});

// "12.50" -> "12,5"
const amount = (n) => Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 2 });

export async function listSupplies() {
  // Items running low come first, then alphabetical
  const [rows] = await pool.query(
    `SELECT * FROM supplies
      ORDER BY (min_quantity IS NOT NULL AND quantity <= min_quantity) DESC, name`);
  return rows.map(toItem);
}

export async function listLowSupplies() {
  const [rows] = await pool.query(
    'SELECT * FROM supplies WHERE min_quantity IS NOT NULL AND quantity <= min_quantity ORDER BY name');
  return rows.map(toItem);
}

export async function createSupply(data) {
  try {
    const [result] = await pool.query(
      'INSERT INTO supplies (name, unit, quantity, min_quantity) VALUES (?, ?, ?, ?)',
      [data.name, data.unit, data.quantity, data.minQuantity],
    );
    await logActivity(pool, 'supply', result.insertId, `Stoğa eklendi: ${data.name}`);
    return { id: result.insertId };
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new AppError(409, 'Bu malzeme listede zaten var.');
    throw err;
  }
}

export async function updateSupply(id, data) {
  try {
    const [result] = await pool.query(
      'UPDATE supplies SET name = ?, unit = ?, min_quantity = ? WHERE id = ?',
      [data.name, data.unit, data.minQuantity, id],
    );
    if (result.affectedRows === 0) throw new AppError(404, 'Malzeme bulunamadı.');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new AppError(409, 'Bu isimde başka bir malzeme var.');
    throw err;
  }
}

// change > 0: stock came in; change < 0: stock was used. Never goes below zero.
export async function changeQuantity(id, change) {
  const [[item]] = await pool.query('SELECT * FROM supplies WHERE id = ?', [id]);
  if (!item) throw new AppError(404, 'Malzeme bulunamadı.');
  const next = Math.max(0, Math.round((Number(item.quantity) + change) * 100) / 100);
  await pool.query('UPDATE supplies SET quantity = ? WHERE id = ?', [next, id]);
  const text = change > 0
    ? `${item.name}: ${amount(change)} ${item.unit} geldi`
    : `${item.name}: ${amount(-change)} ${item.unit} kullanıldı`;
  await logActivity(pool, 'supply', id, text);
  const [[updated]] = await pool.query('SELECT * FROM supplies WHERE id = ?', [id]);
  return toItem(updated);
}

export async function deleteSupply(id) {
  const [result] = await pool.query('DELETE FROM supplies WHERE id = ?', [id]);
  if (result.affectedRows === 0) throw new AppError(404, 'Malzeme bulunamadı.');
}
