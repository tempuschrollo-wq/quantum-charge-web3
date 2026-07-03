-- Quantum Charge — Fix 011 (run if 011 full script failed / hero_skin_payments missing)
-- Run PART A first, verify table exists, then PART B.

-- ═══ PART A — table only (fixes migration 012 dependency) ═══
CREATE TABLE IF NOT EXISTS hero_skin_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  hero_skin TEXT NOT NULL,
  amount_usdc NUMERIC(10, 2) NOT NULL CHECK (amount_usdc > 0),
  tx_signature TEXT NOT NULL UNIQUE,
  payer_wallet TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hero_skin_payments_player ON hero_skin_payments(player_id);

ALTER TABLE hero_skin_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read hero_skin_payments" ON hero_skin_payments;
CREATE POLICY "Allow read hero_skin_payments" ON hero_skin_payments FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow insert hero_skin_payments" ON hero_skin_payments;
CREATE POLICY "Allow insert hero_skin_payments" ON hero_skin_payments FOR INSERT WITH CHECK (true);

-- Verify: SELECT to_regclass('public.hero_skin_payments') IS NOT NULL;  → must be true

-- ═══ PART B — purchase_hero_skin (USDC + QUC) ═══
-- Run in a NEW query after PART A succeeds.

DROP FUNCTION IF EXISTS purchase_hero_skin(UUID, TEXT, BIGINT);

CREATE OR REPLACE FUNCTION purchase_hero_skin(
  p_player_id UUID,
  p_hero_skin TEXT,
  p_burn_amount BIGINT,
  p_usdc_amount NUMERIC DEFAULT 0,
  p_tx_signature TEXT DEFAULT NULL,
  p_payer_wallet TEXT DEFAULT NULL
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

  IF p_burn_amount < 0 OR p_usdc_amount < 0 THEN
    RAISE EXCEPTION 'Invalid payment amount';
  END IF;

  IF p_usdc_amount > 0 THEN
    IF p_tx_signature IS NULL OR length(trim(p_tx_signature)) = 0 THEN
      RAISE EXCEPTION 'USDC payment signature required';
    END IF;
    IF p_payer_wallet IS NULL OR length(trim(p_payer_wallet)) = 0 THEN
      RAISE EXCEPTION 'Payer wallet required';
    END IF;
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
  SET hero_skin = p_hero_skin, quc_balance = quc_balance - p_burn_amount
  WHERE id = p_player_id;

  IF p_burn_amount > 0 THEN
    INSERT INTO token_burns (player_id, amount_burned, burn_type, archetype, gear_level)
    VALUES (p_player_id, p_burn_amount, 'hero_skin', NULL, NULL);
  END IF;

  IF p_usdc_amount > 0 THEN
    INSERT INTO hero_skin_payments (player_id, hero_skin, amount_usdc, tx_signature, payer_wallet)
    VALUES (p_player_id, p_hero_skin, p_usdc_amount, trim(p_tx_signature), trim(p_payer_wallet));
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'hero_skin', p_hero_skin,
    'quc_balance', v_balance - p_burn_amount
  );
END;
$$;

GRANT EXECUTE ON FUNCTION purchase_hero_skin(UUID, TEXT, BIGINT, NUMERIC, TEXT, TEXT) TO anon, authenticated;
