-- Quantum Charge — Migration 017: Persist Monster Fields progress + normalize player level
-- Run AFTER 016_onchain_quc.sql

-- ─── Lifetime mob kills (Monster Fields) ─────────────────────────────────────
ALTER TABLE players
  ADD COLUMN IF NOT EXISTS total_mob_kills BIGINT NOT NULL DEFAULT 0;

-- ─── Level / EXP helpers (match src/utils/playerLevel.ts) ────────────────────
CREATE OR REPLACE FUNCTION exp_required_for_level(p_level INTEGER)
RETURNS BIGINT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT GREATEST(100, p_level * 100)::BIGINT;
$$;

CREATE OR REPLACE FUNCTION resolve_player_level_exp(p_level INTEGER, p_exp BIGINT)
RETURNS TABLE(out_level INTEGER, out_exp BIGINT, levels_gained INTEGER)
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_level INTEGER := GREATEST(1, p_level);
  v_exp BIGINT := GREATEST(0, p_exp);
  v_gained INTEGER := 0;
  v_req BIGINT;
BEGIN
  LOOP
    v_req := exp_required_for_level(v_level);
    EXIT WHEN v_exp < v_req;
    v_exp := v_exp - v_req;
    v_level := v_level + 1;
    v_gained := v_gained + 1;
  END LOOP;
  RETURN QUERY SELECT v_level, v_exp, v_gained;
END;
$$;

CREATE OR REPLACE FUNCTION sync_player_level_from_exp(p_player_id UUID)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  v_level INTEGER;
  v_exp BIGINT;
  v_out RECORD;
BEGIN
  SELECT level, exp INTO v_level, v_exp
  FROM players WHERE id = p_player_id FOR UPDATE;

  IF NOT FOUND THEN RETURN; END IF;

  SELECT * INTO v_out FROM resolve_player_level_exp(v_level, v_exp);

  UPDATE players
  SET level = v_out.out_level, exp = v_out.out_exp
  WHERE id = p_player_id;
END;
$$;

-- ─── Monster Fields: persist gold / EXP / kills per kill ─────────────────────
CREATE OR REPLACE FUNCTION apply_monster_field_kill(
  p_player_id UUID,
  p_gold BIGINT,
  p_exp BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_player players%ROWTYPE;
  v_energy_gained INTEGER;
BEGIN
  IF p_gold < 0 OR p_exp < 0 THEN
    RAISE EXCEPTION 'Invalid reward amounts';
  END IF;

  -- Soft cap per kill (anti-spam; client rolls similar values)
  IF p_gold > 500 OR p_exp > 250 THEN
    RAISE EXCEPTION 'Reward out of range';
  END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Player not found'; END IF;

  UPDATE players SET
    gold = gold + p_gold,
    exp = exp + p_exp,
    total_mob_kills = total_mob_kills + 1
  WHERE id = p_player_id;

  PERFORM sync_player_level_from_exp(p_player_id);
  v_energy_gained := grant_energy_from_exp(p_player_id, p_exp);

  SELECT * INTO v_player FROM players WHERE id = p_player_id;

  RETURN jsonb_build_object(
    'success', TRUE,
    'new_gold', v_player.gold,
    'new_exp', v_player.exp,
    'new_level', v_player.level,
    'total_mob_kills', v_player.total_mob_kills,
    'energy_gained', v_energy_gained,
    'new_energy', v_player.energy,
    'exp_energy_buffer', v_player.exp_energy_buffer
  );
END;
$$;

-- ─── Patch end_spd_run_finalize: normalize level after EXP grant ─────────────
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

  PERFORM sync_player_level_from_exp(p_player_id);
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
    'new_level', v_player_after.level,
    'new_energy', v_player_after.energy,
    'exp_energy_buffer', v_player_after.exp_energy_buffer,
    'cooldown_ends_at', NOW() + dungeon_cooldown_interval(),
    'highest_cleared', COALESCE(v_highest, 0),
    'total_clears', COALESCE(v_total, 0),
    'log_id', v_log_id
  );
END;
$$;

GRANT EXECUTE ON FUNCTION apply_monster_field_kill(UUID, BIGINT, BIGINT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION sync_player_level_from_exp(UUID) TO anon, authenticated;
