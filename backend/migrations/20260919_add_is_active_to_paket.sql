-- Migration: Add is_active column to paket table
-- Date: 2026-09-19

USE tyasacademy;

-- Tambahkan kolom is_active jika belum ada
ALTER TABLE paket 
ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER fitur_paket;

-- Pastikan paket yang sudah ada bernilai 1 (aktif)
UPDATE paket SET is_active = 1 WHERE is_active IS NULL;
