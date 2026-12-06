// Volunteers and their tasks. Visible only inside the panel.
// A volunteer's phone is personal data (KVKK): removing a volunteer deletes it for good.
import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { logActivity } from './log.service.js';

export async function listVolunteers() {
  const [rows] = await pool.query(`
    SELECT v.id, v.full_name AS fullName, v.phone, v.note,
           SUM(t.done_at IS NOT NULL) AS doneTasks,
           SUM(t.id IS NOT NULL AND t.done_at IS NULL) AS openTasks,
           MAX(t.done_at) AS lastDoneAt
      FROM volunteers v LEFT JOIN volunteer_tasks t ON t.volunteer_id = v.id
     GROUP BY v.id ORDER BY v.full_name`);
  return rows.map((r) => ({ ...r, doneTasks: Number(r.doneTasks) || 0, openTasks: Number(r.openTasks) || 0 }));
}

export async function createVolunteer(data) {
  const [result] = await pool.query(
    'INSERT INTO volunteers (full_name, phone, note) VALUES (?, ?, ?)', [data.fullName, data.phone, data.note]);
  await logActivity(pool, 'volunteer', result.insertId, `Yeni gönüllü: ${data.fullName}`);
  return { id: result.insertId };
}

export async function updateVolunteer(id, data) {
  const [result] = await pool.query(
    'UPDATE volunteers SET full_name = ?, phone = ?, note = ? WHERE id = ?', [data.fullName, data.phone, data.note, id]);
  if (result.affectedRows === 0) throw new AppError(404, 'Gönüllü bulunamadı.');
}

export async function deleteVolunteer(id) {
  // Tasks not done yet go back to "nobody" so they are not forgotten; done ones stay as history
  const [result] = await pool.query('DELETE FROM volunteers WHERE id = ?', [id]);
  if (result.affectedRows === 0) throw new AppError(404, 'Gönüllü bulunamadı.');
}

// Open tasks (oldest date first, undated last) and the last 20 finished ones
export async function listTasks() {
  const select = `
    SELECT t.id, t.title, t.volunteer_id AS volunteerId, v.full_name AS volunteerName, v.phone AS volunteerPhone,
           DATE_FORMAT(t.due_on, '%Y-%m-%d') AS dueOn, t.done_at AS doneAt
      FROM volunteer_tasks t LEFT JOIN volunteers v ON v.id = t.volunteer_id`;
  const [open] = await pool.query(`${select} WHERE t.done_at IS NULL ORDER BY t.due_on IS NULL, t.due_on, t.id`);
  const [done] = await pool.query(`${select} WHERE t.done_at IS NOT NULL ORDER BY t.done_at DESC LIMIT 20`);
  return { open, done };
}

export async function countTasksDueToday() {
  const [[row]] = await pool.query(
    'SELECT COUNT(*) AS n FROM volunteer_tasks WHERE done_at IS NULL AND due_on <= CURDATE()');
  return Number(row.n);
}

async function checkVolunteer(volunteerId) {
  if (volunteerId === null) return;
  const [[v]] = await pool.query('SELECT id FROM volunteers WHERE id = ?', [volunteerId]);
  if (!v) throw new AppError(400, 'Seçilen gönüllü bulunamadı.');
}

export async function createTask(data) {
  await checkVolunteer(data.volunteerId);
  const [result] = await pool.query(
    'INSERT INTO volunteer_tasks (title, volunteer_id, due_on) VALUES (?, ?, ?)', [data.title, data.volunteerId, data.dueOn]);
  await logActivity(pool, 'volunteer_task', result.insertId, `Gönüllü görevi: ${data.title}`);
  return { id: result.insertId };
}

export async function updateTask(id, data) {
  await checkVolunteer(data.volunteerId);
  const [result] = await pool.query(
    'UPDATE volunteer_tasks SET title = ?, volunteer_id = ?, due_on = ? WHERE id = ?',
    [data.title, data.volunteerId, data.dueOn, id]);
  if (result.affectedRows === 0) throw new AppError(404, 'Görev bulunamadı.');
}

// done = true: finished now; done = false: undo by mistake
export async function setTaskDone(id, done) {
  const [[task]] = await pool.query(
    `SELECT t.title, v.full_name AS name FROM volunteer_tasks t LEFT JOIN volunteers v ON v.id = t.volunteer_id
      WHERE t.id = ?`, [id]);
  if (!task) throw new AppError(404, 'Görev bulunamadı.');
  await pool.query(`UPDATE volunteer_tasks SET done_at = ${done ? 'NOW()' : 'NULL'} WHERE id = ?`, [id]);
  if (done) await logActivity(pool, 'volunteer_task', id, `Görev yapıldı: ${task.title}${task.name ? ` (${task.name})` : ''}`);
}

export async function deleteTask(id) {
  const [result] = await pool.query('DELETE FROM volunteer_tasks WHERE id = ?', [id]);
  if (result.affectedRows === 0) throw new AppError(404, 'Görev bulunamadı.');
}
