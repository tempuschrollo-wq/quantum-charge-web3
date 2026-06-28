-- Quantum Charge — Migration 012: SPD dungeon end (Option A)
-- Run AFTER 011_hero_skin_usdc.sql
--
-- SPD is source of truth for run outcomes. Rewards scale with depth/kills/clear
-- with server-side caps to resist extractors/bots.

-- ═══════════════════════════════════════════════════════════════════════════════
-- 1. Schema — extend gates + SPD session fields
-- ═══════════════════════════════════════════════════════════════════════════════

ALTER TABLE dungeon_sessions DROP CONSTRAINT IF EXISTS dungeon_sessions_dungeon_level_check;
ALTER TABLE dungeon_sessions
  ADD CONSTRAINT dungeon_sessions_dungeon_level_check
  CHECK (dungeon_level BETWEEN 1 AND 10);

ALTER TABLE dungeon_sessions
  ADD COLUMN IF NOT EXISTS run_mode TEXT NOT NULL DEFAULT 'spd';

ALTER TABLE dungeon_sessions
  ADD COLUMN IF NOT EXISTS spd_depth INTEGER;

ALTER TABLE dungeon_sessions
  ADD COLUMN IF NOT EXISTS spd_kills INTEGER;

ALTER TABLE dungeon_sessions
  ADD COLUMN IF NOT EXISTS spd_cleared BOOLEAN;

ALTER TABLE dungeon_sessions DROP CONSTRAINT IF EXISTS dungeon_sessions_run_mode_check;
ALTER TABLE dungeon_sessions
  ADD CONSTRAINT dungeon_sessions_run_mode_check
  CHECK (run_mode IN ('spd', 'idle'));

-- ═══════════════════════════════════════════════════════════════════════════════
-- 2. Premium skins owned (from USDC payments)
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION get_owned_premium_skins(p_player_id UUID)
RETURNS TEXT[]
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT COALESCE(array_agg(DISTINCT hero_skin ORDER BY hero_skin), ARRAY[]::TEXT[])
  FROM hero_skin_payments
  WHERE player_id = p_player_id;
$$;

-- ═══════════════════════════════════════════════════════════════════════════════
-- 3. SPD reward helpers
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION spd_gate_target_depth(p_gate INTEGER)
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT LEAST(26, GREATEST(4, 2 + p_gate * 2));
$$;

CREATE OR REPLACE FUNCTION spd_gate_quc_range(p_gate INTEGER)
RETURNS TABLE(quc_min BIGINT, quc_max BIGINT)
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  CASE p_gate
    WHEN 1 THEN quc_min := 50;    quc_max := 100;
    WHEN 2 THEN quc_min := 120;   quc_max := 200;
    WHEN 3 THEN quc_min := 300;   quc_max := 500;
    WHEN 4 THEN quc_min := 600;   quc_max := 900;
    WHEN 5 THEN quc_min := 1000;  quc_max := 1500;
    WHEN 6 THEN quc_min := 1800;  quc_max := 2400;
    WHEN 7 THEN quc_min := 2600;  quc_max := 3400;
    WHEN 8 THEN quc_min := 3800;  quc_max := 4800;
    WHEN 9 THEN quc_min := 5500;  quc_max := 7000;
    WHEN 10 THEN quc_min := 8000; quc_max := 12000;
    ELSE RAISE EXCEPTION 'Invalid gate level';
  END CASE;
  RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION calc_spd_performance_score(
  p_gate INTEGER,
  p_depth INTEGER,
  p_kills INTEGER,
  p_cleared BOOLEAN
)
RETURNS NUMERIC
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_target INTEGER;
  v_min_depth INTEGER;
  v_depth_part NUMERIC;
  v_kill_part NUMERIC;
  v_clear_part NUMERIC;
BEGIN
  v_target := spd_gate_target_depth(p_gate);
  v_min_depth := GREATEST(2, FLOOR(v_target * 0.35)::INTEGER);

  IF COALESCE(p_depth, 0) < v_min_depth THEN
    RETURN 0;
  END IF;

  v_depth_part := LEAST(1.0, COALESCE(p_depth, 0)::NUMERIC / v_target);
  v_kill_part := LEAST(1.0, COALESCE(p_kills, 0)::NUMERIC / (v_target * 5.0));
  v_clear_part := CASE WHEN COALESCE(p_cleared, FALSE) THEN 0.25 ELSE 0 END;

  RETURN LEAST(1.0, v_depth_part * 0.55 + v_kill_part * 0.20 + v_clear_part);
END;
$$;

CREATE OR REPLACE FUNCTION calc_spd_quc_reward(
  p_gate INTEGER,
  p_depth INTEGER,
  p_kills INTEGER,
  p_cleared BOOLEAN
)
RETURNS BIGINT
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_min BIGINT;
  v_max BIGINT;
  v_score NUMERIC;
BEGIN
  SELECT r.quc_min, r.quc_max INTO v_min, v_max FROM spd_gate_quc_range(p_gate) r;

  v_score := calc_spd_performance_score(p_gate, p_depth, p_kills, p_cleared);
  IF v_score <= 0 THEN
    RETURN 0;
  END IF;

  RETURN v_min + FLOOR((v_max - v_min) * v_score)::BIGINT;
END;
$$;

CREATE OR REPLACE FUNCTION clamp_spd_run_stats(
  p_gate INTEGER,
  INOUT p_depth INTEGER,
  INOUT p_kills INTEGER,
  INOUT p_gold BIGINT
)
RETURNS RECORD
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_max_depth INTEGER := 26;
  v_max_kills INTEGER;
  v_max_gold BIGINT;
BEGIN
  p_depth := LEAST(v_max_depth, GREATEST(0, COALESCE(p_depth, 0)));
  v_max_kills := p_depth * 45 + 20;
  p_kills := LEAST(v_max_kills, GREATEST(0, COALESCE(p_kills, 0)));
  v_max_gold := p_depth * 700 + 300;
  p_gold := LEAST(v_max_gold, GREATEST(0, COALESCE(p_gold, 0)));
END;
$$;

CREATE OR REPLACE FUNCTION calc_spd_gold_exp(
  p_gate INTEGER,
  p_depth INTEGER,
  p_kills INTEGER,
  p_spd_gold BIGINT
)
RETURNS TABLE(gold_reward BIGINT, exp_reward BIGINT)
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_gate_mult NUMERIC;
  v_gold BIGINT;
  v_exp BIGINT;
BEGIN
  v_gate_mult := 1.0 + (GREATEST(1, p_gate) - 1) * 0.12;
  v_gold := FLOOR(COALESCE(p_spd_gold, 0) * v_gate_mult)::BIGINT;
  v_exp := LEAST(
    p_depth * 90 + 40,
    COALESCE(p_kills, 0) * (2 + p_gate)
  );
  gold_reward := GREATEST(0, v_gold);
  exp_reward := GREATEST(0, v_exp);
  RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION spd_daily_quc_cap()
RETURNS BIGINT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT 30000::BIGINT;
$$;

CREATE OR REPLACE FUNCTION spd_quc_earned_last_24h(p_player_id UUID)
RETURNS BIGINT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT COALESCE(SUM(quc_reward), 0)::BIGINT
  FROM dungeon_logs
  WHERE player_id = p_player_id
    AND played_at > NOW() - INTERVAL '24 hours';
$$;

-- ═══════════════════════════════════════════════════════════════════════════════
-- 4. end_spd_run — server-authoritative SPD finalize
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION end_spd_run(
  p_session_id UUID,
  p_player_id UUID,
  p_depth INTEGER,
  p_kills INTEGER,
  p_gold BIGINT,
  p_cleared BOOLEAN,
  p_survival_seconds INTEGER DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session dungeon_sessions%ROWTYPE;
  v_player players%ROWTYPE;
  v_depth INTEGER := p_depth;
  v_kills INTEGER := p_kills;
  v_gold BIGINT := p_gold;
  v_rewards RECORD;
  v_quc BIGINT;
  v_quc_capped BIGINT;
  v_daily BIGINT;
  v_cap BIGINT;
  v_status TEXT;
  v_cleared BOOLEAN;
  v_log_id UUID;
  v_highest INTEGER;
  v_total INTEGER;
  v_energy_gained INTEGER;
  v_player_after players%ROWTYPE;
BEGIN
  SELECT * INTO v_session
  FROM dungeon_sessions
  WHERE id = p_session_id AND player_id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN RAISE EXCEPTION 'Session not found'; END IF;
  IF v_session.status != 'ongoing' THEN RAISE EXCEPTION 'Session already ended'; END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id FOR UPDATE;

  PERFORM clamp_spd_run_stats(v_session.dungeon_level, v_depth, v_kills, v_gold);

  SELECT * INTO v_rewards
  FROM calc_spd_gold_exp(v_session.dungeon_level, v_depth, v_kills, v_gold);

  v_quc := calc_spd_quc_reward(v_session.dungeon_level, v_depth, v_kills, p_cleared);

  v_daily := spd_quc_earned_last_24h(p_player_id);
  v_cap := spd_daily_quc_cap();
  v_quc_capped := LEAST(v_quc, GREATEST(0, v_cap - v_daily));

  v_cleared := p_cleared OR (v_depth >= spd_gate_target_depth(v_session.dungeon_level));
  v_status := CASE WHEN p_cleared THEN 'completed' ELSE 'abandoned' END;

  UPDATE dungeon_sessions SET
    status = v_status,
    ended_at = NOW(),
    run_mode = 'spd',
    spd_depth = v_depth,
    spd_kills = v_kills,
    spd_cleared = p_cleared,
    gold_earned = v_rewards.gold_reward,
    exp_earned = v_rewards.exp_reward,
    quc_earned = v_quc_capped,
    total_mobs_killed = v_kills
  WHERE id = p_session_id;

  UPDATE players SET
    gold = gold + v_rewards.gold_reward,
    exp = exp + v_rewards.exp_reward,
    quc_balance = quc_balance + v_quc_capped,
    last_dungeon_end_at = NOW()
  WHERE id = p_player_id;

  v_energy_gained := grant_energy_from_exp(p_player_id, v_rewards.exp_reward);

  SELECT * INTO v_player_after FROM players WHERE id = p_player_id;

  INSERT INTO dungeon_logs (
    player_id, dungeon_level, cleared,
    gold_reward, quc_reward, gear_level_at_play, session_id
  ) VALUES (
    p_player_id, v_session.dungeon_level, v_cleared,
    v_rewards.gold_reward, v_quc_capped,
    v_session.gear_level_at_start, p_session_id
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

  SELECT highest_cleared, total_clears INTO v_highest, v_total
  FROM dungeon_progress WHERE player_id = p_player_id;

  RETURN jsonb_build_object(
    'success', TRUE,
    'status', v_status,
    'cleared', v_cleared,
    'amulet_cleared', p_cleared,
    'dungeon_level', v_session.dungeon_level,
    'spd_depth', v_depth,
    'spd_kills', v_kills,
    'performance_score', calc_spd_performance_score(v_session.dungeon_level, v_depth, v_kills, p_cleared),
    'gold_earned', v_rewards.gold_reward,
    'exp_earned', v_rewards.exp_reward,
    'quc_earned', v_quc_capped,
    'quc_before_cap', v_quc,
    'daily_quc_remaining', GREATEST(0, v_cap - v_daily - v_quc_capped),
    'energy_gained', v_energy_gained,
    'new_gold', v_player_after.gold,
    'new_quc_balance', v_player_after.quc_balance,
    'new_exp', v_player_after.exp,
    'new_energy', v_player_after.energy,
    'exp_energy_buffer', v_player_after.exp_energy_buffer,
    'cooldown_ends_at', NOW() + dungeon_cooldown_interval(),
    'highest_cleared', COALESCE(v_highest, 0),
    'total_clears', COALESCE(v_total, 0),
    'log_id', v_log_id
  );
END;
$$;

-- ═══════════════════════════════════════════════════════════════════════════════
-- 5. start_dungeon — gates 1–10, mark SPD runs
-- ═══════════════════════════════════════════════════════════════════════════════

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
  v_new_energy INTEGER;
BEGIN
  IF p_dungeon_level < 1 OR p_dungeon_level > 10 THEN
    RAISE EXCEPTION 'Invalid dungeon level';
  END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Player not found'; END IF;

  IF v_player.archetype IS NULL THEN
    RAISE EXCEPTION 'Select an archetype before entering dungeons';
  END IF;

  IF is_player_on_dungeon_cooldown(p_player_id) THEN
    RAISE EXCEPTION 'Dungeon cooldown active. Wait before entering again.';
  END IF;

  IF v_player.energy < dungeon_energy_cost() THEN
    RAISE EXCEPTION 'Not enough energy. Need % energy to enter.', dungeon_energy_cost();
  END IF;

  SELECT id INTO v_ongoing FROM dungeon_sessions
  WHERE player_id = p_player_id AND status = 'ongoing' LIMIT 1;

  IF v_ongoing IS NOT NULL THEN
    RAISE EXCEPTION 'Already in an active dungeon session';
  END IF;

  v_required := get_min_gear_for_dungeon(p_dungeon_level);
  v_min_gear := get_player_min_gear_level(p_player_id);

  IF v_min_gear < v_required THEN
    RAISE EXCEPTION 'Gear level too low. Need Lv.% minimum.', v_required;
  END IF;

  v_new_energy := spend_dungeon_energy(p_player_id);

  INSERT INTO dungeon_sessions (
    player_id, dungeon_level, gear_level_at_start,
    mobs_required, run_mode
  ) VALUES (
    p_player_id, p_dungeon_level, v_min_gear,
    0, 'spd'
  )
  RETURNING id INTO v_session_id;

  RETURN jsonb_build_object(
    'success', TRUE,
    'session_id', v_session_id,
    'dungeon_level', p_dungeon_level,
    'mobs_required', 0,
    'mob_spawn_seconds', dungeon_mob_spawn_seconds(p_dungeon_level),
    'new_energy', v_new_energy,
    'energy_spent', dungeon_energy_cost(),
    'target_depth', spd_gate_target_depth(p_dungeon_level),
    'run_mode', 'spd'
  );
END;
$$;

-- ═══════════════════════════════════════════════════════════════════════════════
-- 6. get_available_dungeons — 10 gates
-- ═══════════════════════════════════════════════════════════════════════════════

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
  v_quc_min BIGINT;
  v_quc_max BIGINT;
BEGIN
  v_min_gear := get_player_min_gear_level(p_player_id);

  FOR v_dungeon IN 1..10 LOOP
    v_required := get_min_gear_for_dungeon(v_dungeon);

    CASE v_dungeon
      WHEN 1 THEN v_name := 'Crystal Cavern';  v_diff := 'Easy';
      WHEN 2 THEN v_name := 'Shadow Depths';   v_diff := 'Easy+';
      WHEN 3 THEN v_name := 'Quantum Rift';   v_diff := 'Medium';
      WHEN 4 THEN v_name := 'Void Sanctum';    v_diff := 'Medium+';
      WHEN 5 THEN v_name := 'Abyss Core';      v_diff := 'Hard';
      WHEN 6 THEN v_name := 'Frost Spire';      v_diff := 'Hard+';
      WHEN 7 THEN v_name := 'Ember Ruins';     v_diff := 'Very Hard';
      WHEN 8 THEN v_name := 'Storm Peaks';     v_diff := 'Very Hard+';
      WHEN 9 THEN v_name := 'Necropolis';      v_diff := 'Extreme';
      WHEN 10 THEN v_name := 'Quantum Throne'; v_diff := 'Nightmare';
      ELSE v_name := 'Unknown'; v_diff := 'Unknown';
    END CASE;

    SELECT r.quc_min, r.quc_max INTO v_quc_min, v_quc_max
    FROM spd_gate_quc_range(v_dungeon) r;

    v_result := v_result || jsonb_build_array(jsonb_build_object(
      'dungeon_level', v_dungeon,
      'name', v_name,
      'difficulty', v_diff,
      'min_gear_level', v_required,
      'player_min_gear', v_min_gear,
      'is_unlocked', v_min_gear >= v_required,
      'quc_clear_min', v_quc_min,
      'quc_clear_max', v_quc_max,
      'target_depth', spd_gate_target_depth(v_dungeon),
      'mobs_required', 0,
      'mob_spawn_seconds', dungeon_mob_spawn_seconds(v_dungeon),
      'max_duration_seconds', dungeon_max_duration_seconds()
    ));
  END LOOP;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION get_owned_premium_skins(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION end_spd_run(UUID, UUID, INTEGER, INTEGER, BIGINT, BOOLEAN, INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION calc_spd_performance_score(INTEGER, INTEGER, INTEGER, BOOLEAN) TO anon, authenticated;
