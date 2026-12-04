-- 010_widen_color_and_fix_turkish.sql
-- 1) "Marks" (color column) can hold a longer description like "Sarı, sol kulağı kesik".
-- 2) If seed data was loaded with the wrong character set, "Köpek" looks like "KÃ¶pek".
--    This repairs only such broken rows; correct rows are not touched.
SET NAMES utf8mb4;
USE shelter_db;

ALTER TABLE animals MODIFY color VARCHAR(120) NULL;

UPDATE species            SET name = CONVERT(CAST(CONVERT(name USING latin1) AS BINARY) USING utf8mb4) WHERE HEX(name) REGEXP '^(..)*C38[345]';
UPDATE expense_categories SET name = CONVERT(CAST(CONVERT(name USING latin1) AS BINARY) USING utf8mb4) WHERE HEX(name) REGEXP '^(..)*C38[345]';
UPDATE vaccine_types      SET name = CONVERT(CAST(CONVERT(name USING latin1) AS BINARY) USING utf8mb4) WHERE HEX(name) REGEXP '^(..)*C38[345]';
UPDATE shelter_profile    SET name = CONVERT(CAST(CONVERT(name USING latin1) AS BINARY) USING utf8mb4) WHERE HEX(name) REGEXP '^(..)*C38[345]';
