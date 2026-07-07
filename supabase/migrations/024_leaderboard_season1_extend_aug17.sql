-- Quantum Charge — Migration 024: Extend Season 1 through 17 August 2026 (UTC+7)
-- Run AFTER 023_leaderboard_top20_10m.sql

UPDATE leaderboard_seasons
SET ends_at = TIMESTAMPTZ '2026-08-17 23:59:59+07'
WHERE status = 'active'
  AND name = 'Season 1';
