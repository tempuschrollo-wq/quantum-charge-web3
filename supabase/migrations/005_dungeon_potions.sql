-- Quantum Charge — Migration 005: Fixed 20-mob dungeons, 5min cap, Potion Shop
-- Run AFTER 004_dungeon_system.sql

-- ─── Players: potion packs (each unit = 1 auto-use charge) ───────────────────
ALTER TABLE players
  ADD COLUMN IF NOT EXISTS health_potion INTEGER NOT NULL DEFAULT 0;

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS mana_potion INTEGER NOT NULL DEFAULT 0;

-- ─── dungeon_sessions: sustain tracking + timeout status ─────────────────────
ALTER TABLE dungeon_sessions
  ADD COLUMN IF NOT EXISTS health_potions_used INTEGER NOT NULL DEFAULT 0;

ALTER TABLE dungeon_sessions
  ADD COLUMN IF NOT EXISTS mana_potions_used INTEGER NOT NULL DEFAULT 0;

ALTER TABLE dungeon_sessions
  ADD COLUMN IF NOT EXISTS session_hp INTEGER NOT NULL DEFAULT 100;

ALTER TABLE dungeon_sessions
  ADD COLUMN IF NOT EXISTS session_mana INTEGER NOT NULL DEFAULT 100;

ALTER TABLE dungeon_sessions DROP CONSTRAINT IF EXISTS dungeon_sessions_status_check;
ALTER TABLE dungeon_sessions
  ADD CONSTRAINT dungeon_sessions_status_check
  CHECK (status IN ('ongoing', 'completed', 'abandoned', 'timeout'));

-- ─── Fixed dungeon constants ─────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION dungeon_mobs_required(p_dungeon_level INTEGER)
RETURNS INTEGER LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  -- Fixed 20 mobs per dungeon (all levels)
  RETURN 20;
END;
$$;

CREATE OR REPLACE FUNCTION dungeon_max_duration_seconds()
RETURNS INTEGER LANGUAGE sql IMMUTABLE AS $$
  SELECT 300; -- 5 minutes
$$;

-- 20 mobs in 5 min → 1 mob every 15 seconds while idling
CREATE OR REPLACE FUNCTION dungeon_mob_spawn_seconds(p_dungeon_level INTEGER)
RETURNS INTEGER LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  RETURN 15;
END;
$$;

-- Potion shop prices (Gold) — expensive to encourage gear upgrades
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

-- ─── Auto-use potions during mob kill (server-side sustain) ──────────────────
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

  -- Mob hit scales with dungeon level
  v_dmg := 5 + p_dungeon_level * 2 + floor(random() * 4)::INTEGER;
  v_mana_cost := 3 + p_dungeon_level + floor(random() * 3)::INTEGER;

  v_hp := GREATEST(0, v_hp - v_dmg);
  v_mana := GREATEST(0, v_mana - v_mana_cost);

  -- Auto-use health potion when HP low
  IF v_hp <= 30 AND v_player_health > 0 THEN
    v_player_health := v_player_health - 1;
    v_hp := 100;
    UPDATE dungeon_sessions SET
      health_potions_used = health_potions_used + 1,
      session_hp = v_hp
    WHERE id = p_session_id;
    UPDATE players SET health_potion = v_player_health WHERE id = p_player_id;
  ELSE
    UPDATE dungeon_sessions SET session_hp = v_hp WHERE id = p_session_id;
  END IF;

  -- Auto-use mana potion when mana low
  IF v_mana <= 25 AND v_player_mana > 0 THEN
    v_player_mana := v_player_mana - 1;
    v_mana := 100;
    UPDATE dungeon_sessions SET
      mana_potions_used = mana_potions_used + 1,
      session_mana = v_mana
    WHERE id = p_session_id;
    UPDATE players SET mana_potion = v_player_mana WHERE id = p_player_id;
  ELSE
    UPDATE dungeon_sessions SET session_mana = v_mana WHERE id = p_session_id;
  END IF;
END;
$$;

-- ─── Sync idle kills (updated: 20 mob cap, 5min cap, potions) ────────────────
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

  -- Time's up — no more mob spawns (finalize handled by get_dungeon_status)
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

    PERFORM apply_dungeon_sustain(v_session.player_id, p_session_id, v_session.dungeon_level);
  END LOOP;

  UPDATE dungeon_sessions SET last_tick_at = NOW() WHERE id = p_session_id;
END;
$$;

-- ─── Internal finalize (shared by end_dungeon + timeout) ─────────────────────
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
    'health_potions_used', v_session.health_potions_used,
    'mana_potions_used', v_session.mana_potions_used,
    'new_gold', v_player.gold + v_session.gold_earned,
    'new_quc_balance', v_player.quc_balance + v_quc,
    'new_exp', v_player.exp + v_session.exp_earned,
    'new_health_potion', v_player.health_potion,
    'new_mana_potion', v_player.mana_potion,
    'cooldown_ends_at', NOW() + dungeon_cooldown_interval(),
    'highest_cleared', COALESCE(v_highest, 0),
    'total_clears', COALESCE(v_total, 0),
    'log_id', v_log_id
  );
END;
$$;

-- ─── end_dungeon (player completes, abandons, or timeout via status) ─────────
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

  IF p_completed AND v_session.total_mobs_killed >= v_session.mobs_required THEN
    v_status := 'completed';
    v_grant_quc := TRUE;
  ELSIF NOT p_completed THEN
    v_status := 'abandoned';
    v_grant_quc := FALSE;
  ELSE
    -- Completed requested but not enough mobs → treat as abandon
    v_status := 'abandoned';
    v_grant_quc := FALSE;
  END IF;

  RETURN finalize_dungeon_session(p_session_id, p_player_id, v_status, v_grant_quc);
END;
$$;

-- ─── get_dungeon_status (auto-timeout after 5 min) ─────────────────────────────
CREATE OR REPLACE FUNCTION get_dungeon_status(p_player_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session dungeon_sessions%ROWTYPE;
  v_cooldown_ends TIMESTAMPTZ;
  v_on_cooldown BOOLEAN;
  v_dungeons JSONB;
  v_stats JSONB;
  v_potions JSONB;
  v_seconds_remaining INTEGER;
  v_elapsed INTEGER;
  v_time_remaining INTEGER;
  v_finalize JSONB;
BEGIN
  v_on_cooldown := is_player_on_dungeon_cooldown(p_player_id);
  v_cooldown_ends := get_dungeon_cooldown_ends_at(p_player_id);
  v_seconds_remaining := CASE
    WHEN v_cooldown_ends IS NULL THEN 0
    ELSE GREATEST(0, EXTRACT(EPOCH FROM (v_cooldown_ends - NOW()))::INTEGER)
  END;

  SELECT * INTO v_session FROM dungeon_sessions
  WHERE player_id = p_player_id AND status = 'ongoing' LIMIT 1;

  IF v_session.id IS NOT NULL THEN
    PERFORM sync_dungeon_session_progress(v_session.id);
    SELECT * INTO v_session FROM dungeon_sessions WHERE id = v_session.id;

    v_elapsed := EXTRACT(EPOCH FROM (NOW() - v_session.started_at))::INTEGER;
    v_time_remaining := GREATEST(0, dungeon_max_duration_seconds() - v_elapsed);

    -- Auto-end on timeout: keep gold/exp, no $QUC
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

  RETURN jsonb_build_object(
    'on_cooldown', is_player_on_dungeon_cooldown(p_player_id),
    'cooldown_ends_at', get_dungeon_cooldown_ends_at(p_player_id),
    'cooldown_seconds_remaining', CASE
      WHEN get_dungeon_cooldown_ends_at(p_player_id) IS NULL THEN 0
      ELSE GREATEST(0, EXTRACT(EPOCH FROM (
        get_dungeon_cooldown_ends_at(p_player_id) - NOW()
      ))::INTEGER)
    END,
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

-- ─── start_dungeon (unchanged logic, fixed 20 mobs) ──────────────────────────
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
    RAISE EXCEPTION 'Dungeon cooldown active';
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
    'gear_level_at_start', v_min_gear
  );
END;
$$;

-- ─── Potion Shop RPCs ────────────────────────────────────────────────────────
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
    UPDATE players SET
      gold = gold - v_price,
      health_potion = health_potion + v_pack
    WHERE id = p_player_id;
  ELSE
    UPDATE players SET
      gold = gold - v_price,
      mana_potion = mana_potion + v_pack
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

-- Update get_available_dungeons metadata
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

  FOR v_dungeon IN 1..5 LOOP
    v_required := get_min_gear_for_dungeon(v_dungeon);

    CASE v_dungeon
      WHEN 1 THEN v_name := 'Crystal Cavern'; v_diff := 'Easy';
        v_quc_min := 50; v_quc_max := 100;
      WHEN 2 THEN v_name := 'Shadow Depths'; v_diff := 'Medium';
        v_quc_min := 120; v_quc_max := 200;
      WHEN 3 THEN v_name := 'Quantum Rift'; v_diff := 'Hard';
        v_quc_min := 300; v_quc_max := 500;
      WHEN 4 THEN v_name := 'Void Sanctum'; v_diff := 'Very Hard';
        v_quc_min := 600; v_quc_max := 900;
      WHEN 5 THEN v_name := 'Abyss Core'; v_diff := 'Extreme';
        v_quc_min := 1000; v_quc_max := 1500;
    END CASE;

    v_result := v_result || jsonb_build_array(jsonb_build_object(
      'dungeon_level', v_dungeon,
      'name', v_name,
      'difficulty', v_diff,
      'min_gear_level', v_required,
      'player_min_gear', v_min_gear,
      'is_unlocked', v_min_gear >= v_required,
      'quc_clear_min', v_quc_min,
      'quc_clear_max', v_quc_max,
      'mobs_required', dungeon_mobs_required(v_dungeon),
      'mob_spawn_seconds', dungeon_mob_spawn_seconds(v_dungeon),
      'max_duration_seconds', dungeon_max_duration_seconds()
    ));
  END LOOP;

  RETURN v_result;
END;
$$;

-- Grants
GRANT EXECUTE ON FUNCTION get_player_potion(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION buy_potion_pack(UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION finalize_dungeon_session(UUID, UUID, TEXT, BOOLEAN) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION apply_dungeon_sustain(UUID, UUID, INTEGER) TO anon, authenticated;
