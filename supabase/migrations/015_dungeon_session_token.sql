-- Quantum Charge — Migration 015: HMAC dungeon session tokens
-- Run AFTER 014_battle_pass.sql
--
-- Client receives session_token only from start_dungeon / get_dungeon_status.
-- end_spd_run and end_dungeon require a valid token (blocks raw RPC script abuse).
-- Server-side timeout uses internal finalize helpers (no client token).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Production: ALTER DATABASE postgres SET app.dungeon_hmac_secret = '<long-random-secret>';
CREATE OR REPLACE FUNCTION dungeon_session_hmac_secret()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(
    NULLIF(trim(current_setting('app.dungeon_hmac_secret', true)), ''),
    'qc-dev-dungeon-hmac-change-in-production'
  );
$$;

CREATE OR REPLACE FUNCTION issue_dungeon_session_token(
  p_session_id UUID,
  p_player_id UUID
)
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT encode(
    hmac(
      p_session_id::text || ':' || p_player_id::text,
      dungeon_session_hmac_secret(),
      'sha256'
    ),
    'hex'
  );
$$;

CREATE OR REPLACE FUNCTION verify_dungeon_session_token(
  p_session_id UUID,
  p_player_id UUID,
  p_token TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT p_token IS NOT NULL
    AND length(trim(p_token)) = 64
    AND trim(p_token) = issue_dungeon_session_token(p_session_id, p_player_id);
$$;

-- ─── start_dungeon — return session_token ────────────────────────────────────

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
  v_token TEXT;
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

  v_token := issue_dungeon_session_token(v_session_id, p_player_id);

  RETURN jsonb_build_object(
    'success', TRUE,
    'session_id', v_session_id,
    'session_token', v_token,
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

-- ─── end_spd_run — internal finalize + token-gated public RPC ────────────────

DROP FUNCTION IF EXISTS end_spd_run(UUID, UUID, INTEGER, INTEGER, BIGINT, BOOLEAN, INTEGER);

CREATE OR REPLACE FUNCTION end_spd_run_finalize(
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

CREATE OR REPLACE FUNCTION end_spd_run(
  p_session_id UUID,
  p_player_id UUID,
  p_session_token TEXT,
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
BEGIN
  IF NOT verify_dungeon_session_token(p_session_id, p_player_id, p_session_token) THEN
    RAISE EXCEPTION 'Invalid dungeon session token';
  END IF;

  RETURN end_spd_run_finalize(
    p_session_id,
    p_player_id,
    p_depth,
    p_kills,
    p_gold,
    p_cleared,
    p_survival_seconds
  );
END;
$$;

-- ─── end_dungeon — token required on player-facing RPC ───────────────────────

DROP FUNCTION IF EXISTS end_dungeon(UUID, UUID, BOOLEAN);
DROP FUNCTION IF EXISTS end_dungeon(UUID);

CREATE OR REPLACE FUNCTION end_dungeon(
  p_session_id UUID,
  p_player_id UUID,
  p_completed BOOLEAN,
  p_session_token TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session dungeon_sessions%ROWTYPE;
  v_status TEXT;
  v_grant_quc BOOLEAN;
BEGIN
  IF NOT verify_dungeon_session_token(p_session_id, p_player_id, p_session_token) THEN
    RAISE EXCEPTION 'Invalid dungeon session token';
  END IF;

  PERFORM sync_dungeon_session_progress(p_session_id);

  SELECT * INTO v_session FROM dungeon_sessions WHERE id = p_session_id;

  IF NOT FOUND THEN RAISE EXCEPTION 'Session not found'; END IF;
  IF v_session.player_id IS DISTINCT FROM p_player_id THEN
    RAISE EXCEPTION 'Session does not belong to player';
  END IF;

  IF p_completed AND v_session.total_mobs_killed >= v_session.mobs_required THEN
    v_status := 'completed';
    v_grant_quc := TRUE;
  ELSIF NOT p_completed THEN
    v_status := 'abandoned';
    v_grant_quc := FALSE;
  ELSE
    v_status := 'abandoned';
    v_grant_quc := FALSE;
  END IF;

  RETURN finalize_dungeon_session(p_session_id, p_player_id, v_status, v_grant_quc);
END;
$$;

-- ─── get_dungeon_status — re-issue token for reconnect + internal timeout ────

CREATE OR REPLACE FUNCTION get_dungeon_status(p_player_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session dungeon_sessions%ROWTYPE;
  v_dungeons JSONB;
  v_stats JSONB;
  v_potions JSONB;
  v_energy JSONB;
  v_elapsed INTEGER;
  v_time_remaining INTEGER;
  v_max_duration INTEGER;
  v_finalize JSONB;
  v_potion_log JSONB;
  v_run_mode TEXT;
BEGIN
  SELECT * INTO v_session FROM dungeon_sessions
  WHERE player_id = p_player_id AND status = 'ongoing' LIMIT 1;

  IF v_session.id IS NOT NULL THEN
    v_run_mode := COALESCE(v_session.run_mode, 'spd');

    IF v_run_mode = 'spd' THEN
      v_elapsed := EXTRACT(EPOCH FROM (NOW() - v_session.started_at))::INTEGER;
      v_max_duration := spd_max_duration_seconds();
      v_time_remaining := GREATEST(0, v_max_duration - v_elapsed);

      IF v_elapsed >= v_max_duration THEN
        v_finalize := end_spd_run_finalize(
          v_session.id,
          p_player_id,
          COALESCE(v_session.spd_depth, 0),
          COALESCE(v_session.spd_kills, COALESCE(v_session.total_mobs_killed, 0)),
          COALESCE(v_session.gold_earned, 0),
          FALSE,
          v_elapsed
        );
        v_session := NULL;
      END IF;
    ELSE
      PERFORM sync_dungeon_session_progress(v_session.id);
      SELECT * INTO v_session FROM dungeon_sessions WHERE id = v_session.id;

      v_elapsed := EXTRACT(EPOCH FROM (NOW() - v_session.started_at))::INTEGER;
      v_max_duration := dungeon_max_duration_seconds();
      v_time_remaining := GREATEST(0, v_max_duration - v_elapsed);

      IF v_elapsed >= v_max_duration THEN
        v_finalize := finalize_dungeon_session(
          v_session.id, p_player_id, 'timeout', FALSE
        );
        v_session := NULL;
      END IF;
    END IF;
  END IF;

  v_dungeons := get_available_dungeons(p_player_id);
  v_stats := get_player_dungeon_stats(p_player_id);
  v_potions := get_player_potion(p_player_id);
  v_energy := get_player_energy_status(p_player_id);

  IF v_session.id IS NOT NULL THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'potion_type', potion_type,
      'session_hp', session_hp,
      'session_mana', session_mana,
      'used_at', created_at
    ) ORDER BY created_at DESC), '[]'::JSONB)
    INTO v_potion_log
    FROM (
      SELECT * FROM dungeon_potion_usage
      WHERE session_id = v_session.id
      ORDER BY created_at DESC
      LIMIT 10
    ) recent;
  ELSE
    v_potion_log := '[]'::JSONB;
  END IF;

  RETURN jsonb_build_object(
    'on_cooldown', (v_energy->>'on_cooldown')::BOOLEAN,
    'cooldown_ends_at', v_energy->>'cooldown_ends_at',
    'cooldown_seconds_remaining', (v_energy->>'cooldown_seconds_remaining')::INTEGER,
    'energy', v_energy,
    'timeout_result', v_finalize,
    'active_session', CASE WHEN v_session.id IS NOT NULL THEN jsonb_build_object(
      'session_id', v_session.id,
      'session_token', issue_dungeon_session_token(v_session.id, p_player_id),
      'dungeon_level', v_session.dungeon_level,
      'started_at', v_session.started_at,
      'total_mobs_killed', v_session.total_mobs_killed,
      'mobs_required', v_session.mobs_required,
      'gold_earned', v_session.gold_earned,
      'exp_earned', v_session.exp_earned,
      'gear_level_at_start', v_session.gear_level_at_start,
      'mob_spawn_seconds', dungeon_mob_spawn_seconds(v_session.dungeon_level),
      'max_duration_seconds', CASE
        WHEN COALESCE(v_session.run_mode, 'spd') = 'spd' THEN spd_max_duration_seconds()
        ELSE dungeon_max_duration_seconds()
      END,
      'time_remaining_seconds', v_time_remaining,
      'elapsed_seconds', v_elapsed,
      'session_hp', v_session.session_hp,
      'session_mana', v_session.session_mana,
      'health_potions_used', v_session.health_potions_used,
      'mana_potions_used', v_session.mana_potions_used,
      'can_complete', CASE
        WHEN COALESCE(v_session.run_mode, 'spd') = 'spd' THEN FALSE
        ELSE v_session.total_mobs_killed >= v_session.mobs_required
      END,
      'run_mode', COALESCE(v_session.run_mode, 'spd'),
      'target_depth', spd_gate_target_depth(v_session.dungeon_level),
      'recent_potion_uses', v_potion_log
    ) ELSE NULL END,
    'available_dungeons', v_dungeons,
    'stats', v_stats,
    'potions', v_potions
  );
END;
$$;

REVOKE ALL ON FUNCTION dungeon_session_hmac_secret() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION issue_dungeon_session_token(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION verify_dungeon_session_token(UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION end_spd_run_finalize(
  UUID, UUID, INTEGER, INTEGER, BIGINT, BOOLEAN, INTEGER
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION end_spd_run(
  UUID, UUID, TEXT, INTEGER, INTEGER, BIGINT, BOOLEAN, INTEGER
) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION end_dungeon(UUID, UUID, BOOLEAN, TEXT) TO anon, authenticated;
