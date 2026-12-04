-- 001_create_lookup_tables.sql
-- Lookup tables: short lists that each shelter manages itself
-- (species, sections, clinics, vaccine types, medications, expense categories).
-- Compatible with MariaDB 10.11 and MySQL 8.

USE shelter_db;

-- Animal species (Dog, Cat, Horse, ...)
CREATE TABLE species (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(40)  NOT NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_species_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Shelter sections / kennels ("Quarantine", "Dog yard A", ...)
CREATE TABLE sections (
  id          INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  name        VARCHAR(60)       NOT NULL,
  capacity    SMALLINT UNSIGNED NULL,
  description VARCHAR(255)      NULL,
  created_at  DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sections_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Clinics and municipal vet units the shelter works with
CREATE TABLE clinics (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(100) NOT NULL,
  phone      VARCHAR(20)  NULL,
  city       VARCHAR(50)  NULL,
  district   VARCHAR(50)  NULL,
  notes      VARCHAR(255) NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_clinics_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Vaccine types (Rabies, Combination, ...). species_id NULL = valid for all species
CREATE TABLE vaccine_types (
  id                   INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  name                 VARCHAR(80)       NOT NULL,
  species_id           INT UNSIGNED      NULL,
  repeat_interval_days SMALLINT UNSIGNED NULL,
  created_at           DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_vaccine_types_name (name),
  CONSTRAINT fk_vaccine_types_species
    FOREIGN KEY (species_id) REFERENCES species (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_vaccine_types_interval
    CHECK (repeat_interval_days IS NULL OR repeat_interval_days > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Medications used in treatments
CREATE TABLE medications (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(100) NOT NULL,
  unit       VARCHAR(20)  NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_medications_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Expense categories (Food, Medicine, Vet & clinic, ...)
CREATE TABLE expense_categories (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(60)  NOT NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_expense_categories_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
