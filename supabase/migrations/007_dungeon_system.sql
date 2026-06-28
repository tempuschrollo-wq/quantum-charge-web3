-- Quantum Charge — Migration 007: Dungeon System (canonical consolidation)
-- Run AFTER 006_energy_system.sql
--
-- Rules enforced:
--   • 20 mobs fixed per run · 5 min max · idle kill every 15s
--   • Gold + EXP per mob kill · $QUC only on 20/20 clear
--   • 30 min global cooldown after complete / abandon / timeout
--   • Energy gate: 7 energy on entry (migration 006 helpers)
--   • Potion auto-sustain during kills + usage audit log

-- ═══════════════════════════════════════════════════════════════════════════════
-- 1. SCHEMA — players + dungeon_sessions + potion usage log
-- ═══════════════════════════════════════════════════════════════════════════════

-- Players: potions, energy, cooldown timestamp (idempotent)
ALTER TABLE players
  ADD COLUMN IF NOT EXISTS health_potion INTEGER NOT NULL DEFAULT 0;

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS mana_potion INTEGER NOT NULL DEFAULT 0;

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS energy INTEGER NOT NULL DEFAULT 10;

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS exp_energy_buffer BIGINT NOT NULL DEFAULT 0;

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS last_dungeon_end_at TIMESTAMPTZ;

-- dungeon_sessions (create full table if fresh install skipped 004)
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
  status TEXT NOT NULL DEFAULT 'ongoing',
  gear_level_at_start INTEGER NOT NULL,
  mobs_required INTEGER NOT NULL DEFAULT 20
);

-- Extend / align columns added across 004–006
ALTER TABLE dungeon_sessions
  ADD COLUMN IF NOT EXISTS health_potions_used INTEGER NOT NULL DEFAULT 0;

ALTER TABLE dungeon_sessions
  ADD COLUMN IF NOT EXISTS mana_potions_used INTEGER NOT NULL DEFAULT 0;

ALTER TABLE dungeon_sessions
  ADD COLUMN IF NOT EXISTS session_hp INTEGER NOT NULL DEFAULT 100;

ALTER TABLE dungeon_sessions
  ADD COLUMN IF NOT EXISTS session_mana INTEGER NOT NULL DEFAULT 100;

ALTER TABLE dungeon_sessions
  ADD COLUMN IF NOT EXISTS last_tick_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE dungeon_sessions DROP CONSTRAINT IF EXISTS dungeon_sessions_status_check;
ALTER TABLE dungeon_sessions
  ADD CONSTRAINT dungeon_sessions_status_check
  CHECK (status IN ('ongoing', 'completed', 'abandoned', 'timeout'));

-- Normalize legacy rows to 20-mob runs
UPDATE dungeon_sessions
SET mobs_required = 20
WHERE mobs_required IS DISTINCT FROM 20 AND status = 'ongoing';

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_ongoing_dungeon_session
  ON dungeon_sessions (player_id)
  WHERE status = 'ongoing';

CREATE INDEX IF NOT EXISTS idx_dungeon_sessions_player ON dungeon_sessions(player_id);

ALTER TABLE dungeon_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read dungeon_sessions" ON dungeon_sessions;
DROP POLICY IF EXISTS "Allow insert dungeon_sessions" ON dungeon_sessions;
DROP POLICY IF EXISTS "Allow update dungeon_sessions" ON dungeon_sessions;
CREATE POLICY "Allow read dungeon_sessions" ON dungeon_sessions FOR SELECT USING (true);
CREATE POLICY "Allow insert dungeon_sessions" ON dungeon_sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update dungeon_sessions" ON dungeon_sessions FOR UPDATE USING (true);

-- Per-potion-use audit during a session
CREATE TABLE IF NOT EXISTS dungeon_potion_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES dungeon_sessions(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  potion_type TEXT NOT NULL CHECK (potion_type IN ('health', 'mana')),
  session_hp INTEGER NOT NULL,
  session_mana INTEGER NOT NULL,
  player_health_remaining INTEGER NOT NULL,
  player_mana_remaining INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dungeon_potion_usage_session
  ON dungeon_potion_usage(session_id);

ALTER TABLE dungeon_potion_usage ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read dungeon_potion_usage" ON dungeon_potion_usage;
DROP POLICY IF EXISTS "Allow insert dungeon_potion_usage" ON dungeon_potion_usage;
CREATE POLICY "Allow read dungeon_potion_usage" ON dungeon_potion_usage FOR SELECT USING (true);
CREATE POLICY "Allow insert dungeon_potion_usage" ON dungeon_potion_usage FOR INSERT WITH CHECK (true);

-- Link dungeon_logs → session (optional audit from 004)
ALTER TABLE dungeon_logs
  ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES dungeon_sessions(id);

-- ═══════════════════════════════════════════════════════════════════════════════
-- 2. CONSTANTS
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION dungeon_cooldown_interval()
RETURNS INTERVAL LANGUAGE sql IMMUTABLE AS $$
  SELECT INTERVAL '30 minutes';
$$;

CREATE OR REPLACE FUNCTION dungeon_mobs_required(p_dungeon_level INTEGER)
RETURNS INTEGER LANGUAGE sql IMMUTABLE AS $$
  SELECT 20;
$$;

CREATE OR REPLACE FUNCTION dungeon_max_duration_seconds()
RETURNS INTEGER LANGUAGE sql IMMUTABLE AS $$
  SELECT 300;
$$;

CREATE OR REPLACE FUNCTION dungeon_mob_spawn_seconds(p_dungeon_level INTEGER)
RETURNS INTEGER LANGUAGE sql IMMUTABLE AS $$
  SELECT 15;
$$;

CREATE OR REPLACE FUNCTION potion_pack_size()
RETURNS INTEGER LANGUAGE sql IMMUTABLE AS $$ SELECT 20; $$;

CREATE OR REPLACE FUNCTION potion_pack_price(p_potion_type TEXT)
RETURNS BIGINT LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  CASE p_potion_type
    WHEN 'health' THEN RETURN 800;
    WHEN 'mana'   THEN RETURN 600;
    ELSE RAISE EXCEPTION 'Invalid potion type: %', p_potion_type;
  END CASE;
END;
$$;

-- ═══════════════════════════════════════════════════════════════════════════════
-- 3. COOLDOWN HELPERS
-- ═══════════════════════════════════════════════════════════════════════════════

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

-- ═══════════════════════════════════════════════════════════════════════════════
-- 4. REWARD HELPERS — per-mob + session summary
-- ═══════════════════════════════════════════════════════════════════════════════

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

-- Summary rewards for a run (actual gold/exp from session totals; QUC only if cleared 20/20)
CREATE OR REPLACE FUNCTION calc_dungeon_rewards(
  p_dungeon_level INTEGER,
  p_mobs_killed INTEGER,
  p_gold_accumulated BIGINT,
  p_exp_accumulated BIGINT,
  p_cleared BOOLEAN
)
RETURNS TABLE(gold_reward BIGINT, exp_reward BIGINT, quc_reward BIGINT)
LANGUAGE plpgsql AS $$
BEGIN
  gold_reward := COALESCE(p_gold_accumulated, 0);
  exp_reward  := COALESCE(p_exp_accumulated, 0);
  quc_reward  := CASE
    WHEN p_cleared AND p_mobs_killed >= dungeon_mobs_required(p_dungeon_level)
      THEN calc_dungeon_clear_quc(p_dungeon_level)
    ELSE 0
  END;
  RETURN NEXT;
END;
$$;

-- Backward-compat estimate (used by legacy clear_dungeon in 003)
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

-- ═══════════════════════════════════════════════════════════════════════════════
-- 5. SUSTAIN — auto potion + usage log
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION log_dungeon_potion_use(
  p_session_id UUID,
  p_player_id UUID,
  p_potion_type TEXT,
  p_session_hp INTEGER,
  p_session_mana INTEGER,
  p_health_remaining INTEGER,
  p_mana_remaining INTEGER
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO dungeon_potion_usage (
    session_id, player_id, potion_type,
    session_hp, session_mana,
    player_health_remaining, player_mana_remaining
  ) VALUES (
    p_session_id, p_player_id, p_potion_type,
    p_session_hp, p_session_mana,
    p_health_remaining, p_mana_remaining
  );
END;
$$;

CREATE OR REPLACE FUNCTION apply_dungeon_sustain(
  p_player_id UUID,
  p_session_id UUID,
  p_dungeon_level INTEGER
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  v_hp INTEGER;
  v_mana INTEGER;
  v_player_health INTEGER;
  v_player_mana INTEGER;
  v_dmg INTEGER;
  v_mana_cost INTEGER;
BEGIN
  SELECT session_hp, session_mana INTO v_hp, v_mana
  FROM dungeon_sessions WHERE id = p_session_id FOR UPDATE;

  SELECT health_potion, mana_potion INTO v_player_health, v_player_mana
  FROM players WHERE id = p_player_id FOR UPDATE;

  v_dmg := 5 + p_dungeon_level * 2 + floor(random() * 4)::INTEGER;
  v_mana_cost := 3 + p_dungeon_level + floor(random() * 3)::INTEGER;

  v_hp := GREATEST(0, v_hp - v_dmg);
  v_mana := GREATEST(0, v_mana - v_mana_cost);

  IF v_hp <= 30 AND v_player_health > 0 THEN
    v_player_health := v_player_health - 1;
    v_hp := 100;
    UPDATE dungeon_sessions SET
      health_potions_used = health_potions_used + 1,
      session_hp = v_hp
    WHERE id = p_session_id;
    UPDATE players SET health_potion = v_player_health WHERE id = p_player_id;
    PERFORM log_dungeon_potion_use(
      p_session_id, p_player_id, 'health',
      v_hp, v_mana, v_player_health, v_player_mana
    );
  ELSE
    UPDATE dungeon_sessions SET session_hp = v_hp WHERE id = p_session_id;
  END IF;

  IF v_mana <= 25 AND v_player_mana > 0 THEN
    v_player_mana := v_player_mana - 1;
    v_mana := 100;
    UPDATE dungeon_sessions SET
      mana_potions_used = mana_potions_used + 1,
      session_mana = v_mana
    WHERE id = p_session_id;
    UPDATE players SET mana_potion = v_player_mana WHERE id = p_player_id;
    PERFORM log_dungeon_potion_use(
      p_session_id, p_player_id, 'mana',
      v_hp, v_mana, v_player_health, v_player_mana
    );
  ELSE
    UPDATE dungeon_sessions SET session_mana = v_mana WHERE id = p_session_id;
  END IF;
END;
$$;

-- ═══════════════════════════════════════════════════════════════════════════════
-- 6. IDLE SYNC — mob kills server-side
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION sync_dungeon_session_progress(p_session_id UUID)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  v_session dungeon_sessions%ROWTYPE;
  v_spawn_sec INTEGER;
  v_elapsed_sec NUMERIC;
  v_session_elapsed NUMERIC;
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

  v_max_mobs := dungeon_mobs_required(v_session.dungeon_level);
  v_session_elapsed := EXTRACT(EPOCH FROM (NOW() - v_session.started_at));

  IF v_session_elapsed >= dungeon_max_duration_seconds() THEN
    UPDATE dungeon_sessions SET last_tick_at = NOW() WHERE id = p_session_id;
    RETURN;
  END IF;

  IF v_session.total_mobs_killed >= v_max_mobs THEN
    UPDATE dungeon_sessions SET last_tick_at = NOW() WHERE id = p_session_id;
    RETURN;
  END IF;

  v_spawn_sec := dungeon_mob_spawn_seconds(v_session.dungeon_level);
  v_elapsed_sec := EXTRACT(EPOCH FROM (NOW() - v_session.last_tick_at));

  IF v_elapsed_sec < v_spawn_sec THEN RETURN; END IF;

  v_new_mobs := FLOOR(v_elapsed_sec / v_spawn_sec);
  v_new_mobs := LEAST(
    v_new_mobs,
    v_max_mobs - v_session.total_mobs_killed,
    FLOOR((dungeon_max_duration_seconds() - v_session_elapsed) / v_spawn_sec)::INTEGER
  );

  IF v_new_mobs <= 0 THEN RETURN; END IF;

  FOR v_i IN 1..v_new_mobs LOOP
    SELECT * INTO v_mob_rewards FROM calc_mob_kill_rewards(v_session.dungeon_level);
    UPDATE dungeon_sessions SET
      total_mobs_killed = total_mobs_killed + 1,
      gold_earned = gold_earned + v_mob_rewards.gold_per_mob,
      exp_earned = exp_earned + v_mob_rewards.exp_per_mob
    WHERE id = p_session_id;

    PERFORM apply_dungeon_sustain(
      v_session.player_id, p_session_id, v_session.dungeon_level
    );
  END LOOP;

  UPDATE dungeon_sessions SET last_tick_at = NOW() WHERE id = p_session_id;
END;
$$;

-- Public alias (requirement name)
CREATE OR REPLACE FUNCTION sync_dungeon_progress(p_session_id UUID)
RETURNS VOID
LANGUAGE sql
AS $$
  SELECT sync_dungeon_session_progress(p_session_id);
$$;

-- ═══════════════════════════════════════════════════════════════════════════════
-- 7. FINALIZE + END DUNGEON
-- ═══════════════════════════════════════════════════════════════════════════════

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
  v_rewards RECORD;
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

  v_cleared := p_grant_quc
    AND v_session.total_mobs_killed >= v_session.mobs_required;

  SELECT * INTO v_rewards FROM calc_dungeon_rewards(
    v_session.dungeon_level,
    v_session.total_mobs_killed,
    v_session.gold_earned,
    v_session.exp_earned,
    v_cleared
  );

  UPDATE dungeon_sessions SET
    status = p_final_status,
    ended_at = NOW(),
    quc_earned = v_rewards.quc_reward
  WHERE id = p_session_id;

  UPDATE players SET
    gold = gold + v_rewards.gold_reward,
    exp = exp + v_rewards.exp_reward,
    quc_balance = quc_balance + v_rewards.quc_reward,
    last_dungeon_end_at = NOW()
  WHERE id = p_player_id;

  v_energy_gained := grant_energy_from_exp(p_player_id, v_rewards.exp_reward);

  SELECT * INTO v_player_after FROM players WHERE id = p_player_id;

  INSERT INTO dungeon_logs (
    player_id, dungeon_level, cleared,
    gold_reward, quc_reward, gear_level_at_play, session_id
  ) VALUES (
    p_player_id, v_session.dungeon_level, v_cleared,
    v_rewards.gold_reward, v_rewards.quc_reward,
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
    'status', p_final_status,
    'cleared', v_cleared,
    'dungeon_level', v_session.dungeon_level,
    'total_mobs_killed', v_session.total_mobs_killed,
    'mobs_required', v_session.mobs_required,
    'gold_earned', v_rewards.gold_reward,
    'exp_earned', v_rewards.exp_reward,
    'quc_earned', v_rewards.quc_reward,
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

-- end_dungeon(session_id) — resolves player from session
CREATE OR REPLACE FUNCTION end_dungeon(p_session_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_player_id UUID;
BEGIN
  SELECT player_id INTO v_player_id
  FROM dungeon_sessions WHERE id = p_session_id;

  IF v_player_id IS NULL THEN
    RAISE EXCEPTION 'Session not found';
  END IF;

  RETURN end_dungeon(p_session_id, v_player_id, FALSE);
END;
$$;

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
  v_status TEXT;
  v_grant_quc BOOLEAN;
BEGIN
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

-- ═══════════════════════════════════════════════════════════════════════════════
-- 8. START DUNGEON — energy + cooldown + gear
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
  IF p_dungeon_level < 1 OR p_dungeon_level > 5 THEN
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

  v_min_gear := get_player_min_gear_level(p_player_id);
  v_required := get_min_gear_for_dungeon(p_dungeon_level);
  IF v_min_gear < v_required THEN
    RAISE EXCEPTION 'Gear level too low. Need Lv.% for Dungeon %', v_required, p_dungeon_level;
  END IF;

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

-- ═══════════════════════════════════════════════════════════════════════════════
-- 9. GET DUNGEON STATUS — session + timer + energy + cooldown + potions
-- ═══════════════════════════════════════════════════════════════════════════════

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
  v_potion_log JSONB;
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
      'max_duration_seconds', dungeon_max_duration_seconds(),
      'time_remaining_seconds', v_time_remaining,
      'elapsed_seconds', v_elapsed,
      'session_hp', v_session.session_hp,
      'session_mana', v_session.session_mana,
      'health_potions_used', v_session.health_potions_used,
      'mana_potions_used', v_session.mana_potions_used,
      'can_complete', v_session.total_mobs_killed >= v_session.mobs_required,
      'recent_potion_uses', v_potion_log
    ) ELSE NULL END,
    'available_dungeons', v_dungeons,
    'stats', v_stats,
    'potions', v_potions
  );
END;
$$;

-- ═══════════════════════════════════════════════════════════════════════════════
-- 10. POTION SHOP RPCs (reaffirmed)
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION get_player_potion(p_player_id UUID)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT jsonb_build_object(
    'health_potion', COALESCE(health_potion, 0),
    'mana_potion', COALESCE(mana_potion, 0),
    'health_pack_price', potion_pack_price('health'),
    'mana_pack_price', potion_pack_price('mana'),
    'pack_size', potion_pack_size()
  )
  FROM players WHERE id = p_player_id;
$$;

CREATE OR REPLACE FUNCTION buy_potion_pack(
  p_player_id UUID,
  p_potion_type TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_player players%ROWTYPE;
  v_price BIGINT;
  v_pack INTEGER;
BEGIN
  IF p_potion_type NOT IN ('health', 'mana') THEN
    RAISE EXCEPTION 'Invalid potion type';
  END IF;

  v_price := potion_pack_price(p_potion_type);
  v_pack := potion_pack_size();

  SELECT * INTO v_player FROM players WHERE id = p_player_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Player not found'; END IF;

  IF v_player.gold < v_price THEN
    RAISE EXCEPTION 'Not enough Gold. Need % gold.', v_price;
  END IF;

  IF p_potion_type = 'health' THEN
    UPDATE players SET gold = gold - v_price, health_potion = health_potion + v_pack
    WHERE id = p_player_id;
  ELSE
    UPDATE players SET gold = gold - v_price, mana_potion = mana_potion + v_pack
    WHERE id = p_player_id;
  END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id;

  RETURN jsonb_build_object(
    'success', TRUE,
    'potion_type', p_potion_type,
    'pack_size', v_pack,
    'gold_spent', v_price,
    'new_gold', v_player.gold,
    'health_potion', v_player.health_potion,
    'mana_potion', v_player.mana_potion
  );
END;
$$;

-- ═══════════════════════════════════════════════════════════════════════════════
-- GRANTS
-- ═══════════════════════════════════════════════════════════════════════════════

GRANT EXECUTE ON FUNCTION start_dungeon(UUID, INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION end_dungeon(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION end_dungeon(UUID, UUID, BOOLEAN) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_dungeon_status(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION sync_dungeon_session_progress(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION sync_dungeon_progress(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION calc_dungeon_rewards(INTEGER, INTEGER, BIGINT, BIGINT, BOOLEAN) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION apply_dungeon_sustain(UUID, UUID, INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION buy_potion_pack(UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_player_potion(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION finalize_dungeon_session(UUID, UUID, TEXT, BOOLEAN) TO anon, authenticated;
