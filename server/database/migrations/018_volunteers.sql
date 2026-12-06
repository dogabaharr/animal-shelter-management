-- 018: volunteers and the small jobs given to them. Panel only.
-- A volunteer is a person who helps the shelter; a task is one job ("Cumartesi mama dağıtımı").
-- A task can be left unassigned. When a volunteer is removed, their finished tasks stay
-- (so the history still shows the work was done) but no longer point to the person.
USE shelter_db;

CREATE TABLE IF NOT EXISTS volunteers (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name   VARCHAR(100) NOT NULL,
  phone       VARCHAR(20)  NULL,
  note        VARCHAR(200) NULL,          -- e.g. "Hafta sonları müsait, arabası var"
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_volunteers_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS volunteer_tasks (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title         VARCHAR(120) NOT NULL,
  volunteer_id  INT UNSIGNED NULL,
  due_on        DATE         NULL,
  done_at       DATETIME     NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tasks_open (done_at, due_on),
  CONSTRAINT fk_tasks_volunteer FOREIGN KEY (volunteer_id) REFERENCES volunteers (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
