-- Quantum Charge — Migration 003: Dungeon System
-- Run AFTER schema.sql and 002_archetype_integration.sql

-- ─── Update dungeon_logs schema ─────────────────────────────────────────────
-- Rename legacy column if present
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'dungeon_logs' AND column_name = 'reward_quc'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'dungeon_logs' AND column_name = 'quc_reward'
  ) THEN
    ALTER TABLE dungeon_logs RENAME COLUMN reward_quc TO quc_reward;
  END IF;
END $$;

ALTER TABLE dungeon_logs
  ADD COLUMN IF NOT EXISTS gold_reward BIGINT NOT NULL DEFAULT 0;

ALTER TABLE dungeon_logs
  ADD COLUMN IF NOT EXISTS quc_reward BIGINT NOT NULL DEFAULT 0;

ALTER TABLE dungeon_logs
  ADD COLUMN IF NOT EXISTS gear_level_at_play INTEGER;

-- Backfill quc_reward if column was just added empty
UPDATE dungeon_logs SET quc_reward = 0 WHERE quc_reward IS NULL;

-- ─── Helper: minimum gear level to enter a dungeon (mirrors PRD / frontend) ─
CREATE OR REPLACE FUNCTION get_min_gear_for_dungeon(p_dungeon_level INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF p_dungeon_level <= 1 THEN RETURN 1;
  ELSIF p_dungeon_level = 2 THEN RETURN 2;
  ELSE RETURN p_dungeon_level;
  END IF;
END;
$$;

-- ─── Helper: player weakest gear slot (anti-bot gate uses min, not average) ───
CREATE OR REPLACE FUNCTION get_player_min_gear_level(p_player_id UUID)
RETURNS INTEGER
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(MIN(gear_level), 1)::INTEGER
  FROM player_gears
  WHERE player_id = p_player_id;
$$;

-- ─── Helper: server-side reward ranges per dungeon level ─────────────────────
-- $QUC only from dungeon — amounts scale with difficulty
CREATE OR REPLACE FUNCTION calc_dungeon_rewards(p_dungeon_level INTEGER)
RETURNS TABLE(gold_reward BIGINT, quc_reward BIGINT, exp_reward BIGINT)
LANGUAGE plpgsql
AS $$
DECLARE
  v_gold_min BIGINT;
  v_gold_max BIGINT;
  v_quc_min BIGINT;
  v_quc_max BIGINT;
  v_exp BIGINT;
BEGIN
  CASE p_dungeon_level
    WHEN 1 THEN
      v_gold_min := 80;  v_gold_max := 120;
      v_quc_min := 50;   v_quc_max := 100;
      v_exp := 25;
    WHEN 2 THEN
      v_gold_min := 150; v_gold_max := 250;
      v_quc_min := 120;  v_quc_max := 200;
      v_exp := 60;
    WHEN 3 THEN
      v_gold_min := 300; v_gold_max := 500;
      v_quc_min := 300;  v_quc_max := 500;
      v_exp := 150;
    WHEN 4 THEN
      v_gold_min := 500; v_gold_max := 800;
      v_quc_min := 600;  v_quc_max := 900;
      v_exp := 300;
    WHEN 5 THEN
      v_gold_min := 800; v_gold_max := 1200;
      v_quc_min := 1000; v_quc_max := 1500;
      v_exp := 500;
    ELSE
      RAISE EXCEPTION 'Invalid dungeon level: %', p_dungeon_level;
  END CASE;

  gold_reward := v_gold_min + floor(random() * (v_gold_max - v_gold_min + 1))::BIGINT;
  quc_reward  := v_quc_min  + floor(random() * (v_quc_max  - v_quc_min  + 1))::BIGINT;
  exp_reward  := v_exp;
  RETURN NEXT;
END;
$$;

-- ─── 1. get_available_dungeons ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_available_dungeons(p_player_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
AS $$
DECLARE
  v_min_gear INTEGER;
  v_result JSONB := '[]'::JSONB;
  v_dungeon INTEGER;
  v_required INTEGER;
  v_name TEXT;
  v_diff TEXT;
  v_gold_min BIGINT;
  v_gold_max BIGINT;
  v_quc_min BIGINT;
  v_quc_max BIGINT;
BEGIN
  v_min_gear := get_player_min_gear_level(p_player_id);

  FOR v_dungeon IN 1..5 LOOP
    v_required := get_min_gear_for_dungeon(v_dungeon);

    CASE v_dungeon
      WHEN 1 THEN v_name := 'Crystal Cavern'; v_diff := 'Easy';
        v_gold_min := 80;  v_gold_max := 120; v_quc_min := 50;  v_quc_max := 100;
      WHEN 2 THEN v_name := 'Shadow Depths'; v_diff := 'Medium';
        v_gold_min := 150; v_gold_max := 250; v_quc_min := 120; v_quc_max := 200;
      WHEN 3 THEN v_name := 'Quantum Rift'; v_diff := 'Hard';
        v_gold_min := 300; v_gold_max := 500; v_quc_min := 300; v_quc_max := 500;
      WHEN 4 THEN v_name := 'Void Sanctum'; v_diff := 'Very Hard';
        v_gold_min := 500; v_gold_max := 800; v_quc_min := 600; v_quc_max := 900;
      WHEN 5 THEN v_name := 'Abyss Core'; v_diff := 'Extreme';
        v_gold_min := 800; v_gold_max := 1200; v_quc_min := 1000; v_quc_max := 1500;
    END CASE;

    v_result := v_result || jsonb_build_array(jsonb_build_object(
      'dungeon_level', v_dungeon,
      'name', v_name,
      'difficulty', v_diff,
      'min_gear_level', v_required,
      'player_min_gear', v_min_gear,
      'is_unlocked', v_min_gear >= v_required,
      'gold_reward_min', v_gold_min,
      'gold_reward_max', v_gold_max,
      'quc_reward_min', v_quc_min,
      'quc_reward_max', v_quc_max
    ));
  END LOOP;

  RETURN v_result;
END;
$$;

-- ─── 2. clear_dungeon (atomic) ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION clear_dungeon(
  p_player_id UUID,
  p_dungeon_level INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_player players%ROWTYPE;
  v_min_gear INTEGER;
  v_required INTEGER;
  v_rewards RECORD;
  v_new_gold BIGINT;
  v_new_quc BIGINT;
  v_new_exp BIGINT;
  v_log_id UUID;
  v_highest INTEGER;
  v_total INTEGER;
BEGIN
  IF p_dungeon_level < 1 OR p_dungeon_level > 5 THEN
    RAISE EXCEPTION 'Invalid dungeon level';
  END IF;

  -- Lock player row for atomic balance update
  SELECT * INTO v_player FROM players WHERE id = p_player_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF v_player.archetype IS NULL THEN
    RAISE EXCEPTION 'Select an archetype before entering dungeons';
  END IF;

  v_min_gear := get_player_min_gear_level(p_player_id);
  v_required := get_min_gear_for_dungeon(p_dungeon_level);

  IF v_min_gear < v_required THEN
    RAISE EXCEPTION 'Gear level too low. Need Lv.% gear for Dungeon %', v_required, p_dungeon_level;
  END IF;

  -- Server-side reward calculation (client cannot influence this)
  SELECT * INTO v_rewards FROM calc_dungeon_rewards(p_dungeon_level);

  v_new_gold := v_player.gold + v_rewards.gold_reward;
  v_new_quc  := v_player.quc_balance + v_rewards.quc_reward;
  v_new_exp  := v_player.exp + v_rewards.exp_reward;

  UPDATE players
  SET gold = v_new_gold, quc_balance = v_new_quc, exp = v_new_exp
  WHERE id = p_player_id;

  -- Upsert dungeon progress
  INSERT INTO dungeon_progress (player_id, dungeon_level, highest_cleared, total_clears)
  VALUES (
    p_player_id,
    p_dungeon_level,
    p_dungeon_level,
    1
  )
  ON CONFLICT (player_id) DO UPDATE SET
    highest_cleared = GREATEST(dungeon_progress.highest_cleared, p_dungeon_level),
    total_clears = dungeon_progress.total_clears + 1,
    dungeon_level = GREATEST(dungeon_progress.dungeon_level, p_dungeon_level);

  SELECT highest_cleared, total_clears
  INTO v_highest, v_total
  FROM dungeon_progress WHERE player_id = p_player_id;

  -- Anti-cheat audit log — gear_level_at_play snapshot
  INSERT INTO dungeon_logs (
    player_id, dungeon_level, cleared,
    gold_reward, quc_reward, gear_level_at_play
  ) VALUES (
    p_player_id, p_dungeon_level, TRUE,
    v_rewards.gold_reward, v_rewards.quc_reward, v_min_gear
  )
  RETURNING id INTO v_log_id;

  RETURN jsonb_build_object(
    'success', TRUE,
    'cleared', TRUE,
    'dungeon_level', p_dungeon_level,
    'gold_reward', v_rewards.gold_reward,
    'quc_reward', v_rewards.quc_reward,
    'exp_reward', v_rewards.exp_reward,
    'gear_level_at_play', v_min_gear,
    'new_gold', v_new_gold,
    'new_quc_balance', v_new_quc,
    'new_exp', v_new_exp,
    'highest_cleared', v_highest,
    'total_clears', v_total,
    'log_id', v_log_id
  );
END;
$$;

-- ─── 3. get_player_dungeon_stats ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_player_dungeon_stats(p_player_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
AS $$
DECLARE
  v_progress dungeon_progress%ROWTYPE;
  v_recent JSONB;
BEGIN
  SELECT * INTO v_progress
  FROM dungeon_progress WHERE player_id = p_player_id;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', dl.id,
      'dungeon_level', dl.dungeon_level,
      'cleared', dl.cleared,
      'gold_reward', dl.gold_reward,
      'quc_reward', dl.quc_reward,
      'gear_level_at_play', dl.gear_level_at_play,
      'played_at', dl.played_at
    ) ORDER BY dl.played_at DESC
  ), '[]'::JSONB)
  INTO v_recent
  FROM (
    SELECT * FROM dungeon_logs
    WHERE player_id = p_player_id
    ORDER BY played_at DESC
    LIMIT 10
  ) dl;

  RETURN jsonb_build_object(
    'highest_cleared', COALESCE(v_progress.highest_cleared, 0),
    'total_clears', COALESCE(v_progress.total_clears, 0),
    'dungeon_level_unlocked', COALESCE(v_progress.dungeon_level, 1),
    'recent_logs', v_recent
  );
END;
$$;

-- Grants (dev — tighten with wallet auth in production)
GRANT EXECUTE ON FUNCTION get_min_gear_for_dungeon(INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_player_min_gear_level(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_available_dungeons(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION clear_dungeon(UUID, INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_player_dungeon_stats(UUID) TO anon, authenticated;
