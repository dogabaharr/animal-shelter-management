-- 016: supplies on hand (food, litter, medicine, cleaning...). Panel only.
-- The shelter adds and removes items itself; each item has a current amount and an optional
-- "warn me below" level that shows a reminder on the panel home page.
USE shelter_db;

CREATE TABLE IF NOT EXISTS supplies (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  name          VARCHAR(80)   NOT NULL,
  unit          VARCHAR(20)   NOT NULL DEFAULT 'adet',
  quantity      DECIMAL(10,2) NOT NULL DEFAULT 0,
  min_quantity  DECIMAL(10,2) NULL,
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_supplies_name (name),
  CONSTRAINT chk_supplies_quantity CHECK (quantity >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A few common items to start with; the shelter can delete them
INSERT IGNORE INTO supplies (name, unit, quantity, min_quantity) VALUES
  ('Köpek maması', 'kg', 0, 20),
  ('Kedi maması', 'kg', 0, 10),
  ('Kedi kumu', 'torba', 0, 3);
