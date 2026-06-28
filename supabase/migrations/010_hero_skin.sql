-- Quantum Charge — Migration 010: Hero skin (premium portraits)
-- Run AFTER 009_character_creation_rpc.sql

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS hero_skin TEXT;

-- Allow hero_skin burn type
ALTER TABLE token_burns
  DROP CONSTRAINT IF EXISTS token_burns_burn_type_check;

ALTER TABLE token_burns
  ADD CONSTRAINT token_burns_burn_type_check
  CHECK (burn_type IN ('upgrade_gear', 'change_archetype', 'hero_skin'));

-- Set hero skin + burn QUC for premium portrait (at creation or later)
CREATE OR REPLACE FUNCTION purchase_hero_skin(
  p_player_id UUID,
  p_hero_skin TEXT,
  p_burn_amount BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_balance BIGINT;
BEGIN
  IF p_hero_skin IS NULL OR length(trim(p_hero_skin)) = 0 THEN
    RAISE EXCEPTION 'Invalid hero skin';
  END IF;

  IF p_burn_amount < 0 THEN
    RAISE EXCEPTION 'Invalid burn amount';
  END IF;

  SELECT quc_balance INTO v_balance
  FROM players WHERE id = p_player_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF p_burn_amount > 0 AND v_balance < p_burn_amount THEN
    RAISE EXCEPTION 'Insufficient $QUC balance';
  END IF;

  UPDATE players
  SET
    hero_skin = p_hero_skin,
    quc_balance = quc_balance - p_burn_amount
  WHERE id = p_player_id;

  IF p_burn_amount > 0 THEN
    INSERT INTO token_burns (player_id, amount_burned, burn_type, archetype, gear_level)
    VALUES (p_player_id, p_burn_amount, 'hero_skin', NULL, NULL);
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'hero_skin', p_hero_skin,
    'quc_balance', v_balance - p_burn_amount
  );
END;
$$;

GRANT EXECUTE ON FUNCTION purchase_hero_skin(UUID, TEXT, BIGINT) TO anon, authenticated;
