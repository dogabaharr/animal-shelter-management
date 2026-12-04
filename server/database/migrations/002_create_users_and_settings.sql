-- 002_create_users_and_settings.sql
-- Staff accounts, the shelter's own profile, and on/off switches for modules.
-- Compatible with MariaDB 10.11 and MySQL 8.

USE shelter_db;

-- Staff who log in to the panel (visitors never get an account)
CREATE TABLE users (
  id                   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name            VARCHAR(100) NOT NULL,
  phone                VARCHAR(20)  NOT NULL,
  email                VARCHAR(150) NULL,
  password_hash        VARCHAR(255) NOT NULL,
  role                 ENUM('admin', 'veterinarian', 'staff') NOT NULL DEFAULT 'staff',
  is_active            BOOLEAN      NOT NULL DEFAULT TRUE,
  must_change_password BOOLEAN      NOT NULL DEFAULT TRUE,
  last_login_at        DATETIME     NULL,
  created_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_phone (phone),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The shelter's identity: exactly one row per installation
CREATE TABLE shelter_profile (
  id             TINYINT UNSIGNED NOT NULL DEFAULT 1,
  name           VARCHAR(120) NOT NULL,
  logo_path      VARCHAR(255) NULL,
  primary_color  CHAR(7)      NOT NULL DEFAULT '#1F6F66',
  phone          VARCHAR(20)  NULL,
  email          VARCHAR(150) NULL,
  city           VARCHAR(50)  NULL,
  district       VARCHAR(50)  NULL,
  address        VARCHAR(255) NULL,
  iban           VARCHAR(34)  NULL,
  iban_holder    VARCHAR(120) NULL,
  instagram_url  VARCHAR(255) NULL,
  about_text     TEXT         NULL,
  kvkk_text      TEXT         NULL,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT chk_shelter_profile_single_row CHECK (id = 1),
  CONSTRAINT chk_shelter_profile_color CHECK (primary_color REGEXP '^#[0-9A-Fa-f]{6}$')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Optional modules a shelter can switch off (data is kept, only hidden)
CREATE TABLE modules (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code       VARCHAR(30)  NOT NULL,
  name       VARCHAR(60)  NOT NULL,
  is_enabled BOOLEAN      NOT NULL DEFAULT TRUE,
  updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_modules_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
