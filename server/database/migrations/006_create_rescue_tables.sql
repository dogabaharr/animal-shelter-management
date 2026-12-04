-- 006_create_rescue_tables.sql
-- Rescue reports (ihbar) received by phone, and each coordination step.
-- Compatible with MariaDB 10.11 and MySQL 8.

USE shelter_db;

CREATE TABLE rescue_cases (
  id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  reporter_contact_id INT UNSIGNED NULL,
  city                VARCHAR(50)  NULL,
  district            VARCHAR(50)  NULL,
  location_detail     VARCHAR(255) NULL,
  species_id          INT UNSIGNED NULL,
  description         TEXT         NULL,
  urgency             ENUM('low', 'normal', 'urgent') NOT NULL DEFAULT 'normal',
  status              ENUM('new', 'assessing', 'transport_planned', 'in_transport', 'at_clinic', 'admitted', 'closed') NOT NULL DEFAULT 'new',
  assigned_to         INT UNSIGNED NULL,
  clinic_id           INT UNSIGNED NULL,
  vet_name            VARCHAR(100) NULL,
  transport_date      DATE         NULL,
  transport_by        VARCHAR(100) NULL,
  expense_id          INT UNSIGNED NULL,
  created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_rescue_status_urgency (status, urgency),
  CONSTRAINT fk_rescue_reporter FOREIGN KEY (reporter_contact_id) REFERENCES contacts (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_rescue_species FOREIGN KEY (species_id) REFERENCES species (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_rescue_assigned FOREIGN KEY (assigned_to) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_rescue_clinic FOREIGN KEY (clinic_id) REFERENCES clinics (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_rescue_expense FOREIGN KEY (expense_id) REFERENCES expenses (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Timeline of a rescue case ("Clinic called, room tomorrow at 10")
CREATE TABLE rescue_case_updates (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  case_id    INT UNSIGNED NOT NULL,
  user_id    INT UNSIGNED NULL,
  status     ENUM('new', 'assessing', 'transport_planned', 'in_transport', 'at_clinic', 'admitted', 'closed') NULL,
  note       VARCHAR(500) NOT NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_rescue_updates_case (case_id, created_at),
  CONSTRAINT fk_rescue_updates_case FOREIGN KEY (case_id) REFERENCES rescue_cases (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_rescue_updates_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Now that rescue_cases exists, connect animals.rescue_case_id to it (prepared in 003)
ALTER TABLE animals
  ADD CONSTRAINT fk_animals_rescue_case FOREIGN KEY (rescue_case_id) REFERENCES rescue_cases (id)
    ON DELETE SET NULL ON UPDATE CASCADE;
