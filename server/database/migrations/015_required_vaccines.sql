-- 015: which vaccines each species must have (chosen by the shelter in Settings).
-- The Health page lists animals that have never had one of their required vaccines.
USE shelter_db;

CREATE TABLE IF NOT EXISTS species_required_vaccines (
  species_id      INT UNSIGNED NOT NULL,
  vaccine_type_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (species_id, vaccine_type_id),
  KEY idx_required_vaccine (vaccine_type_id),
  CONSTRAINT fk_required_species FOREIGN KEY (species_id) REFERENCES species (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_required_vaccine FOREIGN KEY (vaccine_type_id) REFERENCES vaccine_types (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Rabies is required by law for cats and dogs in Türkiye; shelters can change this
INSERT IGNORE INTO species_required_vaccines (species_id, vaccine_type_id)
SELECT s.id, v.id FROM species s JOIN vaccine_types v ON v.name = 'Kuduz'
 WHERE s.name IN ('Köpek', 'Kedi');
