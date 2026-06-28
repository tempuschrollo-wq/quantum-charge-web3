-- Quantum Charge — Migration 009: Atomic character creation with appearance
-- Run AFTER 008_character_appearance.sql
-- Extends create_player_with_archetype to persist LPC customization in one transaction.

CREATE OR REPLACE FUNCTION create_player_with_archetype(
  p_wallet_address TEXT,
  p_archetype TEXT,
  p_gender TEXT DEFAULT NULL,
  p_hair_color TEXT DEFAULT NULL,
  p_outfit_color TEXT DEFAULT NULL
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

  IF p_gender IS NOT NULL AND p_gender NOT IN ('male', 'female') THEN
    RAISE EXCEPTION 'Invalid gender: %', p_gender;
  END IF;

  IF p_hair_color IS NOT NULL AND p_hair_color NOT IN (
    'black', 'blonde', 'brown', 'red', 'gray', 'white'
  ) THEN
    RAISE EXCEPTION 'Invalid hair_color: %', p_hair_color;
  END IF;

  IF p_outfit_color IS NOT NULL AND p_outfit_color NOT IN (
    'black', 'blue', 'brown', 'green', 'red', 'purple', 'white', 'gray'
  ) THEN
    RAISE EXCEPTION 'Invalid outfit_color: %', p_outfit_color;
  END IF;

  IF EXISTS (SELECT 1 FROM players WHERE wallet_address = p_wallet_address) THEN
    RAISE EXCEPTION 'Player already exists for wallet';
  END IF;

  INSERT INTO players (
    wallet_address,
    archetype,
    level,
    exp,
    gold,
    quc_balance,
    gender,
    hair_color,
    outfit_color
  )
  VALUES (
    p_wallet_address,
    p_archetype,
    1,
    0,
    100,
    0,
    p_gender,
    p_hair_color,
    p_outfit_color
  )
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

GRANT EXECUTE ON FUNCTION create_player_with_archetype(TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
