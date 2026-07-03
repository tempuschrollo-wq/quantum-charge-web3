-- Quantum Charge — Migration 020: Season leaderboard (Battle Pass entry)
-- Run AFTER 019_promo_wallet_tiers.sql
--
-- Two categories per season:
--   dungeon_quc  — SUM(quc_reward) from dungeon_logs during season window
--   player_level — players.level (tie-break: exp)
-- Top 3 per category: 10k / 5k / 3k $QUC (36k total pool)

-- ─── Seasons ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS leaderboard_seasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'ended', 'rewards_paid')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_seasons_status ON leaderboard_seasons(status);

-- ─── Entries (Battle Pass required) ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id UUID NOT NULL REFERENCES leaderboard_seasons(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (season_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_entries_season ON leaderboard_entries(season_id);
CREATE INDEX IF NOT EXISTS idx_leaderboard_entries_player ON leaderboard_entries(player_id);

-- ─── Reward payout audit ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS leaderboard_reward_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id UUID NOT NULL REFERENCES leaderboard_seasons(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('dungeon_quc', 'player_level')),
  rank INTEGER NOT NULL CHECK (rank BETWEEN 1 AND 3),
  quc_amount BIGINT NOT NULL,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (season_id, category, rank)
);

ALTER TABLE leaderboard_seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaderboard_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaderboard_reward_payouts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read leaderboard_seasons" ON leaderboard_seasons;
CREATE POLICY "Allow read leaderboard_seasons" ON leaderboard_seasons FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow read leaderboard_entries" ON leaderboard_entries;
CREATE POLICY "Allow read leaderboard_entries" ON leaderboard_entries FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow read leaderboard_reward_payouts" ON leaderboard_reward_payouts;
CREATE POLICY "Allow read leaderboard_reward_payouts" ON leaderboard_reward_payouts FOR SELECT USING (true);

-- Seed Season 1 — through 31 July 2026 (UTC+7)
INSERT INTO leaderboard_seasons (name, starts_at, ends_at, status)
SELECT
  'Season 1',
  TIMESTAMPTZ '2026-06-01 00:00:00+07',
  TIMESTAMPTZ '2026-07-31 23:59:59+07',
  'active'
WHERE NOT EXISTS (SELECT 1 FROM leaderboard_seasons WHERE status = 'active');

-- ─── Active season helper ────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_active_leaderboard_season()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
  SELECT id
  FROM leaderboard_seasons
  WHERE status = 'active' AND NOW() >= starts_at AND NOW() < ends_at
  ORDER BY starts_at DESC
  LIMIT 1;
$$;

-- ─── Enroll (requires Premium Battle Pass) ───────────────────────────────────
CREATE OR REPLACE FUNCTION enroll_leaderboard(p_player_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_season_id UUID;
  v_owned BOOLEAN;
BEGIN
  v_season_id := get_active_leaderboard_season();
  IF v_season_id IS NULL THEN
    RAISE EXCEPTION 'No active leaderboard season';
  END IF;

  SELECT COALESCE(battle_pass_owned, FALSE) INTO v_owned
  FROM players WHERE id = p_player_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF NOT v_owned THEN
    RAISE EXCEPTION 'Premium Battle Pass required to join the leaderboard';
  END IF;

  INSERT INTO leaderboard_entries (season_id, player_id)
  VALUES (v_season_id, p_player_id)
  ON CONFLICT (season_id, player_id) DO NOTHING;

  RETURN jsonb_build_object(
    'success', TRUE,
    'season_id', v_season_id,
    'enrolled', TRUE
  );
END;
$$;

-- ─── Rankings for one category ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION leaderboard_category_rows(
  p_season_id UUID,
  p_category TEXT,
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  rank BIGINT,
  player_id UUID,
  username TEXT,
  wallet_address TEXT,
  score BIGINT,
  secondary_score BIGINT
)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_starts TIMESTAMPTZ;
  v_ends TIMESTAMPTZ;
BEGIN
  SELECT starts_at, ends_at INTO v_starts, v_ends
  FROM leaderboard_seasons WHERE id = p_season_id;

  IF p_category = 'dungeon_quc' THEN
    RETURN QUERY
    WITH scores AS (
      SELECT
        le.player_id,
        COALESCE(SUM(dl.quc_reward), 0)::BIGINT AS dungeon_quc
      FROM leaderboard_entries le
      JOIN players p ON p.id = le.player_id
      LEFT JOIN dungeon_logs dl
        ON dl.player_id = le.player_id
        AND dl.played_at >= v_starts
        AND dl.played_at < v_ends
      WHERE le.season_id = p_season_id
      GROUP BY le.player_id
    )
    SELECT
      ROW_NUMBER() OVER (ORDER BY s.dungeon_quc DESC, s.player_id)::BIGINT,
      s.player_id,
      p.username,
      p.wallet_address,
      s.dungeon_quc,
      0::BIGINT
    FROM scores s
    JOIN players p ON p.id = s.player_id
    ORDER BY s.dungeon_quc DESC, s.player_id
    LIMIT p_limit;

  ELSIF p_category = 'player_level' THEN
    RETURN QUERY
    SELECT
      ROW_NUMBER() OVER (ORDER BY p.level DESC, p.exp DESC, p.id)::BIGINT,
      p.id,
      p.username,
      p.wallet_address,
      p.level::BIGINT,
      p.exp
    FROM leaderboard_entries le
    JOIN players p ON p.id = le.player_id
    WHERE le.season_id = p_season_id
    ORDER BY p.level DESC, p.exp DESC, p.id
    LIMIT p_limit;

  ELSE
    RAISE EXCEPTION 'Invalid category';
  END IF;
END;
$$;

-- ─── Full standings payload for client ───────────────────────────────────────
CREATE OR REPLACE FUNCTION get_leaderboard_standings(p_player_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_season RECORD;
  v_enrolled BOOLEAN := FALSE;
  v_dungeon_rows JSONB;
  v_level_rows JSONB;
  v_my_dungeon JSONB := NULL;
  v_my_level JSONB := NULL;
BEGIN
  SELECT * INTO v_season
  FROM leaderboard_seasons
  WHERE status = 'active' AND NOW() >= starts_at AND NOW() < ends_at
  ORDER BY starts_at DESC
  LIMIT 1;

  IF v_season IS NULL THEN
    RETURN jsonb_build_object('success', TRUE, 'season', NULL);
  END IF;

  IF p_player_id IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM leaderboard_entries
      WHERE season_id = v_season.id AND player_id = p_player_id
    ) INTO v_enrolled;
  END IF;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'rank', r.rank,
      'playerId', r.player_id,
      'username', COALESCE(r.username, 'Adventurer'),
      'walletAddress', r.wallet_address,
      'score', r.score,
      'secondaryScore', r.secondary_score
    )
    ORDER BY r.rank
  ), '[]'::jsonb)
  INTO v_dungeon_rows
  FROM leaderboard_category_rows(v_season.id, 'dungeon_quc', 50) r;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'rank', r.rank,
      'playerId', r.player_id,
      'username', COALESCE(r.username, 'Adventurer'),
      'walletAddress', r.wallet_address,
      'score', r.score,
      'secondaryScore', r.secondary_score
    )
    ORDER BY r.rank
  ), '[]'::jsonb)
  INTO v_level_rows
  FROM leaderboard_category_rows(v_season.id, 'player_level', 50) r;

  IF p_player_id IS NOT NULL AND v_enrolled THEN
    SELECT jsonb_build_object('rank', r.rank, 'score', r.score)
    INTO v_my_dungeon
    FROM leaderboard_category_rows(v_season.id, 'dungeon_quc', 500) r
    WHERE r.player_id = p_player_id
    LIMIT 1;

    SELECT jsonb_build_object('rank', r.rank, 'score', r.score)
    INTO v_my_level
    FROM leaderboard_category_rows(v_season.id, 'player_level', 500) r
    WHERE r.player_id = p_player_id
    LIMIT 1;
  END IF;

  RETURN jsonb_build_object(
    'success', TRUE,
    'season', jsonb_build_object(
      'id', v_season.id,
      'name', v_season.name,
      'startsAt', v_season.starts_at,
      'endsAt', v_season.ends_at,
      'status', v_season.status
    ),
    'enrolled', v_enrolled,
    'battlePassRequired', TRUE,
    'rewardTiers', jsonb_build_array(
      jsonb_build_object('rank', 1, 'quc', 10000),
      jsonb_build_object('rank', 2, 'quc', 5000),
      jsonb_build_object('rank', 3, 'quc', 3000)
    ),
    'poolTotalQuc', 36000,
    'categories', jsonb_build_object(
      'dungeon_quc', jsonb_build_object(
        'label', 'Dungeon $QUC Earned',
        'rows', v_dungeon_rows,
        'myRank', v_my_dungeon
      ),
      'player_level', jsonb_build_object(
        'label', 'Player Level',
        'rows', v_level_rows,
        'myRank', v_my_level
      )
    )
  );
END;
$$;

-- ─── Distribute rewards at season end (run once per season) ──────────────────
CREATE OR REPLACE FUNCTION distribute_leaderboard_season_rewards(p_season_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_season RECORD;
  v_rec RECORD;
  v_rewards BIGINT[] := ARRAY[10000, 5000, 3000];
  v_categories TEXT[] := ARRAY['dungeon_quc', 'player_level'];
  v_cat TEXT;
  v_paid_count INTEGER := 0;
BEGIN
  SELECT * INTO v_season FROM leaderboard_seasons WHERE id = p_season_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Season not found'; END IF;
  IF v_season.status = 'rewards_paid' THEN RAISE EXCEPTION 'Rewards already distributed'; END IF;

  FOREACH v_cat IN ARRAY v_categories LOOP
    FOR v_rec IN
      SELECT * FROM leaderboard_category_rows(p_season_id, v_cat, 3)
    LOOP
      IF v_rec.rank > 3 THEN CONTINUE; END IF;

      INSERT INTO leaderboard_reward_payouts (season_id, player_id, category, rank, quc_amount)
      VALUES (p_season_id, v_rec.player_id, v_cat, v_rec.rank::INTEGER, v_rewards[v_rec.rank::INTEGER])
      ON CONFLICT (season_id, category, rank) DO NOTHING;

      UPDATE players
      SET quc_balance = quc_balance + v_rewards[v_rec.rank::INTEGER]
      WHERE id = v_rec.player_id;

      v_paid_count := v_paid_count + 1;
    END LOOP;
  END LOOP;

  UPDATE leaderboard_seasons SET status = 'rewards_paid' WHERE id = p_season_id;

  RETURN jsonb_build_object('success', TRUE, 'payouts', v_paid_count);
END;
$$;

GRANT EXECUTE ON FUNCTION get_active_leaderboard_season() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION enroll_leaderboard(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_leaderboard_standings(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION distribute_leaderboard_season_rewards(UUID) TO anon, authenticated;
