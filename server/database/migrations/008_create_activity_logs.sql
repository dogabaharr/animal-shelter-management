-- 008_create_activity_logs.sql
-- "Recent activity" list on the dashboard ("Ayse added the cat Pamuk").
-- entity_type + entity_id can point to different tables, so no foreign key there
-- (a polymorphic relation, common for log tables).
-- Compatible with MariaDB 10.11 and MySQL 8.

USE shelter_db;

CREATE TABLE activity_logs (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED    NULL,
  action      VARCHAR(30)     NOT NULL,
  entity_type VARCHAR(30)     NOT NULL,
  entity_id   INT UNSIGNED    NULL,
  description VARCHAR(255)    NOT NULL,
  created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_activity_created (created_at),
  KEY idx_activity_entity (entity_type, entity_id),
  CONSTRAINT fk_activity_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
