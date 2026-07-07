-- Quantum Charge — Migration 023: Leaderboard top 20 · 10M $QUC total (5M per track)
-- Run AFTER 022_leaderboard_top10_2m.sql (or 021 if 022 was skipped)

ALTER TABLE leaderboard_reward_payouts
  DROP CONSTRAINT IF EXISTS leaderboard_reward_payouts_rank_check;

ALTER TABLE leaderboard_reward_payouts
  ADD CONSTRAINT leaderboard_reward_payouts_rank_check
  CHECK (rank BETWEEN 1 AND 20);

CREATE OR REPLACE FUNCTION leaderboard_reward_quc(p_rank INTEGER)
RETURNS BIGINT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_rank
    WHEN 1 THEN 1000000
    WHEN 2 THEN 600000
    WHEN 3 THEN 500000
    WHEN 4 THEN 400000
    WHEN 5 THEN 340000
    WHEN 6 THEN 300000
    WHEN 7 THEN 260000
    WHEN 8 THEN 220000
    WHEN 9 THEN 200000
    WHEN 10 THEN 180000
    WHEN 11 THEN 170000
    WHEN 12 THEN 140000
    WHEN 13 THEN 125000
    WHEN 14 THEN 110000
    WHEN 15 THEN 100000
    WHEN 16 THEN 90000
    WHEN 17 THEN 80000
    WHEN 18 THEN 70000
    WHEN 19 THEN 65000
    WHEN 20 THEN 50000
    ELSE 0
  END;
$$;

CREATE OR REPLACE FUNCTION leaderboard_reward_tiers_json()
RETURNS JSONB
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object('rank', gs.rank, 'quc', leaderboard_reward_quc(gs.rank))
      ORDER BY gs.rank
    ),
    '[]'::jsonb
  )
  FROM generate_series(1, 20) AS gs(rank);
$$;

CREATE OR REPLACE FUNCTION get_leaderboard_standings(p_player_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_season RECORD;
  v_enrolled BOOLEAN := FALSE;
  v_dungeon_rows JSONB;
  v_level_rows JSONB;
  v_my_dungeon JSONB;
  v_my_level JSONB;
BEGIN
  SELECT * INTO v_season
  FROM leaderboard_seasons
  WHERE status = 'active'
  ORDER BY starts_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', FALSE, 'season', NULL);
  END IF;

  IF p_player_id IS NOT NULL THEN
    SELECT EXISTS(
      SELECT 1 FROM leaderboard_entries
      WHERE season_id = v_season.id AND player_id = p_player_id
    ) INTO v_enrolled;
  END IF;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'rank', r.rank,
      'playerId', r.player_id,
      'username', r.username,
      'walletAddress', r.wallet_address,
      'score', r.score,
      'secondaryScore', r.secondary_score
    ) ORDER BY r.rank
  ), '[]'::jsonb)
  INTO v_dungeon_rows
  FROM leaderboard_category_rows(v_season.id, 'dungeon_quc', 50) r;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'rank', r.rank,
      'playerId', r.player_id,
      'username', r.username,
      'walletAddress', r.wallet_address,
      'score', r.score,
      'secondaryScore', r.secondary_score
    ) ORDER BY r.rank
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
    'rewardTiers', leaderboard_reward_tiers_json(),
    'poolTotalQuc', 10000000,
    'poolPerCategoryQuc', 5000000,
    'prizeRankCount', 20,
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

CREATE OR REPLACE FUNCTION distribute_leaderboard_season_rewards(p_season_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_season RECORD;
  v_rec RECORD;
  v_amount BIGINT;
  v_categories TEXT[] := ARRAY['dungeon_quc', 'player_level'];
  v_cat TEXT;
  v_paid_count INTEGER := 0;
BEGIN
  SELECT * INTO v_season FROM leaderboard_seasons WHERE id = p_season_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Season not found'; END IF;
  IF v_season.status = 'rewards_paid' THEN RAISE EXCEPTION 'Rewards already distributed'; END IF;

  FOREACH v_cat IN ARRAY v_categories LOOP
    FOR v_rec IN
      SELECT * FROM leaderboard_category_rows(p_season_id, v_cat, 20)
    LOOP
      v_amount := leaderboard_reward_quc(v_rec.rank::INTEGER);
      IF v_amount <= 0 THEN CONTINUE; END IF;

      INSERT INTO leaderboard_reward_payouts (season_id, player_id, category, rank, quc_amount)
      VALUES (p_season_id, v_rec.player_id, v_cat, v_rec.rank::INTEGER, v_amount)
      ON CONFLICT (season_id, category, rank) DO NOTHING;

      UPDATE players
      SET quc_balance = quc_balance + v_amount
      WHERE id = v_rec.player_id;

      v_paid_count := v_paid_count + 1;
    END LOOP;
  END LOOP;

  UPDATE leaderboard_seasons SET status = 'rewards_paid' WHERE id = p_season_id;

  RETURN jsonb_build_object('success', TRUE, 'payouts', v_paid_count);
END;
$$;

GRANT EXECUTE ON FUNCTION leaderboard_reward_quc(INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION leaderboard_reward_tiers_json() TO anon, authenticated;
