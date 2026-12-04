-- 013: more social media links for the public site (Instagram already exists)
ALTER TABLE shelter_profile
  ADD COLUMN IF NOT EXISTS x_url        VARCHAR(255) NULL AFTER instagram_url,
  ADD COLUMN IF NOT EXISTS facebook_url VARCHAR(255) NULL AFTER x_url,
  ADD COLUMN IF NOT EXISTS tiktok_url   VARCHAR(255) NULL AFTER facebook_url,
  ADD COLUMN IF NOT EXISTS youtube_url  VARCHAR(255) NULL AFTER tiktok_url;

-- A shelter that doesn't do adoptions through the website can hide that part of the public site
ALTER TABLE shelter_profile
  ADD COLUMN IF NOT EXISTS show_adoption BOOLEAN NOT NULL DEFAULT TRUE AFTER youtube_url;
