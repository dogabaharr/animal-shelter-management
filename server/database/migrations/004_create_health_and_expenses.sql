-- 004_create_health_and_expenses.sql
-- Expenses (the single place where money spent is recorded),
-- then vaccinations, treatments and the medicines used in a treatment.
-- expenses comes first because vaccinations and treatments point to it.
-- Compatible with MariaDB 10.11 and MySQL 8.

USE shelter_db;

-- Every lira spent: food, medicine, clinic bills...
CREATE TABLE expenses (
  id           INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  spent_on     DATE          NOT NULL,
  category_id  INT UNSIGNED  NOT NULL,
  amount       DECIMAL(10,2) NOT NULL,
  description  VARCHAR(255)  NULL,
  animal_id    INT UNSIGNED  NULL,
  clinic_id    INT UNSIGNED  NULL,
  need_id      INT UNSIGNED  NULL,  -- foreign key is added later, when animal_needs exists
  receipt_path VARCHAR(255)  NULL,
  created_by   INT UNSIGNED  NULL,
  created_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_expenses_spent_on (spent_on),
  KEY idx_expenses_need (need_id),
  CONSTRAINT fk_expenses_category FOREIGN KEY (category_id) REFERENCES expense_categories (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_expenses_animal FOREIGN KEY (animal_id) REFERENCES animals (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_expenses_clinic FOREIGN KEY (clinic_id) REFERENCES clinics (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_expenses_created_by FOREIGN KEY (created_by) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_expenses_amount CHECK (amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One row per vaccine given to one animal.
-- Bulk vaccination = many rows sharing the same expense_id.
CREATE TABLE vaccinations (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  animal_id       INT UNSIGNED NOT NULL,
  vaccine_type_id INT UNSIGNED NOT NULL,
  administered_on DATE         NOT NULL,
  next_due_on     DATE         NULL,
  veterinarian_id INT UNSIGNED NULL,
  clinic_id       INT UNSIGNED NULL,
  expense_id      INT UNSIGNED NULL,
  batch_no        VARCHAR(40)  NULL,
  notes           VARCHAR(255) NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_vaccinations_latest (animal_id, vaccine_type_id, administered_on),
  KEY idx_vaccinations_next_due (next_due_on),
  CONSTRAINT fk_vaccinations_animal FOREIGN KEY (animal_id) REFERENCES animals (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_vaccinations_type FOREIGN KEY (vaccine_type_id) REFERENCES vaccine_types (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_vaccinations_vet FOREIGN KEY (veterinarian_id) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_vaccinations_clinic FOREIGN KEY (clinic_id) REFERENCES clinics (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_vaccinations_expense FOREIGN KEY (expense_id) REFERENCES expenses (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_vaccinations_next_due CHECK (next_due_on IS NULL OR next_due_on > administered_on)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Illnesses, injuries and operations
CREATE TABLE treatments (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  animal_id       INT UNSIGNED NOT NULL,
  diagnosis       VARCHAR(150) NOT NULL,
  description     TEXT         NULL,
  start_date      DATE         NOT NULL,
  end_date        DATE         NULL,
  status          ENUM('ongoing', 'completed') NOT NULL DEFAULT 'ongoing',
  expense_id      INT UNSIGNED NULL,
  clinic_id       INT UNSIGNED NULL,
  vet_name        VARCHAR(100) NULL,
  veterinarian_id INT UNSIGNED NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_treatments_animal (animal_id, start_date),
  KEY idx_treatments_status (status),
  CONSTRAINT fk_treatments_animal FOREIGN KEY (animal_id) REFERENCES animals (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_treatments_expense FOREIGN KEY (expense_id) REFERENCES expenses (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_treatments_clinic FOREIGN KEY (clinic_id) REFERENCES clinics (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_treatments_vet FOREIGN KEY (veterinarian_id) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_treatments_dates CHECK (end_date IS NULL OR end_date >= start_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Many-to-many: one treatment uses many medicines, one medicine is used in many treatments
CREATE TABLE treatment_medications (
  treatment_id  INT UNSIGNED NOT NULL,
  medication_id INT UNSIGNED NOT NULL,
  dosage        VARCHAR(50)  NULL,
  frequency     VARCHAR(50)  NULL,
  PRIMARY KEY (treatment_id, medication_id),
  KEY idx_treatment_medications_med (medication_id),
  CONSTRAINT fk_tm_treatment FOREIGN KEY (treatment_id) REFERENCES treatments (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tm_medication FOREIGN KEY (medication_id) REFERENCES medications (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
