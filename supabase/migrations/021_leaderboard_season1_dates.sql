-- Fix Season 1 end date if 020 was already run with the old 30-day window
UPDATE leaderboard_seasons
SET
  starts_at = TIMESTAMPTZ '2026-06-01 00:00:00+07',
  ends_at = TIMESTAMPTZ '2026-07-31 23:59:59+07'
WHERE status = 'active'
  AND ends_at < TIMESTAMPTZ '2026-07-01 00:00:00+07';
