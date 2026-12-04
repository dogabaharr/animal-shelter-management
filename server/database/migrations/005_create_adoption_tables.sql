-- 005_create_adoption_tables.sql
-- People who contact the shelter, their adoption applications,
-- completed adoptions and the follow-up checks after an adoption.
-- Compatible with MariaDB 10.11 and MySQL 8.

USE shelter_db;

-- One row per person (adopters, donors, people who report animals).
-- KVKK: no national ID number, only what we really need.
CREATE TABLE contacts (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name       VARCHAR(100) NOT NULL,
  email           VARCHAR(150) NULL,
  phone           VARCHAR(20)  NULL,
  city            VARCHAR(50)  NULL,
  district        VARCHAR(50)  NULL,
  kvkk_consent_at DATETIME     NULL,
  consent_method  ENUM('web_form', 'verbal') NULL,
  anonymized_at   DATETIME     NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_contacts_email (email),
  KEY idx_contacts_phone (phone),
  -- We must be able to reach the person, unless their data was deleted on request
  CONSTRAINT chk_contacts_reachable
    CHECK (email IS NOT NULL OR phone IS NOT NULL OR anonymized_at IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Applications from the public site, phone, social media or in person
CREATE TABLE adoption_applications (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  animal_id      INT UNSIGNED NOT NULL,
  contact_id     INT UNSIGNED NOT NULL,
  housing_type   ENUM('apartment', 'house_with_garden', 'other') NULL,
  has_other_pets BOOLEAN      NULL,
  has_children   BOOLEAN      NULL,
  experience     TEXT         NULL,
  motivation     TEXT         NULL,
  source         ENUM('website', 'phone', 'social_media', 'in_person') NOT NULL DEFAULT 'website',
  status         ENUM('pending', 'reviewing', 'on_hold', 'approved', 'rejected', 'cancelled') NOT NULL DEFAULT 'pending',
  reviewed_by    INT UNSIGNED NULL,
  reviewed_at    DATETIME     NULL,
  review_note    VARCHAR(255) NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_applications_status_date (status, created_at),
  KEY idx_applications_animal (animal_id),
  KEY idx_applications_contact (contact_id),
  CONSTRAINT fk_applications_animal FOREIGN KEY (animal_id) REFERENCES animals (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_applications_contact FOREIGN KEY (contact_id) REFERENCES contacts (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_applications_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The animal was actually handed over. One application -> at most one adoption.
CREATE TABLE adoptions (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id INT UNSIGNED NOT NULL,
  adopted_on     DATE         NOT NULL,
  returned_on    DATE         NULL,
  return_reason  VARCHAR(255) NULL,
  notes          TEXT         NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_adoptions_application (application_id),
  CONSTRAINT fk_adoptions_application FOREIGN KEY (application_id) REFERENCES adoption_applications (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_adoptions_return CHECK (returned_on IS NULL OR returned_on >= adopted_on)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Checks after the adoption (phone call, visit, WhatsApp)
CREATE TABLE adoption_followups (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  adoption_id INT UNSIGNED NOT NULL,
  followed_on DATE         NOT NULL,
  method      ENUM('phone', 'visit', 'whatsapp') NOT NULL DEFAULT 'phone',
  outcome     ENUM('good', 'concern', 'return_requested') NOT NULL DEFAULT 'good',
  notes       TEXT         NULL,
  user_id     INT UNSIGNED NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_followups_adoption (adoption_id, followed_on),
  KEY idx_followups_outcome (outcome),
  CONSTRAINT fk_followups_adoption FOREIGN KEY (adoption_id) REFERENCES adoptions (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_followups_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
