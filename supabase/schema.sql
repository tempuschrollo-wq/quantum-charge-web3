-- Quantum Charge — Supabase Schema (Phase 1)
-- Run this in Supabase SQL Editor

-- Players
CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address TEXT UNIQUE NOT NULL,
  username TEXT,
  level INTEGER NOT NULL DEFAULT 1,
  exp BIGINT NOT NULL DEFAULT 0,
  gold BIGINT NOT NULL DEFAULT 100,
  quc_balance BIGINT NOT NULL DEFAULT 0,
  archetype TEXT CHECK (archetype IS NULL OR archetype IN (
    'fighter', 'archer', 'mage',
    'assassin', 'naturalist', 'guardian', 'poker'
  )),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Player Gears (4 slots)
CREATE TABLE IF NOT EXISTS player_gears (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  slot TEXT NOT NULL CHECK (slot IN ('weapon', 'helmet', 'armor', 'boots')),
  gear_level INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(player_id, slot)
);

-- Token Burns (transparency + anti-cheat audit)
CREATE TABLE IF NOT EXISTS token_burns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  amount_burned BIGINT NOT NULL,
  burn_type TEXT NOT NULL DEFAULT 'upgrade_gear'
    CHECK (burn_type IN ('upgrade_gear', 'change_archetype')),
  gear_slot TEXT CHECK (gear_slot IN ('weapon', 'helmet', 'armor', 'boots')),
  gear_level INTEGER,
  archetype TEXT,
  burned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Dungeon Progress
CREATE TABLE IF NOT EXISTS dungeon_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE UNIQUE,
  dungeon_level INTEGER NOT NULL DEFAULT 1,
  highest_cleared INTEGER NOT NULL DEFAULT 0,
  total_clears INTEGER NOT NULL DEFAULT 0
);

-- Dungeon Logs (anti-cheat + analytics)
CREATE TABLE IF NOT EXISTS dungeon_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  dungeon_level INTEGER NOT NULL,
  cleared BOOLEAN NOT NULL DEFAULT FALSE,
  gold_reward BIGINT NOT NULL DEFAULT 0,
  quc_reward BIGINT NOT NULL DEFAULT 0,
  gear_level_at_play INTEGER,
  played_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_players_wallet ON players(wallet_address);
CREATE INDEX IF NOT EXISTS idx_token_burns_player ON token_burns(player_id);
CREATE INDEX IF NOT EXISTS idx_dungeon_logs_player ON dungeon_logs(player_id);

-- RLS (enable after setting up service role for server functions)
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_gears ENABLE ROW LEVEL SECURITY;
ALTER TABLE token_burns ENABLE ROW LEVEL SECURITY;
ALTER TABLE dungeon_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE dungeon_logs ENABLE ROW LEVEL SECURITY;

-- Permissive policies for Phase 1 dev (tighten in production with wallet signature auth)
CREATE POLICY "Allow read players" ON players FOR SELECT USING (true);
CREATE POLICY "Allow insert players" ON players FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update players" ON players FOR UPDATE USING (true);

CREATE POLICY "Allow read gears" ON player_gears FOR SELECT USING (true);
CREATE POLICY "Allow insert gears" ON player_gears FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update gears" ON player_gears FOR UPDATE USING (true);

CREATE POLICY "Allow read burns" ON token_burns FOR SELECT USING (true);
CREATE POLICY "Allow insert burns" ON token_burns FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow read dungeon_progress" ON dungeon_progress FOR SELECT USING (true);
CREATE POLICY "Allow insert dungeon_progress" ON dungeon_progress FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update dungeon_progress" ON dungeon_progress FOR UPDATE USING (true);

CREATE POLICY "Allow read dungeon_logs" ON dungeon_logs FOR SELECT USING (true);
CREATE POLICY "Allow insert dungeon_logs" ON dungeon_logs FOR INSERT WITH CHECK (true);

-- RPC functions: also run:
--   supabase/migrations/002_archetype_integration.sql
--   supabase/migrations/003_dungeon_system.sql
