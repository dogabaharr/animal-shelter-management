-- 012_common_vaccines.sql
-- Common shelter vaccines, so staff don't start with only "Kuduz".
-- species_id NULL = for every species. Shelters can add more from Ayarlar.
-- INSERT IGNORE: a vaccine that already exists (same name) is skipped.
SET NAMES utf8mb4;
USE shelter_db;

INSERT IGNORE INTO vaccine_types (name, species_id, repeat_interval_days)
SELECT v.name, s.id, v.days
  FROM (
        SELECT 'Karma aşı (köpek)' AS name, 'Köpek' AS species, 365 AS days
  UNION SELECT 'Bronşin (barınak öksürüğü)', 'Köpek', 365
  UNION SELECT 'Karma aşı (kedi)', 'Kedi', 365
  UNION SELECT 'Lösemi (FeLV)', 'Kedi', 365
       ) v
  JOIN species s ON s.name = v.species;

INSERT IGNORE INTO vaccine_types (name, species_id, repeat_interval_days) VALUES
  ('İç parazit', NULL, 90),
  ('Dış parazit', NULL, 60);
