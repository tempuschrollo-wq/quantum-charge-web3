-- Quantum Charge — Migration 006: Energy System + Dungeon Gate
-- Run AFTER 005_dungeon_potions.sql

-- ─── Players: energy + EXP buffer toward next energy point ───────────────────
ALTER TABLE players
  ADD COLUMN IF NOT EXISTS energy INTEGER NOT NULL DEFAULT 10;

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS exp_energy_buffer BIGINT NOT NULL DEFAULT 0;

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS last_dungeon_end_at TIMESTAMPTZ;

-- Clamp existing players to max energy
UPDATE players SET energy = LEAST(energy, 10) WHERE energy > 10;

-- ─── energy_logs: audit trail for all energy changes ─────────────────────────
CREATE TABLE IF NOT EXISTS energy_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('dungeon_enter', 'exp_farming', 'admin')),
  energy_after INTEGER NOT NULL,
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_energy_logs_player ON energy_logs(player_id);

ALTER TABLE energy_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read energy_logs" ON energy_logs;
DROP POLICY IF EXISTS "Allow insert energy_logs" ON energy_logs;

CREATE POLICY "Allow read energy_logs" ON energy_logs FOR SELECT USING (true);
CREATE POLICY "Allow insert energy_logs" ON energy_logs FOR INSERT WITH CHECK (true);

-- ─── Energy constants (flat — does not scale with level) ─────────────────────
CREATE OR REPLACE FUNCTION max_player_energy()
RETURNS INTEGER LANGUAGE sql IMMUTABLE AS $$ SELECT 10; $$;

CREATE OR REPLACE FUNCTION dungeon_energy_cost()
RETURNS INTEGER LANGUAGE sql IMMUTABLE AS $$ SELECT 7; $$;

CREATE OR REPLACE FUNCTION exp_per_energy_point()
RETURNS INTEGER LANGUAGE sql IMMUTABLE AS $$ SELECT 300; $$;

-- ─── Log energy change ───────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION log_energy_change(
  p_player_id UUID,
  p_delta INTEGER,
  p_reason TEXT,
  p_energy_after INTEGER,
  p_metadata JSONB DEFAULT '{}'::JSONB
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO energy_logs (player_id, delta, reason, energy_after, metadata)
  VALUES (p_player_id, p_delta, p_reason, p_energy_after, p_metadata);
END;
$$;

-- ─── Grant energy from EXP farming (300 EXP = +1 energy, cap at max) ─────────
CREATE OR REPLACE FUNCTION grant_energy_from_exp(
  p_player_id UUID,
  p_exp_gained BIGINT
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_player players%ROWTYPE;
  v_buffer BIGINT;
  v_points INTEGER;
  v_new_energy INTEGER;
  v_gained INTEGER;
BEGIN
  IF p_exp_gained <= 0 THEN RETURN 0; END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id FOR UPDATE;
  IF NOT FOUND THEN RETURN 0; END IF;

  v_buffer := v_player.exp_energy_buffer + p_exp_gained;

  IF v_player.energy >= max_player_energy() THEN
    UPDATE players SET exp_energy_buffer = v_buffer WHERE id = p_player_id;
    RETURN 0;
  END IF;

  v_points := FLOOR(v_buffer / exp_per_energy_point());
  v_buffer := v_buffer % exp_per_energy_point();

  v_new_energy := LEAST(max_player_energy(), v_player.energy + v_points);
  v_gained := v_new_energy - v_player.energy;

  UPDATE players SET
    exp_energy_buffer = v_buffer,
    energy = v_new_energy
  WHERE id = p_player_id;

  IF v_gained > 0 THEN
    PERFORM log_energy_change(
      p_player_id, v_gained, 'exp_farming', v_new_energy,
      jsonb_build_object('exp_gained', p_exp_gained, 'points', v_gained)
    );
  END IF;

  RETURN v_gained;
END;
$$;

-- ─── Spend energy (dungeon entry) ────────────────────────────────────────────
CREATE OR REPLACE FUNCTION spend_dungeon_energy(p_player_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_cost INTEGER;
  v_energy INTEGER;
  v_new_energy INTEGER;
BEGIN
  v_cost := dungeon_energy_cost();

  SELECT energy INTO v_energy FROM players WHERE id = p_player_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Player not found'; END IF;

  IF v_energy < v_cost THEN
    RAISE EXCEPTION 'Not enough energy. Need % but have %.', v_cost, v_energy;
  END IF;

  v_new_energy := v_energy - v_cost;
  UPDATE players SET energy = v_new_energy WHERE id = p_player_id;

  PERFORM log_energy_change(
    p_player_id, -v_cost, 'dungeon_enter', v_new_energy,
    jsonb_build_object('cost', v_cost)
  );

  RETURN v_new_energy;
END;
$$;

-- ─── get_player_energy_status ────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_player_energy_status(p_player_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
AS $$
DECLARE
  v_player players%ROWTYPE;
  v_on_cooldown BOOLEAN;
  v_cooldown_ends TIMESTAMPTZ;
  v_cooldown_sec INTEGER;
  v_cost INTEGER;
  v_can_enter BOOLEAN;
BEGIN
  SELECT * INTO v_player FROM players WHERE id = p_player_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Player not found');
  END IF;

  v_on_cooldown := is_player_on_dungeon_cooldown(p_player_id);
  v_cooldown_ends := get_dungeon_cooldown_ends_at(p_player_id);
  v_cooldown_sec := CASE
    WHEN v_cooldown_ends IS NULL THEN 0
    ELSE GREATEST(0, EXTRACT(EPOCH FROM (v_cooldown_ends - NOW()))::INTEGER)
  END;

  v_cost := dungeon_energy_cost();
  v_can_enter := v_player.energy >= v_cost AND NOT v_on_cooldown;

  RETURN jsonb_build_object(
    'energy', v_player.energy,
    'max_energy', max_player_energy(),
    'dungeon_energy_cost', v_cost,
    'exp_per_energy', exp_per_energy_point(),
    'exp_energy_buffer', v_player.exp_energy_buffer,
    'exp_to_next_energy', exp_per_energy_point() - (v_player.exp_energy_buffer % exp_per_energy_point()),
    'on_cooldown', v_on_cooldown,
    'cooldown_ends_at', v_cooldown_ends,
    'cooldown_seconds_remaining', v_cooldown_sec,
    'can_enter_dungeon', v_can_enter,
    'has_enough_energy', v_player.energy >= v_cost
  );
END;
$$;

-- ─── start_dungeon: Layer 1 Energy + Layer 2 Cooldown + Gear ─────────────────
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
  IF p_dungeon_level < 1 OR p_dungeon_level > 5 THEN
    RAISE EXCEPTION 'Invalid dungeon level';
  END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Player not found'; END IF;

  IF v_player.archetype IS NULL THEN
    RAISE EXCEPTION 'Select an archetype before entering dungeons';
  END IF;

  -- Layer 2: Global cooldown
  IF is_player_on_dungeon_cooldown(p_player_id) THEN
    RAISE EXCEPTION 'Dungeon cooldown active. Wait before entering again.';
  END IF;

  -- Layer 1: Energy gate
  IF v_player.energy < dungeon_energy_cost() THEN
    RAISE EXCEPTION 'Not enough energy. Need % energy to enter.', dungeon_energy_cost();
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

  -- Deduct energy on entry (masuk dungeon = -7 energi)
  v_new_energy := spend_dungeon_energy(p_player_id);

  INSERT INTO dungeon_sessions (
    player_id, dungeon_level, gear_level_at_start,
    mobs_required, status, session_hp, session_mana
  ) VALUES (
    p_player_id, p_dungeon_level, v_min_gear,
    dungeon_mobs_required(p_dungeon_level), 'ongoing', 100, 100
  )
  RETURNING id INTO v_session_id;

  RETURN jsonb_build_object(
    'success', TRUE,
    'session_id', v_session_id,
    'dungeon_level', p_dungeon_level,
    'mobs_required', dungeon_mobs_required(p_dungeon_level),
    'mob_spawn_seconds', dungeon_mob_spawn_seconds(p_dungeon_level),
    'max_duration_seconds', dungeon_max_duration_seconds(),
    'gear_level_at_start', v_min_gear,
    'energy_spent', dungeon_energy_cost(),
    'new_energy', v_new_energy
  );
END;
$$;

-- ─── finalize_dungeon: rewards + cooldown + EXP→energy ───────────────────────
CREATE OR REPLACE FUNCTION finalize_dungeon_session(
  p_session_id UUID,
  p_player_id UUID,
  p_final_status TEXT,
  p_grant_quc BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session dungeon_sessions%ROWTYPE;
  v_player players%ROWTYPE;
  v_quc BIGINT := 0;
  v_cleared BOOLEAN := FALSE;
  v_log_id UUID;
  v_highest INTEGER;
  v_total INTEGER;
  v_energy_gained INTEGER;
  v_player_after players%ROWTYPE;
BEGIN
  IF p_final_status NOT IN ('completed', 'abandoned', 'timeout') THEN
    RAISE EXCEPTION 'Invalid final status';
  END IF;

  SELECT * INTO v_session
  FROM dungeon_sessions
  WHERE id = p_session_id AND player_id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN RAISE EXCEPTION 'Session not found'; END IF;
  IF v_session.status != 'ongoing' THEN RAISE EXCEPTION 'Session already ended'; END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id FOR UPDATE;

  v_cleared := p_grant_quc AND v_session.total_mobs_killed >= v_session.mobs_required;
  IF v_cleared THEN
    v_quc := calc_dungeon_clear_quc(v_session.dungeon_level);
  END IF;

  UPDATE dungeon_sessions SET
    status = p_final_status,
    ended_at = NOW(),
    quc_earned = v_quc
  WHERE id = p_session_id;

  UPDATE players SET
    gold = gold + v_session.gold_earned,
    exp = exp + v_session.exp_earned,
    quc_balance = quc_balance + v_quc,
    last_dungeon_end_at = NOW()
  WHERE id = p_player_id;

  -- EXP farming → energy (flat 300 EXP = +1)
  v_energy_gained := grant_energy_from_exp(p_player_id, v_session.exp_earned);

  SELECT * INTO v_player_after FROM players WHERE id = p_player_id;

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

  SELECT highest_cleared, total_clears INTO v_highest, v_total
  FROM dungeon_progress WHERE player_id = p_player_id;

  RETURN jsonb_build_object(
    'success', TRUE,
    'status', p_final_status,
    'cleared', v_cleared,
    'dungeon_level', v_session.dungeon_level,
    'total_mobs_killed', v_session.total_mobs_killed,
    'mobs_required', v_session.mobs_required,
    'gold_earned', v_session.gold_earned,
    'exp_earned', v_session.exp_earned,
    'quc_earned', v_quc,
    'energy_gained', v_energy_gained,
    'health_potions_used', v_session.health_potions_used,
    'mana_potions_used', v_session.mana_potions_used,
    'new_gold', v_player_after.gold,
    'new_quc_balance', v_player_after.quc_balance,
    'new_exp', v_player_after.exp,
    'new_energy', v_player_after.energy,
    'exp_energy_buffer', v_player_after.exp_energy_buffer,
    'new_health_potion', v_player_after.health_potion,
    'new_mana_potion', v_player_after.mana_potion,
    'cooldown_ends_at', NOW() + dungeon_cooldown_interval(),
    'highest_cleared', COALESCE(v_highest, 0),
    'total_clears', COALESCE(v_total, 0),
    'log_id', v_log_id
  );
END;
$$;

-- ─── get_dungeon_status: include energy block ────────────────────────────────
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
  v_finalize JSONB;
BEGIN
  SELECT * INTO v_session FROM dungeon_sessions
  WHERE player_id = p_player_id AND status = 'ongoing' LIMIT 1;

  IF v_session.id IS NOT NULL THEN
    PERFORM sync_dungeon_session_progress(v_session.id);
    SELECT * INTO v_session FROM dungeon_sessions WHERE id = v_session.id;

    v_elapsed := EXTRACT(EPOCH FROM (NOW() - v_session.started_at))::INTEGER;
    v_time_remaining := GREATEST(0, dungeon_max_duration_seconds() - v_elapsed);

    IF v_elapsed >= dungeon_max_duration_seconds() THEN
      v_finalize := finalize_dungeon_session(
        v_session.id, p_player_id, 'timeout', FALSE
      );
      v_session := NULL;
    END IF;
  END IF;

  v_dungeons := get_available_dungeons(p_player_id);
  v_stats := get_player_dungeon_stats(p_player_id);
  v_potions := get_player_potion(p_player_id);
  v_energy := get_player_energy_status(p_player_id);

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
      'max_duration_seconds', dungeon_max_duration_seconds(),
      'time_remaining_seconds', v_time_remaining,
      'session_hp', v_session.session_hp,
      'session_mana', v_session.session_mana,
      'health_potions_used', v_session.health_potions_used,
      'mana_potions_used', v_session.mana_potions_used,
      'can_complete', v_session.total_mobs_killed >= v_session.mobs_required,
      'elapsed_seconds', v_elapsed
    ) ELSE NULL END,
    'available_dungeons', v_dungeons,
    'stats', v_stats,
    'potions', v_potions
  );
END;
$$;

GRANT EXECUTE ON FUNCTION get_player_energy_status(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION grant_energy_from_exp(UUID, BIGINT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION spend_dungeon_energy(UUID) TO anon, authenticated;
