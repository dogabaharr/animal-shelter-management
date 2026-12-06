// Fills the database with a realistic, made-up shelter for demos and screenshots.
//
//   npm run seed:demo            -> only runs on an empty database (no animals yet)
//   npm run seed:demo -- --reset -> DELETES all animals, people, money records and staff first
//
// Demo login: phone 0500 000 00 00, password demo1234
// All names, phone numbers and the IBAN below are invented.
import fs from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import { pool } from '../src/config/db.js';
import { env } from '../src/config/env.js';

const RESET = process.argv.includes('--reset');
const PHOTO_DIR = new URL('demo-photos/', import.meta.url); // optional: put 1.jpg, 2.jpg ... here

// Dates relative to today, so the demo always looks fresh
const day = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const monthsAgo = (m) => day(-Math.round(m * 30.4));

const ANIMALS = [
  // name, species, sex, age in months, marks, status, intake (days ago), health, public description
  ['Karamel', 'Köpek', 'female', 24, 'Sarı, kısa tüylü', 'adoptable', 120, 'healthy', 'Çok uysal ve sevecen. Tasmayla yürümeyi biliyor, çocuklarla ve diğer köpeklerle iyi anlaşır.'],
  ['Zeytin', 'Kedi', 'male', 10, 'Siyah, yeşil gözlü', 'adoptable', 45, 'healthy', 'Oyuncu ve meraklı bir genç. Kum kabını kullanıyor, kucakta uyumayı çok seviyor.'],
  ['Paşa', 'Köpek', 'male', 60, 'Kahverengi, iri yapılı', 'adoptable', 300, 'healthy', 'Sakin, ağırbaşlı bir dost. Bahçeli bir ev onun için harika olur.'],
  ['Minnoş', 'Kedi', 'female', 36, 'Tekir', 'adoptable', 90, 'healthy', 'Biraz utangaç ama güvenini kazanınca çok sevgi dolu. Sessiz bir ev arıyor.'],
  ['Fındık', 'Köpek', 'female', 5, 'Kahve beyaz, yavru', 'adoptable', 20, 'healthy', 'Enerjisi bitmeyen tatlı bir yavru. Aşıları devam ediyor, tuvalet eğitimine başladı.'],
  ['Duman', 'Kedi', 'male', 48, 'Gri, uzun tüylü', 'in_shelter', 200, 'chronic', null],
  [null, 'Köpek', 'male', 36, 'Siyah, sol kulağı kesik', 'in_shelter', 400, 'healthy', null],
  [null, 'Köpek', 'female', 18, 'Beyaz, sarı lekeli', 'in_shelter', 150, 'under_treatment', null],
  ['Boncuk', 'Köpek', 'female', 84, 'Sarı, yaşlı', 'in_shelter', 700, 'healthy', null],
  [null, 'Köpek', 'unknown', 12, 'Kara, kısa kuyruklu', 'in_shelter', 2, 'healthy', null],
  ['Pamuk', 'Kedi', 'female', 3, 'Beyaz yavru', 'in_shelter', 1, 'healthy', null],
  ['Tarçın', 'Köpek', 'male', 30, 'Kızıl kahve', 'reserved', 100, 'healthy', 'Neşeli ve sadık. Topla oynamaya bayılıyor.'],
  ['Limon', 'Köpek', 'female', 20, 'Sarı beyaz', 'adopted', 180, 'healthy', null],
  ['Bulut', 'Kedi', 'male', 14, 'Beyaz gri', 'adopted', 140, 'healthy', null],
];

const DATA_TABLES = [
  'activity_logs', 'donations', 'animal_needs', 'rescue_case_updates', 'rescue_cases', 'adoption_followups',
  'adoptions', 'adoption_applications', 'contacts', 'treatment_medications', 'treatments', 'vaccinations',
  'expenses', 'animal_photos', 'animals', 'users', 'supplies', 'volunteer_tasks', 'volunteers',
];

async function idByName(conn, table, name) {
  const [[row]] = await conn.query(`SELECT id FROM ${table} WHERE name = ?`, [name]);
  if (!row) throw new Error(`"${name}" bulunamadı (${table}). Önce tüm migration dosyalarını çalıştırın.`);
  return row.id;
}

async function contact(conn, fullName, phone) {
  const [r] = await conn.query(
    "INSERT INTO contacts (full_name, phone, kvkk_consent_at, consent_method) VALUES (?, ?, NOW(), 'web_form')",
    [fullName, phone]);
  return r.insertId;
}

// Collected first, written at the end in date order, so "Son işlemler" reads naturally
const logs = [];
const log = (conn, entityType, entityId, description, when) => logs.push([entityType, entityId, description, when]);

async function main() {
  const conn = await pool.getConnection();
  try {
    const [[{ count }]] = await conn.query('SELECT COUNT(*) AS count FROM animals');
    if (count > 0 && !RESET) {
      console.log('Veritabanında zaten hayvan var. Hepsini silip demo verisi yüklemek için: npm run seed:demo -- --reset');
      return;
    }

    if (RESET) {
      console.log('Eski kayıtlar siliniyor...');
      await conn.query('SET FOREIGN_KEY_CHECKS = 0');
      for (const table of DATA_TABLES) await conn.query(`TRUNCATE TABLE ${table}`);
      await conn.query('SET FOREIGN_KEY_CHECKS = 1');
      await fs.rm(new URL('animals/', env.uploadDir), { recursive: true, force: true });
    }

    await conn.beginTransaction();

    await conn.query(
      `UPDATE shelter_profile SET name = ?, phone = ?, city = ?, district = ?, address = ?, iban = ?, iban_holder = ?,
              instagram_url = ?, x_url = ?, facebook_url = ?, about_text = ?, logo_path = NULL, kvkk_text = NULL, show_adoption = TRUE, show_rescue_form = TRUE, show_supply_needs = TRUE WHERE id = 1`,
      ['Mutlu Patiler Derneği', '05000000000', 'İzmir', 'Bornova', 'Örnek Mah. Patiler Sok. No: 1', 'TR000006200000000000000000',
        'Mutlu Patiler Derneği', 'instagram.com/mutlupatiler.demo', 'x.com/mutlupatiler_demo', 'facebook.com/mutlupatiler.demo',
        '2016 yılından beri sokak hayvanlarını tedavi ediyor, kısırlaştırıyor ve yuva buluyoruz. '
        + 'Tamamen gönüllülerle ve bağışlarla ayakta duran küçük bir derneğiz.'],
    );

    const hash = await bcrypt.hash('demo1234', 12);
    const [admin] = await conn.query(
      "INSERT INTO users (full_name, phone, password_hash, role, must_change_password) VALUES ('Demo Yönetici', '05000000000', ?, 'admin', FALSE)",
      [hash]);
    await conn.query(
      "INSERT INTO users (full_name, phone, password_hash, role, must_change_password) VALUES ('Ayşe Gönüllü', '05000000001', ?, 'staff', FALSE)",
      [hash]);

    const species = { Köpek: await idByName(conn, 'species', 'Köpek'), Kedi: await idByName(conn, 'species', 'Kedi') };
    const vaccine = {
      kuduz: await idByName(conn, 'vaccine_types', 'Kuduz'),
      karmaKopek: await idByName(conn, 'vaccine_types', 'Karma aşı (köpek)'),
      karmaKedi: await idByName(conn, 'vaccine_types', 'Karma aşı (kedi)'),
      icParazit: await idByName(conn, 'vaccine_types', 'İç parazit'),
    };

    // Animals
    const ids = {};
    for (const [i, [name, sp, sex, ageMonths, marks, status, daysAgo, health, description]] of ANIMALS.entries()) {
      const exit = status === 'adopted' ? day(name === 'Limon' ? -1 : -23) : null;
      const [r] = await conn.query(
        `INSERT INTO animals (name, species_id, sex, birth_date, color, health_status, status, intake_date, exit_date,
                              is_public_listed, public_description, is_neutered, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, species[sp], sex, monthsAgo(ageMonths), marks, health, status, day(-daysAgo), exit,
          status === 'adoptable', description, ageMonths > 8, admin.insertId]);
      ids[name || `#${i}`] = r.insertId;
      await log(conn, 'animal', r.insertId, `Yeni hayvan: ${name || `#${r.insertId}`}`, `${day(-daysAgo)} 10:00:00`);
    }

    // Optional demo photos: scripts/demo-photos/<animal name>.jpg
    for (const name of Object.keys(ids)) {
      try {
        const buffer = await fs.readFile(new URL(`${name}.jpg`, PHOTO_DIR));
        const { saveImage } = await import('../src/services/image.service.js');
        const filePath = await saveImage({ buffer }, { folder: 'animals', prefix: ids[name] });
        await conn.query('INSERT INTO animal_photos (animal_id, file_path, is_primary, sort_order) VALUES (?, ?, TRUE, 0)',
          [ids[name], filePath]);
      } catch {
        // no photo for this one
      }
    }

    // Vaccinations: most are up to date, a few are late or due soon so the Health page has something to show
    const vacc = async (animal, type, givenDaysAgo, repeatDays) => {
      await conn.query(
        'INSERT INTO vaccinations (animal_id, vaccine_type_id, administered_on, next_due_on) VALUES (?, ?, ?, ?)',
        [ids[animal], type, day(-givenDaysAgo), repeatDays ? day(-givenDaysAgo + repeatDays) : null]);
    };
    await vacc('Karamel', vaccine.kuduz, 100, 365);
    await vacc('Karamel', vaccine.karmaKopek, 100, 365);
    await vacc('Paşa', vaccine.kuduz, 350, 365);        // due in 15 days
    await vacc('Paşa', vaccine.icParazit, 95, 90);      // 5 days late
    await vacc('Zeytin', vaccine.karmaKedi, 40, 365);
    await vacc('Minnoş', vaccine.kuduz, 80, 365);
    await vacc('Fındık', vaccine.karmaKopek, 15, 30);   // puppy series, due in 15 days
    await vacc('Boncuk', vaccine.kuduz, 372, 365);      // a week late
    await vacc('#6', vaccine.kuduz, 200, 365);
    await vacc('Tarçın', vaccine.kuduz, 90, 365);
    await vacc('Duman', vaccine.icParazit, 88, 90);     // due in 2 days

    // Expenses this month and last month
    const cat = async (name) => idByName(conn, 'expense_categories', name);
    const expenses = [
      [-2, 'Mama', 4800, '15 çuval köpek maması'],
      [-5, 'Veteriner', 1750, 'Fındık ve Pamuk muayene'],
      [-9, 'İlaç', 620, 'Antibiyotik ve pire damlası'],
      [-12, 'Kısırlaştırma', 2400, 'İki dişi köpek'],
      [-35, 'Mama', 4500, '14 çuval köpek maması'],
      [-40, 'Kira ve faturalar', 1900, 'Elektrik ve su'],
      [-45, 'Aşı', 1300, 'Kuduz ve karma aşılar'],
    ];
    for (const [offset, name, amount, description] of expenses) {
      await conn.query('INSERT INTO expenses (spent_on, category_id, amount, description, created_by) VALUES (?, ?, ?, ?, ?)',
        [day(offset), await cat(name), amount, description, admin.insertId]);
    }

    // Supplies on hand; cat food is running low so the home page shows a reminder
    const supplies = [
      ['Köpek maması', 'kg', 85, 30],
      ['Kedi maması', 'kg', 6, 10],
      ['Kedi kumu', 'torba', 4, 3],
      ['Pire-kene damlası', 'adet', 12, 5],
      ['Battaniye', 'adet', 20, null],
      ['Çamaşır suyu', 'litre', 8, 2],
    ];
    for (const [name, unit, quantity, min] of supplies) {
      await conn.query('INSERT INTO supplies (name, unit, quantity, min_quantity) VALUES (?, ?, ?, ?)', [name, unit, quantity, min]);
    }

    // Volunteers and the jobs given to them (made-up people, 0500 test numbers)
    const volunteerRows = [
      ['Selin Y.', '05000000101', 'Hafta sonları müsait'],
      ['Emre K.', '05000000102', 'Arabası var, veterinere götürebilir'],
      ['Derya A.', '05000000103', 'Fotoğraf çekiyor'],
      ['Burak T.', '05000000104', null],
    ];
    const vid = {};
    for (const [name, phone, note] of volunteerRows) {
      const [r] = await conn.query('INSERT INTO volunteers (full_name, phone, note) VALUES (?, ?, ?)', [name, phone, note]);
      vid[name] = r.insertId;
    }
    // [title, volunteer, due (days from today), done (days ago) or null]
    const tasks = [
      ['Mama dağıtımı (sokak noktaları)', 'Selin Y.', 0, null],
      ['Pamuk\'u aşıya götürme', 'Emre K.', 2, null],
      ['Yuva arayanların fotoğrafları', 'Derya A.', 5, null],
      ['Barınak temizliği', null, 1, null],
      ['Mama dağıtımı (sokak noktaları)', 'Selin Y.', -7, 7],
      ['Boncuk\'u veterinere götürme', 'Emre K.', -4, 4],
      ['Stant: Kordon pazarı', 'Burak T.', -12, 12],
      ['Fotoğraf çekimi', 'Derya A.', -9, 9],
    ];
    for (const [title, who, due, doneAgo] of tasks) {
      await conn.query('INSERT INTO volunteer_tasks (title, volunteer_id, due_on, done_at) VALUES (?, ?, ?, ?)',
        [title, who ? vid[who] : null, day(due), doneAgo === null ? null : `${day(-doneAgo)} 17:00:00`]);
    }

    // Donations that reached the bank account
    const donations = [
      ['Elif K.', 500, 'received', -1, 'Mama için 💛'],
      ['Mert A.', 1000, 'received', -2, null],
      ['İsimsiz', 250, 'received', 0, null],
      ['Hakan S.', 400, 'received', -8, null],
      ['Zeynep T.', 2000, 'received', -15, 'Paşa için'],
      ['Can D.', 750, 'received', -33, null],
    ];
    for (const [donor, amount, status, offset, message] of donations) {
      const when = `${day(offset)} 12:00:00`;
      const [r] = await conn.query(
        `INSERT INTO donations (donor_name, amount, payment_method, message, status, received_at, created_at)
         VALUES (?, ?, 'bank_transfer', ?, ?, ?, ?)`,
        [donor, amount, message, status, status === 'received' ? when : null, when]);
      if (status === 'received') await log(conn, 'donation', r.insertId, `Bağış: ${donor} ${amount} TL`, when);
    }

    // Adoption applications
    const apply = async (animal, fullName, phone, motivation, status, daysAgo, source = 'website') => {
      const contactId = await contact(conn, fullName, phone);
      const [r] = await conn.query(
        'INSERT INTO adoption_applications (animal_id, contact_id, motivation, source, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [ids[animal], contactId, motivation, source, status, `${day(-daysAgo)} 18:30:00`]);
      return r.insertId;
    };
    await apply('Karamel', 'Deniz Arslan', '05000000011', 'Bahçeli müstakil evde yaşıyoruz, daha önce köpek baktım.', 'pending', 1);
    await apply('Zeytin', 'Burcu Şahin', '05000000012', 'Evden çalışıyorum, kedimin yalnız kalmayacağı bir ev.', 'pending', 0);
    await apply('Tarçın', 'Emre Koç', '05000000013', 'Çocuklarım köpek istiyor, tanışmaya geldik.', 'reviewing', 3, 'in_person');
    for (const [animal, fullName, phone, daysAgo] of [['Limon', 'Gizem Öz', '05000000014', 1], ['Bulut', 'Kaan Er', '05000000015', 23]]) {
      const appId = await apply(animal, fullName, phone, null, 'approved', daysAgo + 5);
      await conn.query('INSERT INTO adoptions (application_id, adopted_on) VALUES (?, ?)', [appId, day(-daysAgo)]);
      await log(conn, 'adoption', appId, `${animal} yuvasına kavuştu 🎉`, `${day(-daysAgo)} 15:00:00`);
    }

    // Rescue reports (ihbar): by phone, and one sent from the public site with a map pin
    const rescue = async (district, place, sp, description, urgency, status, web = null) => {
      const reporter = await contact(conn, web ? 'Siteden bildiren' : 'Arayan vatandaş', web ? '05000000021' : '05000000020');
      const [r] = await conn.query(
        `INSERT INTO rescue_cases (reporter_contact_id, city, district, location_detail, latitude, longitude, source,
                                   species_id, description, urgency, status)
         VALUES (?, 'İzmir', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [reporter, district, place, web?.lat ?? null, web?.lng ?? null, web ? 'website' : 'phone',
          species[sp], description, urgency, status]);
      await conn.query('INSERT INTO rescue_case_updates (case_id, status, note) VALUES (?, ?, ?)',
        [r.insertId, status, web ? 'Açık siteden ihbar geldi.' : 'Telefonla ihbar alındı.']);
      return r.insertId;
    };
    await rescue('Karşıyaka', 'Çarşı girişi, eczane önü', 'Köpek', 'Arka bacağı aksıyor, yürümekte zorlanıyor.', 'urgent', 'new');
    await rescue('Buca', 'Park içi, çocuk parkı yanı', 'Kedi', 'Gözleri akan yavru kedi.', 'normal', 'transport_planned');
    await rescue('Bornova', 'Küçükpark, otobüs durağının arkası', 'Köpek', 'İki gündür aynı yerde yatıyor, su koydum.',
      'normal', 'new', { lat: 38.4622, lng: 27.2161 });

    logs.sort((a, b) => a[3].localeCompare(b[3]));
    for (const row of logs) {
      await conn.query(
        "INSERT INTO activity_logs (action, entity_type, entity_id, description, created_at) VALUES ('create', ?, ?, ?, ?)", row);
    }

    await conn.commit();
    console.log('Demo verisi yüklendi: %d hayvan. Giriş: 0500 000 00 00 / demo1234', ANIMALS.length);
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Demo verisi yüklenemedi:', err.message);
  process.exitCode = 1;
});
