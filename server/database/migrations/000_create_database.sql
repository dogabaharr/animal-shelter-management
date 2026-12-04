-- 000_create_database.sql
-- Creates the project database with full Turkish character and emoji support.
-- Run once. Compatible with MariaDB 10.11 and MySQL 8.

CREATE DATABASE IF NOT EXISTS shelter_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
