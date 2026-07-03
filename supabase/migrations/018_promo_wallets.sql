-- Quantum Charge — Migration 018: Promo / ad influencer wallets
-- Run AFTER 017_player_progress_sync.sql
--
-- Add wallets for ads:
--   INSERT INTO promo_wallets (wallet_address, note)
--   VALUES ('YourPhantomWalletHere', 'TikTok ad demo');

CREATE TABLE IF NOT EXISTS promo_wallets (
  wallet_address TEXT PRIMARY KEY,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE promo_wallets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read promo_wallets" ON promo_wallets;
CREATE POLICY "Allow read promo_wallets" ON promo_wallets FOR SELECT USING (true);

CREATE OR REPLACE FUNCTION is_promo_wallet(p_wallet TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM promo_wallets
    WHERE lower(trim(wallet_address)) = lower(trim(p_wallet))
  );
$$;

CREATE OR REPLACE FUNCTION sync_promo_wallet_perks(p_player_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_wallet TEXT;
  v_archetype TEXT;
  v_promo BOOLEAN;
BEGIN
  SELECT wallet_address, archetype
  INTO v_wallet, v_archetype
  FROM players WHERE id = p_player_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  v_promo := is_promo_wallet(v_wallet);
  IF NOT v_promo THEN
    RETURN jsonb_build_object('success', TRUE, 'promo', FALSE);
  END IF;

  UPDATE players SET battle_pass_owned = TRUE WHERE id = p_player_id;

  UPDATE player_gears
  SET gear_level = 10, updated_at = NOW()
  WHERE player_id = p_player_id;

  RETURN jsonb_build_object(
    'success', TRUE,
    'promo', TRUE,
    'gear_level', 10,
    'battle_pass_owned', TRUE
  );
END;
$$;

GRANT EXECUTE ON FUNCTION is_promo_wallet(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION sync_promo_wallet_perks(UUID) TO anon, authenticated;
