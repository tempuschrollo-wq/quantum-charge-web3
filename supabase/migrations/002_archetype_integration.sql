-- Quantum Charge — Migration 002: Archetype + RPC Functions
-- Run AFTER schema.sql if upgrading an existing database

-- ─── Players: add archetype column ───────────────────────────────────────────
ALTER TABLE players
  ADD COLUMN IF NOT EXISTS archetype TEXT
  CHECK (archetype IS NULL OR archetype IN (
    'fighter', 'archer', 'mage',
    'assassin', 'naturalist', 'guardian', 'poker'
  ));

-- ─── Token burns: support archetype change burns ─────────────────────────────
ALTER TABLE token_burns
  ADD COLUMN IF NOT EXISTS archetype TEXT;

ALTER TABLE token_burns
  ALTER COLUMN gear_level DROP NOT NULL;

ALTER TABLE token_burns
  DROP CONSTRAINT IF EXISTS token_burns_burn_type_check;

ALTER TABLE token_burns
  ADD CONSTRAINT token_burns_burn_type_check
  CHECK (burn_type IN ('upgrade_gear', 'change_archetype'));

-- ─── Global burn helper ──────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_global_burn_total()
RETURNS BIGINT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT COALESCE(SUM(amount_burned), 0)::BIGINT FROM token_burns;
$$;

-- ─── Create player with archetype + init gears + dungeon progress ────────────
CREATE OR REPLACE FUNCTION create_player_with_archetype(
  p_wallet_address TEXT,
  p_archetype TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_player players%ROWTYPE;
BEGIN
  IF p_archetype NOT IN ('fighter', 'archer', 'mage') THEN
    RAISE EXCEPTION 'Invalid archetype: %', p_archetype;
  END IF;

  IF EXISTS (SELECT 1 FROM players WHERE wallet_address = p_wallet_address) THEN
    RAISE EXCEPTION 'Player already exists for wallet';
  END IF;

  INSERT INTO players (wallet_address, archetype, level, exp, gold, quc_balance)
  VALUES (p_wallet_address, p_archetype, 1, 0, 100, 0)
  RETURNING * INTO v_player;

  INSERT INTO player_gears (player_id, slot, gear_level) VALUES
    (v_player.id, 'weapon', 1),
    (v_player.id, 'helmet', 1),
    (v_player.id, 'armor', 1),
    (v_player.id, 'boots', 1);

  INSERT INTO dungeon_progress (player_id, dungeon_level, highest_cleared, total_clears)
  VALUES (v_player.id, 1, 0, 0)
  ON CONFLICT (player_id) DO NOTHING;

  RETURN jsonb_build_object(
    'success', true,
    'player_id', v_player.id
  );
END;
$$;

-- ─── Atomic gear upgrade with burn ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION upgrade_gear_with_burn(
  p_player_id UUID,
  p_slot TEXT,
  p_burn_amount BIGINT,
  p_new_level INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_balance BIGINT;
  v_current_level INTEGER;
BEGIN
  IF p_slot NOT IN ('weapon', 'helmet', 'armor', 'boots') THEN
    RAISE EXCEPTION 'Invalid gear slot';
  END IF;

  IF p_burn_amount <= 0 OR p_new_level <= 1 THEN
    RAISE EXCEPTION 'Invalid upgrade parameters';
  END IF;

  SELECT quc_balance INTO v_balance
  FROM players WHERE id = p_player_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF v_balance < p_burn_amount THEN
    RAISE EXCEPTION 'Insufficient $QUC balance';
  END IF;

  SELECT gear_level INTO v_current_level
  FROM player_gears
  WHERE player_id = p_player_id AND slot = p_slot FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Gear slot not found';
  END IF;

  IF p_new_level != v_current_level + 1 THEN
    RAISE EXCEPTION 'Invalid target level';
  END IF;

  UPDATE player_gears
  SET gear_level = p_new_level, updated_at = NOW()
  WHERE player_id = p_player_id AND slot = p_slot;

  UPDATE players
  SET quc_balance = quc_balance - p_burn_amount
  WHERE id = p_player_id;

  INSERT INTO token_burns (player_id, amount_burned, burn_type, gear_slot, gear_level)
  VALUES (p_player_id, p_burn_amount, 'upgrade_gear', p_slot, p_new_level);

  RETURN jsonb_build_object(
    'success', true,
    'new_level', p_new_level,
    'quc_balance', v_balance - p_burn_amount
  );
END;
$$;

-- ─── Atomic archetype change with burn ───────────────────────────────────────
CREATE OR REPLACE FUNCTION change_archetype_with_burn(
  p_player_id UUID,
  p_new_archetype TEXT,
  p_burn_amount BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_balance BIGINT;
  v_current_archetype TEXT;
BEGIN
  IF p_new_archetype NOT IN ('fighter', 'archer', 'mage') THEN
    RAISE EXCEPTION 'Invalid archetype';
  END IF;

  IF p_burn_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid burn amount';
  END IF;

  SELECT quc_balance, archetype INTO v_balance, v_current_archetype
  FROM players WHERE id = p_player_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF v_current_archetype IS NULL THEN
    RAISE EXCEPTION 'Player must select initial archetype first';
  END IF;

  IF v_current_archetype = p_new_archetype THEN
    RAISE EXCEPTION 'Already using this archetype';
  END IF;

  IF v_balance < p_burn_amount THEN
    RAISE EXCEPTION 'Insufficient $QUC balance';
  END IF;

  UPDATE players
  SET archetype = p_new_archetype, quc_balance = quc_balance - p_burn_amount
  WHERE id = p_player_id;

  INSERT INTO token_burns (player_id, amount_burned, burn_type, archetype, gear_level)
  VALUES (p_player_id, p_burn_amount, 'change_archetype', p_new_archetype, NULL);

  RETURN jsonb_build_object(
    'success', true,
    'archetype', p_new_archetype,
    'quc_balance', v_balance - p_burn_amount
  );
END;
$$;

-- Grant execute to anon/authenticated (dev — tighten in production)
GRANT EXECUTE ON FUNCTION get_global_burn_total() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION create_player_with_archetype(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION upgrade_gear_with_burn(UUID, TEXT, BIGINT, INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION change_archetype_with_burn(UUID, TEXT, BIGINT) TO anon, authenticated;
