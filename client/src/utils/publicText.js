// Small helpers for the public website texts
import { ageText } from './animal.js';

const SEX = { male: 'Erkek', female: 'Dişi', unknown: '' };
const SPECIES_EMOJI = { Köpek: '🐶', Kedi: '🐱', At: '🐴', Eşek: '🫏', Keçi: '🐐', Tavşan: '🐰' };

export const speciesEmoji = (species) => SPECIES_EMOJI[species] || '🐾';
export const displayName = (a) => a.name || `Minik dost #${a.id}`;

// ["Köpek", "Dişi", "yaklaşık 3 yaşında"]
export const facts = (a) => [a.species, SEX[a.sex], ageText(a.birth_date)].filter(Boolean);

// Turkish mobile "0555 123 45 67" -> "905551234567" for tel: and WhatsApp links
export function internationalPhone(phone) {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('90')) return digits;
  if (digits.startsWith('0')) return `9${digits}`;
  return `90${digits}`;
}

// "05550000000" -> "0555 000 00 00"
export function prettyPhone(phone) {
  const d = (phone || '').replace(/\D/g, '');
  return d.length === 11 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9)}` : phone;
}

// "TR330006100519786457841326" -> "TR33 0006 1005 1978 6457 8413 26"
export const prettyIban = (iban) => (iban || '').replace(/(.{4})/g, '$1 ').trim();

// Social media accounts set in Settings; "instagram.com/x" also works without https://
const SOCIALS = [
  ['instagram_url', 'Instagram', '📸'],
  ['x_url', 'X (Twitter)', '✖️'],
  ['facebook_url', 'Facebook', '👍'],
  ['tiktok_url', 'TikTok', '🎵'],
  ['youtube_url', 'YouTube', '▶️'],
];
const withHttps = (url) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

export const socialLinks = (site) =>
  SOCIALS.filter(([key]) => site?.[key]).map(([key, label, icon]) => ({ key, label, icon, href: withHttps(site[key].trim()) }));
