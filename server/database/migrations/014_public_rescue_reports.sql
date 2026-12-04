-- 014: people can report an injured or stray animal from the public website
USE shelter_db;

ALTER TABLE rescue_cases
  ADD COLUMN IF NOT EXISTS source    ENUM('phone', 'website') NOT NULL DEFAULT 'phone' AFTER urgency,
  ADD COLUMN IF NOT EXISTS latitude  DECIMAL(9,6) NULL AFTER location_detail,
  ADD COLUMN IF NOT EXISTS longitude DECIMAL(9,6) NULL AFTER latitude;

-- A shelter that only takes reports by phone can hide the form
ALTER TABLE shelter_profile
  ADD COLUMN IF NOT EXISTS show_rescue_form BOOLEAN NOT NULL DEFAULT TRUE AFTER show_adoption;
