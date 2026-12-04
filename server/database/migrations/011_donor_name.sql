-- 011_donor_name.sql
-- Staff often know only the donor's name ("Ayşe Hanım"), not a phone number.
-- A contact record needs a phone or e-mail, so the name is kept on the donation itself.
SET NAMES utf8mb4;
USE shelter_db;

ALTER TABLE donations ADD COLUMN IF NOT EXISTS donor_name VARCHAR(100) NULL AFTER contact_id;
