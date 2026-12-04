-- 007_create_needs_and_donations.sql
-- Needs shown on the public site, and every donation (IBAN, cash, other).
-- Compatible with MariaDB 10.11 and MySQL 8.

USE shelter_db;

-- "Karabas needs a rabies vaccine, 450 TL". animal_id NULL = general need (food...)
CREATE TABLE animal_needs (
  id             INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  animal_id      INT UNSIGNED  NULL,
  need_type      ENUM('vaccination', 'neutering', 'treatment', 'food', 'other') NOT NULL DEFAULT 'other',
  title          VARCHAR(120)  NOT NULL,
  estimated_cost DECIMAL(10,2) NULL,
  status         ENUM('open', 'funded', 'completed', 'cancelled') NOT NULL DEFAULT 'open',
  created_by     INT UNSIGNED  NULL,
  created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_needs_status (status),
  CONSTRAINT fk_needs_animal FOREIGN KEY (animal_id) REFERENCES animals (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_needs_created_by FOREIGN KEY (created_by) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_needs_cost CHECK (estimated_cost IS NULL OR estimated_cost > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Every donation. contact_id NULL = anonymous, need_id NULL = general donation.
CREATE TABLE donations (
  id             INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  need_id        INT UNSIGNED  NULL,
  contact_id     INT UNSIGNED  NULL,
  reference_code VARCHAR(12)   NULL,
  amount         DECIMAL(10,2) NOT NULL,
  payment_method ENUM('bank_transfer', 'cash', 'other') NOT NULL DEFAULT 'bank_transfer',
  receipt_no     VARCHAR(30)   NULL,
  message        VARCHAR(500)  NULL,
  status         ENUM('pledged', 'received', 'cancelled') NOT NULL DEFAULT 'pledged',
  received_at    DATETIME      NULL,
  created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_donations_reference (reference_code),
  KEY idx_donations_status_received (status, received_at),
  KEY idx_donations_need (need_id),
  CONSTRAINT fk_donations_need FOREIGN KEY (need_id) REFERENCES animal_needs (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_donations_contact FOREIGN KEY (contact_id) REFERENCES contacts (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_donations_amount CHECK (amount > 0),
  -- A received donation must say when it arrived
  CONSTRAINT chk_donations_received CHECK (status <> 'received' OR received_at IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Now that animal_needs exists, connect expenses.need_id to it (prepared in 004)
ALTER TABLE expenses
  ADD CONSTRAINT fk_expenses_need FOREIGN KEY (need_id) REFERENCES animal_needs (id)
    ON DELETE SET NULL ON UPDATE CASCADE;
