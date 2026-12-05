-- 017: the public site can list supplies that are running low ("Şu an ihtiyacımız var").
-- Only item names are shown, never amounts. The shelter can switch it off in Settings.
USE shelter_db;

ALTER TABLE shelter_profile
  ADD COLUMN IF NOT EXISTS show_supply_needs BOOLEAN NOT NULL DEFAULT TRUE AFTER show_rescue_form;
