-- Quantum Charge — Migration 008: Character appearance (LPC cosmetics)
-- Run AFTER 007_dungeon_system.sql

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS gender TEXT
    CHECK (gender IS NULL OR gender IN ('male', 'female'));

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS hair_color TEXT
    CHECK (hair_color IS NULL OR hair_color IN (
      'black', 'blonde', 'brown', 'red', 'gray', 'white'
    ));

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS outfit_color TEXT
    CHECK (outfit_color IS NULL OR outfit_color IN (
      'black', 'blue', 'brown', 'green', 'red', 'purple', 'white', 'gray'
    ));

COMMENT ON COLUMN players.gender IS 'LPC body sprite — male or female';
COMMENT ON COLUMN players.hair_color IS 'LPC hair palette id';
COMMENT ON COLUMN players.outfit_color IS 'LPC outfit/legs palette id';
