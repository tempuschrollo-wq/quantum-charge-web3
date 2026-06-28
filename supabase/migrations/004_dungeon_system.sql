-- Quantum Charge — Migration 004: Semi-Idle Dungeon System
-- Run AFTER 003_dungeon_system.sql

-- ─── Players: global dungeon cooldown timestamp ──────────────────────────────
ALTER TABLE players
  ADD COLUMN IF NOT EXISTS last_dungeon_end_at TIMESTAMPTZ;

-- ─── dungeon_sessions: active run tracking ───────────────────────────────────
CREATE TABLE IF NOT EXISTS dungeon_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  dungeon_level INTEGER NOT NULL CHECK (dungeon_level BETWEEN 1 AND 5),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  last_tick_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  total_mobs_killed INTEGER NOT NULL DEFAULT 0,
  gold_earned BIGINT NOT NULL DEFAULT 0,
  exp_earned BIGINT NOT NULL DEFAULT 0,
  quc_earned BIGINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ongoing'
    CHECK (status IN ('ongoing', 'completed', 'abandoned')),
  gear_level_at_start INTEGER NOT NULL,
  mobs_required INTEGER NOT NULL DEFAULT 15
);

-- Only one ongoing session per player
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_ongoing_dungeon_session
  ON dungeon_sessions (player_id)
  WHERE status = 'ongoing';

CREATE INDEX IF NOT EXISTS idx_dungeon_sessions_player ON dungeon_sessions(player_id);

-- Link logs to sessions (optional audit)
ALTER TABLE dungeon_logs
  ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES dungeon_sessions(id);

-- RLS for dungeon_sessions (dev policies)
ALTER TABLE dungeon_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read dungeon_sessions" ON dungeon_sessions;
DROP POLICY IF EXISTS "Allow insert dungeon_sessions" ON dungeon_sessions;
DROP POLICY IF EXISTS "Allow update dungeon_sessions" ON dungeon_sessions;

CREATE POLICY "Allow read dungeon_sessions" ON dungeon_sessions FOR SELECT USING (true);
CREATE POLICY "Allow insert dungeon_sessions" ON dungeon_sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update dungeon_sessions" ON dungeon_sessions FOR UPDATE USING (true);

-- ─── Constants ───────────────────────────────────────────────────────────────
-- Global cooldown after finish OR abandon
CREATE OR REPLACE FUNCTION dungeon_cooldown_interval()
RETURNS INTERVAL LANGUAGE sql IMMUTABLE AS $$
  SELECT INTERVAL '30 minutes';
$$;

-- Seconds between mob spawns (simple idle tick)
CREATE OR REPLACE FUNCTION dungeon_mob_spawn_seconds(p_dungeon_level INTEGER)
RETURNS INTEGER LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  RETURN CASE p_dungeon_level
    WHEN 1 THEN 4
    WHEN 2 THEN 4
    WHEN 3 THEN 3
    WHEN 4 THEN 3
    ELSE 2
  END;
END;
$$;

-- Mobs required to "clear" dungeon and earn $QUC
CREATE OR REPLACE FUNCTION dungeon_mobs_required(p_dungeon_level INTEGER)
RETURNS INTEGER LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  RETURN CASE p_dungeon_level
    WHEN 1 THEN 15
    WHEN 2 THEN 25
    WHEN 3 THEN 40
    WHEN 4 THEN 55
    ELSE 70
  END;
END;
$$;

-- Per-mob Gold + EXP (server-side, mirrors Gold/min & Exp/min tables)
CREATE OR REPLACE FUNCTION calc_mob_kill_rewards(p_dungeon_level INTEGER)
RETURNS TABLE(gold_per_mob BIGINT, exp_per_mob BIGINT)
LANGUAGE plpgsql AS $$
DECLARE
  v_gold_min BIGINT;
  v_gold_max BIGINT;
  v_exp_min BIGINT;
  v_exp_max BIGINT;
BEGIN
  CASE p_dungeon_level
    WHEN 1 THEN v_gold_min := 3;  v_gold_max := 4;  v_exp_min := 1; v_exp_max := 2;
    WHEN 2 THEN v_gold_min := 5;  v_gold_max := 7;  v_exp_min := 2; v_exp_max := 3;
    WHEN 3 THEN v_gold_min := 8;  v_gold_max := 11; v_exp_min := 4; v_exp_max := 5;
    WHEN 4 THEN v_gold_min := 12; v_gold_max := 16; v_exp_min := 6; v_exp_max := 8;
    WHEN 5 THEN v_gold_min := 18; v_gold_max := 24; v_exp_min := 9; v_exp_max := 12;
    ELSE RAISE EXCEPTION 'Invalid dungeon level';
  END CASE;

  gold_per_mob := v_gold_min + floor(random() * (v_gold_max - v_gold_min + 1))::BIGINT;
  exp_per_mob  := v_exp_min  + floor(random() * (v_exp_max  - v_exp_min  + 1))::BIGINT;
  RETURN NEXT;
END;
$$;

-- $QUC reward on successful clear only (PRD: token from dungeon)
CREATE OR REPLACE FUNCTION calc_dungeon_clear_quc(p_dungeon_level INTEGER)
RETURNS BIGINT
LANGUAGE plpgsql AS $$
DECLARE
  v_min BIGINT;
  v_max BIGINT;
BEGIN
  CASE p_dungeon_level
    WHEN 1 THEN v_min := 50;   v_max := 100;
    WHEN 2 THEN v_min := 120;  v_max := 200;
    WHEN 3 THEN v_min := 300;  v_max := 500;
    WHEN 4 THEN v_min := 600;  v_max := 900;
    WHEN 5 THEN v_min := 1000; v_max := 1500;
    ELSE RAISE EXCEPTION 'Invalid dungeon level';
  END CASE;

  RETURN v_min + floor(random() * (v_max - v_min + 1))::BIGINT;
END;
$$;

-- Replace legacy instant-clear reward function with mob-based helpers
CREATE OR REPLACE FUNCTION calc_dungeon_rewards(p_dungeon_level INTEGER)
RETURNS TABLE(gold_reward BIGINT, quc_reward BIGINT, exp_reward BIGINT)
LANGUAGE plpgsql AS $$
BEGIN
  -- Kept for backward compat: returns estimated clear totals
  gold_reward := (SELECT SUM(gold_per_mob) FROM (
    SELECT (gold_per_mob) FROM calc_mob_kill_rewards(p_dungeon_level)
  ) s) * dungeon_mobs_required(p_dungeon_level);
  exp_reward  := dungeon_mobs_required(p_dungeon_level) * 2;
  quc_reward  := calc_dungeon_clear_quc(p_dungeon_level);
  RETURN NEXT;
END;
$$;

-- ─── Cooldown check ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION is_player_on_dungeon_cooldown(p_player_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE AS $$
  SELECT last_dungeon_end_at IS NOT NULL
    AND last_dungeon_end_at + dungeon_cooldown_interval() > NOW()
  FROM players WHERE id = p_player_id;
$$;

CREATE OR REPLACE FUNCTION get_dungeon_cooldown_ends_at(p_player_id UUID)
RETURNS TIMESTAMPTZ
LANGUAGE sql STABLE AS $$
  SELECT CASE
    WHEN last_dungeon_end_at IS NULL THEN NULL
    WHEN last_dungeon_end_at + dungeon_cooldown_interval() <= NOW() THEN NULL
    ELSE last_dungeon_end_at + dungeon_cooldown_interval()
  END
  FROM players WHERE id = p_player_id;
$$;

-- ─── Sync idle progress (timer + kill count) ─────────────────────────────────
CREATE OR REPLACE FUNCTION sync_dungeon_session_progress(p_session_id UUID)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  v_session dungeon_sessions%ROWTYPE;
  v_spawn_sec INTEGER;
  v_elapsed_sec NUMERIC;
  v_new_mobs INTEGER;
  v_i INTEGER;
  v_mob_rewards RECORD;
  v_max_mobs INTEGER;
BEGIN
  SELECT * INTO v_session
  FROM dungeon_sessions
  WHERE id = p_session_id AND status = 'ongoing'
  FOR UPDATE;

  IF NOT FOUND THEN RETURN; END IF;

  v_spawn_sec := dungeon_mob_spawn_seconds(v_session.dungeon_level);
  v_elapsed_sec := EXTRACT(EPOCH FROM (NOW() - v_session.last_tick_at));

  IF v_elapsed_sec < v_spawn_sec THEN RETURN; END IF;

  v_new_mobs := FLOOR(v_elapsed_sec / v_spawn_sec);
  -- Cap kills at 150% of required (anti-AFK farm)
  v_max_mobs := v_session.mobs_required + FLOOR(v_session.mobs_required * 0.5);

  IF v_session.total_mobs_killed >= v_max_mobs THEN
    UPDATE dungeon_sessions SET last_tick_at = NOW() WHERE id = p_session_id;
    RETURN;
  END IF;

  v_new_mobs := LEAST(v_new_mobs, v_max_mobs - v_session.total_mobs_killed);

  FOR v_i IN 1..v_new_mobs LOOP
    SELECT * INTO v_mob_rewards FROM calc_mob_kill_rewards(v_session.dungeon_level);
    UPDATE dungeon_sessions SET
      total_mobs_killed = total_mobs_killed + 1,
      gold_earned = gold_earned + v_mob_rewards.gold_per_mob,
      exp_earned = exp_earned + v_mob_rewards.exp_per_mob
    WHERE id = p_session_id;
  END LOOP;

  UPDATE dungeon_sessions SET last_tick_at = NOW() WHERE id = p_session_id;
END;
$$;

-- ─── 1. start_dungeon ────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION start_dungeon(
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
  v_session_id UUID;
  v_ongoing UUID;
BEGIN
  IF p_dungeon_level < 1 OR p_dungeon_level > 5 THEN
    RAISE EXCEPTION 'Invalid dungeon level';
  END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Player not found'; END IF;

  IF v_player.archetype IS NULL THEN
    RAISE EXCEPTION 'Select an archetype before entering dungeons';
  END IF;

  IF is_player_on_dungeon_cooldown(p_player_id) THEN
    RAISE EXCEPTION 'Dungeon cooldown active. Wait % minutes.',
      EXTRACT(EPOCH FROM (get_dungeon_cooldown_ends_at(p_player_id) - NOW())) / 60;
  END IF;

  SELECT id INTO v_ongoing FROM dungeon_sessions
  WHERE player_id = p_player_id AND status = 'ongoing' LIMIT 1;

  IF v_ongoing IS NOT NULL THEN
    RAISE EXCEPTION 'Already in an active dungeon session';
  END IF;

  v_min_gear := get_player_min_gear_level(p_player_id);
  v_required := get_min_gear_for_dungeon(p_dungeon_level);

  IF v_min_gear < v_required THEN
    RAISE EXCEPTION 'Gear level too low. Need Lv.% for Dungeon %', v_required, p_dungeon_level;
  END IF;

  INSERT INTO dungeon_sessions (
    player_id, dungeon_level, gear_level_at_start, mobs_required, status
  ) VALUES (
    p_player_id, p_dungeon_level, v_min_gear, dungeon_mobs_required(p_dungeon_level), 'ongoing'
  )
  RETURNING id INTO v_session_id;

  RETURN jsonb_build_object(
    'success', TRUE,
    'session_id', v_session_id,
    'dungeon_level', p_dungeon_level,
    'mobs_required', dungeon_mobs_required(p_dungeon_level),
    'mob_spawn_seconds', dungeon_mob_spawn_seconds(p_dungeon_level),
    'gear_level_at_start', v_min_gear
  );
END;
$$;

-- ─── 2. end_dungeon ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION end_dungeon(
  p_session_id UUID,
  p_player_id UUID,
  p_completed BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session dungeon_sessions%ROWTYPE;
  v_player players%ROWTYPE;
  v_quc BIGINT := 0;
  v_final_status TEXT;
  v_cleared BOOLEAN := FALSE;
  v_log_id UUID;
  v_highest INTEGER;
  v_total INTEGER;
BEGIN
  -- Final sync of idle kills
  PERFORM sync_dungeon_session_progress(p_session_id);

  SELECT * INTO v_session
  FROM dungeon_sessions
  WHERE id = p_session_id AND player_id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN RAISE EXCEPTION 'Session not found'; END IF;
  IF v_session.status != 'ongoing' THEN RAISE EXCEPTION 'Session already ended'; END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id FOR UPDATE;

  -- Complete only if player chose complete AND killed enough mobs
  IF p_completed AND v_session.total_mobs_killed >= v_session.mobs_required THEN
    v_quc := calc_dungeon_clear_quc(v_session.dungeon_level);
    v_final_status := 'completed';
    v_cleared := TRUE;
  ELSE
    v_final_status := 'abandoned';
    v_cleared := FALSE;
    v_quc := 0;
  END IF;

  UPDATE dungeon_sessions SET
    status = v_final_status,
    ended_at = NOW(),
    quc_earned = v_quc
  WHERE id = p_session_id;

  -- Apply session earnings to player
  UPDATE players SET
    gold = gold + v_session.gold_earned,
    exp = exp + v_session.exp_earned,
    quc_balance = quc_balance + v_quc,
    last_dungeon_end_at = NOW()
  WHERE id = p_player_id;

  -- Audit log
  INSERT INTO dungeon_logs (
    player_id, dungeon_level, cleared,
    gold_reward, quc_reward, gear_level_at_play, session_id
  ) VALUES (
    p_player_id, v_session.dungeon_level, v_cleared,
    v_session.gold_earned, v_quc, v_session.gear_level_at_start, p_session_id
  )
  RETURNING id INTO v_log_id;

  IF v_cleared THEN
    INSERT INTO dungeon_progress (player_id, dungeon_level, highest_cleared, total_clears)
    VALUES (p_player_id, v_session.dungeon_level, v_session.dungeon_level, 1)
    ON CONFLICT (player_id) DO UPDATE SET
      highest_cleared = GREATEST(dungeon_progress.highest_cleared, v_session.dungeon_level),
      total_clears = dungeon_progress.total_clears + 1,
      dungeon_level = GREATEST(dungeon_progress.dungeon_level, v_session.dungeon_level);
  END IF;

  SELECT highest_cleared, total_clears
  INTO v_highest, v_total
  FROM dungeon_progress WHERE player_id = p_player_id;

  RETURN jsonb_build_object(
    'success', TRUE,
    'status', v_final_status,
    'cleared', v_cleared,
    'dungeon_level', v_session.dungeon_level,
    'total_mobs_killed', v_session.total_mobs_killed,
    'mobs_required', v_session.mobs_required,
    'gold_earned', v_session.gold_earned,
    'exp_earned', v_session.exp_earned,
    'quc_earned', v_quc,
    'new_gold', v_player.gold + v_session.gold_earned,
    'new_quc_balance', v_player.quc_balance + v_quc,
    'new_exp', v_player.exp + v_session.exp_earned,
    'cooldown_ends_at', NOW() + dungeon_cooldown_interval(),
    'highest_cleared', COALESCE(v_highest, 0),
    'total_clears', COALESCE(v_total, 0),
    'log_id', v_log_id
  );
END;
$$;

-- ─── 3. get_dungeon_status ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_dungeon_status(p_player_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
AS $$
DECLARE
  v_session dungeon_sessions%ROWTYPE;
  v_cooldown_ends TIMESTAMPTZ;
  v_on_cooldown BOOLEAN;
  v_dungeons JSONB;
  v_stats JSONB;
  v_seconds_remaining INTEGER;
BEGIN
  v_on_cooldown := is_player_on_dungeon_cooldown(p_player_id);
  v_cooldown_ends := get_dungeon_cooldown_ends_at(p_player_id);
  v_seconds_remaining := CASE
    WHEN v_cooldown_ends IS NULL THEN 0
    ELSE GREATEST(0, EXTRACT(EPOCH FROM (v_cooldown_ends - NOW()))::INTEGER)
  END;

  -- Sync ongoing session if exists
  SELECT * INTO v_session FROM dungeon_sessions
  WHERE player_id = p_player_id AND status = 'ongoing' LIMIT 1;

  IF v_session.id IS NOT NULL THEN
    PERFORM sync_dungeon_session_progress(v_session.id);
    SELECT * INTO v_session FROM dungeon_sessions WHERE id = v_session.id;
  END IF;

  v_dungeons := get_available_dungeons(p_player_id);
  v_stats := get_player_dungeon_stats(p_player_id);

  RETURN jsonb_build_object(
    'on_cooldown', v_on_cooldown,
    'cooldown_ends_at', v_cooldown_ends,
    'cooldown_seconds_remaining', v_seconds_remaining,
    'active_session', CASE WHEN v_session.id IS NOT NULL THEN jsonb_build_object(
      'session_id', v_session.id,
      'dungeon_level', v_session.dungeon_level,
      'started_at', v_session.started_at,
      'total_mobs_killed', v_session.total_mobs_killed,
      'mobs_required', v_session.mobs_required,
      'gold_earned', v_session.gold_earned,
      'exp_earned', v_session.exp_earned,
      'gear_level_at_start', v_session.gear_level_at_start,
      'mob_spawn_seconds', dungeon_mob_spawn_seconds(v_session.dungeon_level),
      'can_complete', v_session.total_mobs_killed >= v_session.mobs_required,
      'elapsed_seconds', EXTRACT(EPOCH FROM (NOW() - v_session.started_at))::INTEGER
    ) ELSE NULL END,
    'available_dungeons', v_dungeons,
    'stats', v_stats
  );
END;
$$;

-- Replace calc_dungeon_rewards with estimated clear totals (backward compat)
CREATE OR REPLACE FUNCTION calc_dungeon_rewards(p_dungeon_level INTEGER)
RETURNS TABLE(gold_reward BIGINT, quc_reward BIGINT, exp_reward BIGINT)
LANGUAGE plpgsql AS $$
DECLARE
  v_mobs INTEGER;
BEGIN
  v_mobs := dungeon_mobs_required(p_dungeon_level);
  CASE p_dungeon_level
    WHEN 1 THEN gold_reward := v_mobs * 4;  exp_reward := v_mobs * 2;
    WHEN 2 THEN gold_reward := v_mobs * 6;  exp_reward := v_mobs * 3;
    WHEN 3 THEN gold_reward := v_mobs * 10; exp_reward := v_mobs * 5;
    WHEN 4 THEN gold_reward := v_mobs * 14; exp_reward := v_mobs * 7;
    WHEN 5 THEN gold_reward := v_mobs * 21; exp_reward := v_mobs * 10;
    ELSE RAISE EXCEPTION 'Invalid dungeon level';
  END CASE;
  quc_reward := calc_dungeon_clear_quc(p_dungeon_level);
  RETURN NEXT;
END;
$$;

-- Update get_available_dungeons for semi-idle display metadata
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
  v_exp_min BIGINT;
  v_exp_max BIGINT;
  v_quc_min BIGINT;
  v_quc_max BIGINT;
BEGIN
  v_min_gear := get_player_min_gear_level(p_player_id);

  FOR v_dungeon IN 1..5 LOOP
    v_required := get_min_gear_for_dungeon(v_dungeon);

    CASE v_dungeon
      WHEN 1 THEN v_name := 'Crystal Cavern'; v_diff := 'Easy';
        v_gold_min := 40; v_gold_max := 60; v_exp_min := 15; v_exp_max := 25;
        v_quc_min := 50; v_quc_max := 100;
      WHEN 2 THEN v_name := 'Shadow Depths'; v_diff := 'Medium';
        v_gold_min := 80; v_gold_max := 120; v_exp_min := 40; v_exp_max := 60;
        v_quc_min := 120; v_quc_max := 200;
      WHEN 3 THEN v_name := 'Quantum Rift'; v_diff := 'Hard';
        v_gold_min := 150; v_gold_max := 200; v_exp_min := 80; v_exp_max := 120;
        v_quc_min := 300; v_quc_max := 500;
      WHEN 4 THEN v_name := 'Void Sanctum'; v_diff := 'Very Hard';
        v_gold_min := 220; v_gold_max := 300; v_exp_min := 120; v_exp_max := 180;
        v_quc_min := 600; v_quc_max := 900;
      WHEN 5 THEN v_name := 'Abyss Core'; v_diff := 'Extreme';
        v_gold_min := 350; v_gold_max := 450; v_exp_min := 200; v_exp_max := 280;
        v_quc_min := 1000; v_quc_max := 1500;
    END CASE;

    v_result := v_result || jsonb_build_array(jsonb_build_object(
      'dungeon_level', v_dungeon,
      'name', v_name,
      'difficulty', v_diff,
      'min_gear_level', v_required,
      'player_min_gear', v_min_gear,
      'is_unlocked', v_min_gear >= v_required,
      'gold_per_min_min', v_gold_min,
      'gold_per_min_max', v_gold_max,
      'exp_per_min_min', v_exp_min,
      'exp_per_min_max', v_exp_max,
      'quc_clear_min', v_quc_min,
      'quc_clear_max', v_quc_max,
      'mobs_required', dungeon_mobs_required(v_dungeon),
      'mob_spawn_seconds', dungeon_mob_spawn_seconds(v_dungeon)
    ));
  END LOOP;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION get_available_dungeons(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION start_dungeon(UUID, INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION end_dungeon(UUID, UUID, BOOLEAN) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_dungeon_status(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION sync_dungeon_session_progress(UUID) TO anon, authenticated;
