// Shelters rarely know a birth date, so staff type an approximate age instead
import { localDate } from './format.js';

// birth date <-> "3 yıl" / "5 ay"
export function ageFromBirth(birthDate) {
  if (!birthDate) return { amount: '', unit: 'Yıl' };
  const b = new Date(birthDate);
  const now = new Date();
  const months = (now.getFullYear() - b.getFullYear()) * 12 + now.getMonth() - b.getMonth();
  return months < 12 ? { amount: String(Math.max(months, 0)), unit: 'Ay' } : { amount: String(Math.floor(months / 12)), unit: 'Yıl' };
}
export function birthFromAge(amount, unit) {
  if (amount === '' || Number(amount) < 0) return null;
  const d = new Date();
  d.setMonth(d.getMonth() - Number(amount) * (unit === 'Yıl' ? 12 : 1));
  return localDate(d);
}
