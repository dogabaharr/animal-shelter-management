// One animal's card: details, photos and vaccine history
import { pool } from '../config/db.js';
import { saveImage, removeImage } from './image.service.js';
import { AppError } from '../utils/AppError.js';
import { today } from '../validators/common.js';

const PRESENT = ['in_shelter', 'adoptable', 'reserved'];

export async function getAnimal(id) {
  const [rows] = await pool.query(
    `SELECT a.id, a.name, a.sex, a.color AS marks, a.birth_date, a.microchip_no, a.health_status,
            a.status, a.intake_date, a.exit_date, a.public_description, s.name AS species
       FROM animals a JOIN species s ON s.id = a.species_id
      WHERE a.id = ?`, [id]);
  if (rows.length === 0) throw new AppError(404, `#${id} numaralı hayvan bulunamadı.`);
  const [photos] = await pool.query(
    'SELECT id, file_path, is_primary FROM animal_photos WHERE animal_id = ? ORDER BY is_primary DESC, sort_order, id', [id]);
  const [vaccinations] = await pool.query(
    `SELECT v.id, vt.name AS vaccine, v.administered_on, v.next_due_on
       FROM vaccinations v JOIN vaccine_types vt ON vt.id = v.vaccine_type_id
      WHERE v.animal_id = ? ORDER BY v.administered_on DESC, v.id DESC`, [id]);
  return { ...rows[0], photos: photos.map(toPhoto), vaccinations };
}

const toPhoto = (p) => ({ id: p.id, url: `/uploads/${p.file_path}`, isPrimary: Boolean(p.is_primary) });

export async function updateAnimal(id, data) {
  const [[current]] = await pool.query('SELECT status, intake_date FROM animals WHERE id = ?', [id]);
  if (!current) throw new AppError(404, `#${id} numaralı hayvan bulunamadı.`);
  if (current.status === 'adopted' && data.status !== 'adopted') {
    throw new AppError(400, 'Sahiplendirilen hayvanın durumu buradan değiştirilemez.');
  }
  // Leaving the shelter (died / transferred) sets the exit date; coming back clears it
  const leaving = ['deceased', 'transferred'].includes(data.status);
  const exitDate = leaving ? (PRESENT.includes(current.status) ? today() : undefined) : null;

  await pool.query(
    `UPDATE animals
        SET name = ?, sex = ?, color = ?, birth_date = ?, microchip_no = ?, health_status = ?,
            public_description = ?, status = ?, is_public_listed = ?
            ${exitDate === undefined ? '' : ', exit_date = ?'}
      WHERE id = ?`,
    [data.name, data.sex, data.marks, data.birthDate, data.microchipNo, data.healthStatus,
      data.publicDescription, data.status, data.status === 'adoptable',
      ...(exitDate === undefined ? [] : [exitDate]), id],
  );
  return getAnimal(id);
}

// Photos from phones are big (3–8 MB). We shrink them to max 1280 px WebP (~150 KB).
export async function addPhoto(animalId, file) {
  await getAnimal(animalId); // 404 if the animal doesn't exist
  const filePath = await saveImage(file, { folder: 'animals', prefix: animalId });
  const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM animal_photos WHERE animal_id = ?', [animalId]);
  await pool.query(
    'INSERT INTO animal_photos (animal_id, file_path, is_primary, sort_order) VALUES (?, ?, ?, ?)',
    [animalId, filePath, Number(count) === 0, Math.min(Number(count), 255)],
  );
  return getAnimal(animalId);
}

export async function deletePhoto(animalId, photoId) {
  const [[photo]] = await pool.query('SELECT file_path, is_primary FROM animal_photos WHERE id = ? AND animal_id = ?', [photoId, animalId]);
  if (!photo) throw new AppError(404, 'Fotoğraf bulunamadı.');
  await pool.query('DELETE FROM animal_photos WHERE id = ?', [photoId]);
  await removeImage(photo.file_path);
  if (photo.is_primary) {
    // The next photo becomes the main one
    await pool.query('UPDATE animal_photos SET is_primary = TRUE WHERE animal_id = ? ORDER BY sort_order, id LIMIT 1', [animalId]);
  }
  return getAnimal(animalId);
}

export async function setPrimaryPhoto(animalId, photoId) {
  const [result] = await pool.query(
    'UPDATE animal_photos SET is_primary = (id = ?) WHERE animal_id = ?', [photoId, animalId]);
  if (result.affectedRows === 0) throw new AppError(404, 'Fotoğraf bulunamadı.');
  return getAnimal(animalId);
}
