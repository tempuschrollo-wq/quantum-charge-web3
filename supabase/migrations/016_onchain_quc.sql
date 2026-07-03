-- Quantum Charge — Migration 016: USDC battle pass + QUC deposit/withdraw ledger
-- Run AFTER 015_dungeon_session_token.sql

-- ─── Battle pass: USDC to shop wallet (not in-game QUC burn) ─────────────────

ALTER TABLE battle_pass_purchases
  ADD COLUMN IF NOT EXISTS usdc_paid NUMERIC(10, 2);

ALTER TABLE battle_pass_purchases
  ADD COLUMN IF NOT EXISTS tx_signature TEXT;

ALTER TABLE battle_pass_purchases
  ADD COLUMN IF NOT EXISTS payer_wallet TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS battle_pass_purchases_tx_signature_key
  ON battle_pass_purchases (tx_signature)
  WHERE tx_signature IS NOT NULL;

ALTER TABLE battle_pass_purchases
  ALTER COLUMN quc_paid DROP NOT NULL;

ALTER TABLE battle_pass_purchases
  DROP CONSTRAINT IF EXISTS battle_pass_purchases_quc_paid_check;

ALTER TABLE battle_pass_purchases
  ADD CONSTRAINT battle_pass_purchases_quc_paid_check
  CHECK (quc_paid IS NULL OR quc_paid > 0);

-- ─── QUC on-chain ledger (deposit + withdraw requests) ───────────────────────

CREATE TABLE IF NOT EXISTS quc_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('deposit', 'withdraw')),
  quc_amount BIGINT NOT NULL CHECK (quc_amount > 0),
  tx_signature TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'completed'
    CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
  wallet_address TEXT NOT NULL,
  quc_usd_price NUMERIC(18, 10),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_quc_ledger_player ON quc_ledger(player_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quc_ledger_pending_withdraw
  ON quc_ledger(player_id) WHERE kind = 'withdraw' AND status = 'pending';

ALTER TABLE quc_ledger ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read quc_ledger" ON quc_ledger;
CREATE POLICY "Allow read quc_ledger" ON quc_ledger FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert quc_ledger" ON quc_ledger;
CREATE POLICY "Allow insert quc_ledger" ON quc_ledger FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update quc_ledger" ON quc_ledger;
CREATE POLICY "Allow update quc_ledger" ON quc_ledger FOR UPDATE USING (true);

-- ─── Battle pass purchase via USDC ───────────────────────────────────────────

DROP FUNCTION IF EXISTS purchase_battle_pass(UUID, BIGINT);

CREATE OR REPLACE FUNCTION purchase_battle_pass(
  p_player_id UUID,
  p_usdc_amount NUMERIC DEFAULT 10,
  p_tx_signature TEXT DEFAULT NULL,
  p_payer_wallet TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_owned BOOLEAN;
BEGIN
  IF p_usdc_amount IS NULL OR p_usdc_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid USDC amount';
  END IF;

  IF p_tx_signature IS NULL OR length(trim(p_tx_signature)) = 0 THEN
    RAISE EXCEPTION 'USDC payment signature required';
  END IF;

  IF p_payer_wallet IS NULL OR length(trim(p_payer_wallet)) = 0 THEN
    RAISE EXCEPTION 'Payer wallet required';
  END IF;

  IF EXISTS (SELECT 1 FROM battle_pass_purchases WHERE tx_signature = trim(p_tx_signature)) THEN
    RAISE EXCEPTION 'Payment already recorded';
  END IF;

  SELECT battle_pass_owned INTO v_owned
  FROM players WHERE id = p_player_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF v_owned THEN
    RAISE EXCEPTION 'Battle pass already owned';
  END IF;

  UPDATE players SET battle_pass_owned = TRUE WHERE id = p_player_id;

  INSERT INTO battle_pass_purchases (player_id, usdc_paid, tx_signature, payer_wallet)
  VALUES (p_player_id, p_usdc_amount, trim(p_tx_signature), trim(p_payer_wallet));

  RETURN jsonb_build_object(
    'success', TRUE,
    'battle_pass_owned', TRUE,
    'hero_skin', 'julio',
    'usdc_paid', p_usdc_amount
  );
END;
$$;

-- ─── Confirm QUC deposit (after client verifies on-chain transfer) ───────────

CREATE OR REPLACE FUNCTION confirm_quc_deposit(
  p_player_id UUID,
  p_wallet_address TEXT,
  p_tx_signature TEXT,
  p_quc_amount BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_player players%ROWTYPE;
  v_new_balance BIGINT;
BEGIN
  IF p_quc_amount IS NULL OR p_quc_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid deposit amount';
  END IF;

  IF p_tx_signature IS NULL OR length(trim(p_tx_signature)) = 0 THEN
    RAISE EXCEPTION 'Transaction signature required';
  END IF;

  IF EXISTS (SELECT 1 FROM quc_ledger WHERE tx_signature = trim(p_tx_signature)) THEN
    RAISE EXCEPTION 'Deposit already credited';
  END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Player not found'; END IF;

  IF lower(trim(v_player.wallet_address)) <> lower(trim(p_wallet_address)) THEN
    RAISE EXCEPTION 'Wallet does not match player';
  END IF;

  UPDATE players SET quc_balance = quc_balance + p_quc_amount WHERE id = p_player_id
  RETURNING quc_balance INTO v_new_balance;

  INSERT INTO quc_ledger (
    player_id, kind, quc_amount, tx_signature, status, wallet_address, completed_at
  ) VALUES (
    p_player_id, 'deposit', p_quc_amount, trim(p_tx_signature), 'completed',
    trim(p_wallet_address), NOW()
  );

  RETURN jsonb_build_object(
    'success', TRUE,
    'quc_amount', p_quc_amount,
    'new_quc_balance', v_new_balance,
    'tx_signature', trim(p_tx_signature)
  );
END;
$$;

-- ─── Request QUC withdraw (treasury sends manually / auto later) ─────────────

CREATE OR REPLACE FUNCTION request_quc_withdraw(
  p_player_id UUID,
  p_quc_amount BIGINT,
  p_quc_usd_price NUMERIC DEFAULT 0.01
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_player players%ROWTYPE;
  v_min_quc BIGINT;
  v_pending INTEGER;
  v_new_balance BIGINT;
  v_ledger_id UUID;
BEGIN
  IF p_quc_amount IS NULL OR p_quc_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid withdraw amount';
  END IF;

  v_min_quc := CEIL(20.0 / GREATEST(p_quc_usd_price, 0.0000001))::BIGINT;

  IF p_quc_amount < v_min_quc THEN
    RAISE EXCEPTION 'Minimum withdraw is % $QUC (~$20 USD)', v_min_quc;
  END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Player not found'; END IF;

  IF v_player.quc_balance < p_quc_amount THEN
    RAISE EXCEPTION 'Insufficient $QUC balance';
  END IF;

  SELECT COUNT(*)::INTEGER INTO v_pending
  FROM quc_ledger
  WHERE player_id = p_player_id AND kind = 'withdraw' AND status = 'pending';

  IF v_pending > 0 THEN
    RAISE EXCEPTION 'You already have a pending withdrawal';
  END IF;

  UPDATE players SET quc_balance = quc_balance - p_quc_amount WHERE id = p_player_id
  RETURNING quc_balance INTO v_new_balance;

  INSERT INTO quc_ledger (
    player_id, kind, quc_amount, status, wallet_address, quc_usd_price
  ) VALUES (
    p_player_id, 'withdraw', p_quc_amount, 'pending', v_player.wallet_address, p_quc_usd_price
  )
  RETURNING id INTO v_ledger_id;

  RETURN jsonb_build_object(
    'success', TRUE,
    'ledger_id', v_ledger_id,
    'quc_amount', p_quc_amount,
    'new_quc_balance', v_new_balance,
    'status', 'pending',
    'message', 'Withdrawal queued. $QUC will be sent to your wallet shortly.'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION purchase_battle_pass(UUID, NUMERIC, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION confirm_quc_deposit(UUID, TEXT, TEXT, BIGINT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION request_quc_withdraw(UUID, BIGINT, NUMERIC) TO anon, authenticated;
