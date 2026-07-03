-- Quantum Charge — Migration 019: Promo wallet tiers (full vs starter)
-- Run AFTER 018_promo_wallets.sql

ALTER TABLE promo_wallets
  ADD COLUMN IF NOT EXISTS tier TEXT NOT NULL DEFAULT 'full'
    CHECK (tier IN ('full', 'starter'));

CREATE OR REPLACE FUNCTION sync_promo_wallet_perks(p_player_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_wallet TEXT;
  v_tier TEXT;
  v_gear_level INTEGER;
BEGIN
  SELECT wallet_address INTO v_wallet
  FROM players WHERE id = p_player_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  SELECT tier INTO v_tier
  FROM promo_wallets
  WHERE lower(trim(wallet_address)) = lower(trim(v_wallet));

  IF v_tier IS NULL THEN
    RETURN jsonb_build_object('success', TRUE, 'promo', FALSE);
  END IF;

  v_gear_level := CASE v_tier WHEN 'starter' THEN 5 ELSE 10 END;

  UPDATE players SET battle_pass_owned = TRUE WHERE id = p_player_id;

  UPDATE player_gears
  SET gear_level = v_gear_level, updated_at = NOW()
  WHERE player_id = p_player_id;

  RETURN jsonb_build_object(
    'success', TRUE,
    'promo', TRUE,
    'tier', v_tier,
    'gear_level', v_gear_level,
    'battle_pass_owned', TRUE
  );
END;
$$;

INSERT INTO promo_wallets (wallet_address, note, tier) VALUES
  ('8dSbJ2Xx5j6yfuYXqyaSsXss7ZAnMT5MTi3Keq8ALXVH', 'Ad demo — full unlock', 'full'),
  ('9sYxpknJuyoHLXDTG5U2BxZTP4PQEEXjWUiKM4s1u9Xa', 'Shop wallet — full unlock', 'full'),
  ('CEcoT2vURsZm77owY94PeFo3CfJFoD68h372wzfZvJKG', 'Ad demo — starter (1 hero/archetype)', 'starter')
ON CONFLICT (wallet_address) DO UPDATE SET
  note = EXCLUDED.note,
  tier = EXCLUDED.tier;
