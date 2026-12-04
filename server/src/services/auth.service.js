// Login, first setup, password change and staff accounts
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const TOKEN_DAYS = 7;
export const TOKEN_MAX_AGE_MS = TOKEN_DAYS * 24 * 60 * 60 * 1000;
const USER_FIELDS = 'id, full_name, phone, role, is_active, must_change_password';

// The token only carries the user id; role and "is active" are re-read on every request
export const createToken = (userId) => jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: `${TOKEN_DAYS}d` });

export async function userFromToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    return null; // expired or fake token
  }
  const [rows] = await pool.query(`SELECT ${USER_FIELDS} FROM users WHERE id = ?`, [payload.sub]);
  const user = rows[0];
  return user && user.is_active ? publicUser(user) : null;
}

const publicUser = (u) => ({
  id: u.id,
  fullName: u.full_name,
  phone: u.phone,
  role: u.role,
  mustChangePassword: Boolean(u.must_change_password),
});

export async function needsSetup() {
  const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM users');
  return Number(count) === 0;
}

// Only allowed while there are no users at all: creates the first admin
export async function setupFirstAdmin({ fullName, phone, password }) {
  if (!(await needsSetup())) throw new AppError(403, 'Kurulum zaten yapılmış. Giriş yapın.');
  const hash = await bcrypt.hash(password, 12);
  const [result] = await pool.query(
    "INSERT INTO users (full_name, phone, password_hash, role, must_change_password) VALUES (?, ?, ?, 'admin', FALSE)",
    [fullName, phone, hash],
  );
  return publicUser({ id: result.insertId, full_name: fullName, phone, role: 'admin', must_change_password: false });
}

export async function login({ phone, password }) {
  const [rows] = await pool.query(`SELECT ${USER_FIELDS}, password_hash FROM users WHERE phone = ?`, [phone]);
  const user = rows[0];
  // Same message for "no such phone" and "wrong password", so nobody can guess phone numbers
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) throw new AppError(401, 'Telefon numarası ya da şifre yanlış.');
  if (!user.is_active) throw new AppError(403, 'Bu hesap kapatılmış. Yöneticinize danışın.');
  await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);
  return publicUser(user);
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const [[user]] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [userId]);
  if (!(await bcrypt.compare(currentPassword, user.password_hash))) throw new AppError(400, 'Şu anki şifre yanlış.');
  const hash = await bcrypt.hash(newPassword, 12);
  await pool.query('UPDATE users SET password_hash = ?, must_change_password = FALSE WHERE id = ?', [hash, userId]);
}

// ---- Staff accounts (admin only) ----

export async function listUsers() {
  const [rows] = await pool.query(`SELECT ${USER_FIELDS}, last_login_at FROM users ORDER BY is_active DESC, full_name`);
  return rows.map((u) => ({ ...publicUser(u), isActive: Boolean(u.is_active), lastLoginAt: u.last_login_at }));
}

// The admin gives a temporary password; the person must change it at first login
export async function createUser({ fullName, phone, role, password }) {
  const hash = await bcrypt.hash(password, 12);
  try {
    const [result] = await pool.query(
      'INSERT INTO users (full_name, phone, password_hash, role, must_change_password) VALUES (?, ?, ?, ?, TRUE)',
      [fullName, phone, hash, role],
    );
    return { id: result.insertId };
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new AppError(409, 'Bu telefon numarasıyla bir hesap zaten var.');
    throw err;
  }
}

export async function setActive(adminId, userId, isActive) {
  if (adminId === userId && !isActive) throw new AppError(400, 'Kendi hesabınızı kapatamazsınız.');
  const [result] = await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [isActive, userId]);
  if (result.affectedRows === 0) throw new AppError(404, 'Kullanıcı bulunamadı.');
  return { id: userId, isActive };
}

export async function resetPassword(userId, password) {
  const hash = await bcrypt.hash(password, 12);
  const [result] = await pool.query('UPDATE users SET password_hash = ?, must_change_password = TRUE WHERE id = ?', [hash, userId]);
  if (result.affectedRows === 0) throw new AppError(404, 'Kullanıcı bulunamadı.');
  return { id: userId };
}

