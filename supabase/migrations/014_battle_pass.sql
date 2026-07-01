-- Quantum Charge — Migration 014: Premium Battle Pass ($10 QUC)
-- Run AFTER 013_spd_session_status.sql

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS battle_pass_owned BOOLEAN NOT NULL DEFAULT FALSE;

-- Extend burn types for battle pass purchase
ALTER TABLE token_burns
  DROP CONSTRAINT IF EXISTS token_burns_burn_type_check;

ALTER TABLE token_burns
  ADD CONSTRAINT token_burns_burn_type_check
  CHECK (burn_type IN ('upgrade_gear', 'change_archetype', 'hero_skin', 'battle_pass'));

CREATE TABLE IF NOT EXISTS battle_pass_purchases (
  player_id UUID PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  quc_paid BIGINT NOT NULL CHECK (quc_paid > 0),
  purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_battle_pass_purchases_player ON battle_pass_purchases(player_id);

ALTER TABLE battle_pass_purchases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read battle_pass_purchases" ON battle_pass_purchases;
CREATE POLICY "Allow read battle_pass_purchases" ON battle_pass_purchases FOR SELECT USING (true);

-- Per-player max energy: 10 base, 20 with battle pass
CREATE OR REPLACE FUNCTION player_max_energy(p_player_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_owned BOOLEAN;
BEGIN
  SELECT COALESCE(battle_pass_owned, FALSE) INTO v_owned
  FROM players WHERE id = p_player_id;

  IF NOT FOUND THEN
    RETURN 10;
  END IF;

  RETURN CASE WHEN v_owned THEN 20 ELSE 10 END;
END;
$$;

-- Update grant_energy_from_exp to respect battle pass cap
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
  v_max INTEGER;
BEGIN
  IF p_exp_gained <= 0 THEN RETURN 0; END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id FOR UPDATE;
  IF NOT FOUND THEN RETURN 0; END IF;

  v_max := player_max_energy(p_player_id);
  v_buffer := v_player.exp_energy_buffer + p_exp_gained;

  IF v_player.energy >= v_max THEN
    UPDATE players SET exp_energy_buffer = v_buffer WHERE id = p_player_id;
    RETURN 0;
  END IF;

  v_points := FLOOR(v_buffer / exp_per_energy_point());
  v_buffer := v_buffer % exp_per_energy_point();

  v_new_energy := LEAST(v_max, v_player.energy + v_points);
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

-- Update energy status JSON to use per-player cap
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
  v_max INTEGER;
BEGIN
  SELECT * INTO v_player FROM players WHERE id = p_player_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', FALSE, 'error', 'Player not found');
  END IF;

  v_max := player_max_energy(p_player_id);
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
    'max_energy', v_max,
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

-- One-time battle pass purchase (1000 QUC = $10)
CREATE OR REPLACE FUNCTION purchase_battle_pass(
  p_player_id UUID,
  p_quc_cost BIGINT DEFAULT 1000
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_balance BIGINT;
  v_owned BOOLEAN;
BEGIN
  IF p_quc_cost <= 0 THEN
    RAISE EXCEPTION 'Invalid battle pass cost';
  END IF;

  SELECT quc_balance, battle_pass_owned INTO v_balance, v_owned
  FROM players WHERE id = p_player_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF v_owned THEN
    RAISE EXCEPTION 'Battle pass already owned';
  END IF;

  IF v_balance < p_quc_cost THEN
    RAISE EXCEPTION 'Insufficient $QUC balance. Need % but have %.', p_quc_cost, v_balance;
  END IF;

  UPDATE players
  SET
    battle_pass_owned = TRUE,
    quc_balance = quc_balance - p_quc_cost
  WHERE id = p_player_id;

  INSERT INTO token_burns (player_id, amount_burned, burn_type, archetype, gear_level)
  VALUES (p_player_id, p_quc_cost, 'battle_pass', NULL, NULL);

  INSERT INTO battle_pass_purchases (player_id, quc_paid)
  VALUES (p_player_id, p_quc_cost);

  RETURN jsonb_build_object(
    'success', TRUE,
    'battle_pass_owned', TRUE,
    'quc_balance', v_balance - p_quc_cost,
    'hero_skin', 'julio'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION purchase_battle_pass(UUID, BIGINT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION player_max_energy(UUID) TO anon, authenticated;
