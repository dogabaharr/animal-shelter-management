// Expenses: where the money goes. Visible only inside the panel.
import { pool } from '../config/db.js';
import { logActivity } from './log.service.js';
import { formatMoney } from './donation.service.js';

export async function listCategories() {
  const [rows] = await pool.query('SELECT id, name FROM expense_categories ORDER BY id');
  return rows;
}

export async function listExpenses(month) {
  const [rows] = await pool.query(
    `SELECT e.id, e.spent_on, e.amount, e.description, c.name AS category
       FROM expenses e JOIN expense_categories c ON c.id = e.category_id
      WHERE DATE_FORMAT(e.spent_on, '%Y-%m') = ?
      ORDER BY e.spent_on DESC, e.id DESC`,
    [month],
  );
  // Totals per category for the small bar chart
  const byCategory = {};
  for (const r of rows) byCategory[r.category] = (byCategory[r.category] || 0) + Number(r.amount);
  const total = rows.reduce((sum, r) => sum + Number(r.amount), 0);
  return {
    month,
    total,
    expenses: rows,
    byCategory: Object.entries(byCategory).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount),
  };
}

export async function createExpense(data) {
  const [result] = await pool.query(
    'INSERT INTO expenses (spent_on, category_id, amount, description) VALUES (?, ?, ?, ?)',
    [data.date, data.categoryId, data.amount, data.description],
  );
  const [[cat]] = await pool.query('SELECT name FROM expense_categories WHERE id = ?', [data.categoryId]);
  await logActivity(pool, 'expense', result.insertId, `${cat.name} gideri: ${formatMoney(data.amount)}`);
  return { id: result.insertId };
}
