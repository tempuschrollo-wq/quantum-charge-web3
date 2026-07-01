-- Quantum Charge — Migration 013: SPD session polling (no idle 5-min timeout)
-- Run AFTER 012_spd_dungeon_end.sql
--
-- Idle dungeon sessions still use sync_dungeon_session_progress + 5-minute cap.
-- SPD embed runs use a longer cap and skip idle mob simulation.

CREATE OR REPLACE FUNCTION spd_max_duration_seconds()
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT 5400; -- 90 minutes — roguelike runs can exceed 5 minutes
$$;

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
        v_finalize := end_spd_run(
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

-- Gate cards should show SPD time budget, not idle 5-minute cap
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
      'max_duration_seconds', spd_max_duration_seconds()
    ));
  END LOOP;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION spd_max_duration_seconds() TO anon, authenticated;
