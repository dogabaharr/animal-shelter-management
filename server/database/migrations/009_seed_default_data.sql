-- 009_seed_default_data.sql
-- Starting data so the app is usable right after installation.
-- INSERT IGNORE: running this file twice does not create duplicates.
-- Every list here can be edited later from the panel.
-- The first admin user is NOT created here: its password must be hashed with bcrypt,
-- so we will create it with a small Node.js script in the backend stage.

USE shelter_db;

INSERT IGNORE INTO species (name) VALUES
  ('Köpek'), ('Kedi'), ('At'), ('Eşek'), ('Keçi');

INSERT IGNORE INTO expense_categories (name) VALUES
  ('Mama'), ('Veteriner'), ('İlaç'), ('Aşı'), ('Kısırlaştırma'),
  ('Nakil'), ('Temizlik'), ('Kira ve faturalar'), ('Diğer');

INSERT IGNORE INTO vaccine_types (name, species_id, repeat_interval_days) VALUES
  ('Kuduz', NULL, 365);

INSERT IGNORE INTO modules (code, name, is_enabled) VALUES
  ('adoption',    'Sahiplendirme', TRUE),
  ('sponsorship', 'Bağış',         TRUE),
  ('rescue',      'İhbar ve nakil', TRUE);

INSERT IGNORE INTO shelter_profile (id, name) VALUES (1, 'Barınağım');
