// Shelter details (name, phone, IBAN) and the editable short lists
import { pool } from '../config/db.js';
import { saveImage, removeImage, imageUrl } from './image.service.js';

const PROFILE_FIELDS = 'name, logo_path, phone, city, district, address, iban, iban_holder, instagram_url, x_url, facebook_url, tiktok_url, youtube_url, about_text, kvkk_text, show_adoption, show_rescue_form, show_supply_needs';

export async function getProfile() {
  const [[row]] = await pool.query(`SELECT ${PROFILE_FIELDS} FROM shelter_profile WHERE id = 1`);
  const { logo_path: logoPath, show_adoption: showAdoption, show_rescue_form: showRescueForm, show_supply_needs: showSupplyNeeds, ...rest } = row;
  return { ...rest, showAdoption: Boolean(showAdoption), showRescueForm: Boolean(showRescueForm), showSupplyNeeds: Boolean(showSupplyNeeds), logoUrl: imageUrl(logoPath) };
}

export async function setShowRescueForm(enabled) {
  await pool.query('UPDATE shelter_profile SET show_rescue_form = ? WHERE id = 1', [enabled]);
  return getProfile();
}

export async function setShowSupplyNeeds(enabled) {
  await pool.query('UPDATE shelter_profile SET show_supply_needs = ? WHERE id = 1', [enabled]);
  return getProfile();
}

export async function setShowAdoption(enabled) {
  await pool.query('UPDATE shelter_profile SET show_adoption = ? WHERE id = 1', [enabled]);
  return getProfile();
}

// The logo is kept square-ish and small; the old file is removed
export async function setLogo(file) {
  const filePath = await saveImage(file, { folder: 'site', prefix: 'logo', size: 400 });
  const [[old]] = await pool.query('SELECT logo_path FROM shelter_profile WHERE id = 1');
  await pool.query('UPDATE shelter_profile SET logo_path = ? WHERE id = 1', [filePath]);
  await removeImage(old?.logo_path);
  return getProfile();
}

export async function removeLogo() {
  const [[old]] = await pool.query('SELECT logo_path FROM shelter_profile WHERE id = 1');
  await pool.query('UPDATE shelter_profile SET logo_path = NULL WHERE id = 1');
  await removeImage(old?.logo_path);
  return getProfile();
}

export async function updateProfile(data) {
  await pool.query(
    `UPDATE shelter_profile
        SET name = ?, phone = ?, city = ?, district = ?, address = ?,
            iban = ?, iban_holder = ?, instagram_url = ?, x_url = ?, facebook_url = ?,
            tiktok_url = ?, youtube_url = ?, about_text = ?, kvkk_text = ?
      WHERE id = 1`,
    [data.name, data.phone, data.city, data.district, data.address,
      data.iban, data.ibanHolder, data.instagramUrl, data.xUrl, data.facebookUrl,
      data.tiktokUrl, data.youtubeUrl, data.aboutText, data.kvkkText],
  );
  return getProfile();
}

// Same name in different case is not added twice
export async function addVaccineType({ name, repeatDays }) {
  const [found] = await pool.query('SELECT id, name, repeat_interval_days FROM vaccine_types WHERE name = ?', [name]);
  if (found.length > 0) return found[0];
  const [result] = await pool.query('INSERT INTO vaccine_types (name, repeat_interval_days) VALUES (?, ?)', [name, repeatDays]);
  return { id: result.insertId, name, repeat_interval_days: repeatDays };
}

export async function addExpenseCategory(name) {
  const [found] = await pool.query('SELECT id, name FROM expense_categories WHERE name = ?', [name]);
  if (found.length > 0) return found[0];
  const [result] = await pool.query('INSERT INTO expense_categories (name) VALUES (?)', [name]);
  return { id: result.insertId, name };
}
