-- 003_create_animals.sql
-- The heart of the system: every animal in the shelter, and its photos.
-- Compatible with MariaDB 10.11 and MySQL 8.

USE shelter_db;

CREATE TABLE animals (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name               VARCHAR(60)  NULL,
  species_id         INT UNSIGNED NOT NULL,
  breed              VARCHAR(60)  NULL,
  sex                ENUM('male', 'female', 'unknown') NOT NULL DEFAULT 'unknown',
  birth_date         DATE         NULL,
  color              VARCHAR(40)  NULL,
  weight_kg          DECIMAL(5,2) NULL,
  microchip_no       VARCHAR(20)  NULL,
  is_neutered        BOOLEAN      NOT NULL DEFAULT FALSE,
  neutered_on        DATE         NULL,
  health_status      ENUM('healthy', 'under_treatment', 'chronic', 'critical') NOT NULL DEFAULT 'healthy',
  status             ENUM('in_shelter', 'adoptable', 'reserved', 'adopted', 'deceased', 'transferred') NOT NULL DEFAULT 'in_shelter',
  intake_date        DATE         NOT NULL,
  exit_date          DATE         NULL,
  exit_note          VARCHAR(255) NULL,
  is_public_listed   BOOLEAN      NOT NULL DEFAULT FALSE,
  rescue_case_id     INT UNSIGNED NULL,  -- foreign key is added later, when rescue_cases exists
  intake_type        ENUM('stray', 'surrendered', 'transfer', 'born') NOT NULL DEFAULT 'stray',
  section_id         INT UNSIGNED NULL,
  public_description TEXT         NULL,
  internal_notes     TEXT         NULL,
  created_by         INT UNSIGNED NULL,
  created_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_animals_microchip (microchip_no),
  KEY idx_animals_status_species (status, species_id),
  KEY idx_animals_rescue_case (rescue_case_id),
  CONSTRAINT fk_animals_species FOREIGN KEY (species_id) REFERENCES species (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_animals_section FOREIGN KEY (section_id) REFERENCES sections (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_animals_created_by FOREIGN KEY (created_by) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_animals_weight   CHECK (weight_kg IS NULL OR weight_kg > 0),
  CONSTRAINT chk_animals_neutered CHECK (neutered_on IS NULL OR is_neutered = 1),
  CONSTRAINT chk_animals_exit     CHECK (exit_date IS NULL OR exit_date >= intake_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Photos live on disk; the table only keeps the file path
CREATE TABLE animal_photos (
  id          INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  animal_id   INT UNSIGNED     NOT NULL,
  file_path   VARCHAR(255)     NOT NULL,
  is_primary  BOOLEAN          NOT NULL DEFAULT FALSE,
  sort_order  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  uploaded_at DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_animal_photos_animal (animal_id, sort_order),
  CONSTRAINT fk_animal_photos_animal FOREIGN KEY (animal_id) REFERENCES animals (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
