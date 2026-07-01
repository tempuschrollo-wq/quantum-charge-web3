# Quantum Charge Web3

Semi-Idle RPG dengan token **$QUC** di Solana. Gaya visual pixel art klasik (Ragnarok Online / RavenQuest).

## Tech Stack

- React + Vite + TypeScript + Tailwind CSS v4
- Supabase (Database + RPC)
- Solana Wallet Adapter
- Anchor (smart contract — Phase 2)

## Getting Started

```bash
npm install
cp .env.example .env
# Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
npm run dev
```

### Dungeon (Shattered Pixel Dungeon)

Dungeon memakai **game asli** SPD via TeaVM (GPLv3). Build sekali dengan JDK 17+:

```bash
npm run build:spd
```

Lihat `LICENSE-SPD.md` dan `docs/SPD_ADAPTATION.md`.

## Supabase Setup

1. Buat project di [supabase.com](https://supabase.com)
2. Jalankan **`supabase/schema.sql`** di SQL Editor (fresh install)
3. Jika database sudah ada, jalankan migrasi berurutan:
   - `supabase/migrations/002_archetype_integration.sql`
   - `supabase/migrations/003_dungeon_system.sql`
   - `supabase/migrations/005_dungeon_potions.sql`
   - … hingga `013_spd_session_status.sql` (SPD rewards + session polling)
4. Copy URL & anon key ke `.env`

Tanpa Supabase, game berjalan di **Demo Mode** — archetype selection + upgrade lokal.

---

## Archetype System

### Archetypes Tersedia

| Archetype | Weapon | ATK | DEF | INT | AGI |
|-----------|--------|-----|-----|-----|-----|
| Fighter   | Sword  | 15  | 12  | 3   | 6   |
| Archer    | Bow    | 12  | 6   | 5   | 15  |
| Mage      | Staff  | 5   | 6   | 18  | 8   |

**Coming Soon:** Assassin, Naturalist, Guardian, Poker

### Flow Player Baru

1. Connect Solana wallet (Phantom / Solflare)
2. Modal **Choose Your Archetype** muncul
3. Pilih Fighter / Archer / Mage (gratis, pertama kali)
4. RPC `create_player_with_archetype` membuat player + 4 gear slot + dungeon progress

### Ganti Archetype

- Biaya: **500 $QUC** (~$5 USD) — **burn permanen**
- Tercatat di `token_burns` dengan `burn_type = 'change_archetype'`
- UI di Home / Gear page → panel **Archetype**

### Hooks

| Hook | Fungsi |
|------|--------|
| `usePlayerData` | Load player, gear, burn stats dari Supabase |
| `useArchetype` | `selectArchetype()`, `changeArchetype()` |
| `useGear` | `upgradeGear()` via RPC atomik |

---

## Supabase Integration

### Tabel

- `players` — termasuk kolom `archetype`
- `player_gears` — 4 slot per player
- `token_burns` — semua burn (gear upgrade + archetype change)
- `dungeon_progress` — progression dungeon

### RPC Functions (Atomic)

| Function | Deskripsi |
|----------|-----------|
| `create_player_with_archetype` | Buat player baru + init gear |
| `upgrade_gear_with_burn` | Upgrade gear + deduct $QUC + log burn |
| `change_archetype_with_burn` | Ganti archetype + burn $5 |
| `get_global_burn_total` | Total burn global |

### Auth Flow

```
Wallet Connect
    → fetchPlayerByWallet()
        → tidak ada? → Archetype Selection → create_player_with_archetype
        → ada, archetype null? → Archetype Selection (gratis, migration)
        → ada, lengkap? → load gears + burn stats
```

### Gear Upgrade

Upgrade memanggil `upgrade_gear_with_burn` — balance, gear level, dan `token_burns` diupdate dalam satu transaksi database.

---

## Project Structure

```
src/
├── components/
│   ├── archetype/    # ArchetypeSelection, ArchetypePanel
│   ├── gear/
│   ├── layout/
│   └── wallet/
├── hooks/            # usePlayerData, useArchetype, useGear
├── lib/api/          # Supabase API layer
├── pages/
├── stores/           # Zustand sync state
├── types/            # Player, Archetype, Database
└── utils/
```

## Phase Status

- [x] Wallet connection
- [x] Supabase full integration (player, gear, burns)
- [x] Archetype system (3 active + 4 coming soon)
- [x] Gear upgrade dengan burn tercatat di DB
- [x] Global & personal burn stats
- [x] Semi-idle dungeon (sessions, cooldown, server-side kills)
- [ ] Anchor withdraw/deposit

---

## Dungeon System (Semi-Idle v2)

### Rules
- **20 mobs** fixed per run (all dungeon levels)
- **5 minute** time limit — timeout keeps Gold/EXP, no $QUC
- **$QUC** only when clearing all 20 mobs
- **30 min** global cooldown after end/timeout/abandon
- Gear gate: MIN(weapon, helmet, armor, boots)

### Potion Shop (outside dungeon)
- **Health Pack** (20 uses): 800 Gold — auto-use when HP low
- **Mana Pack** (20 uses): 600 Gold — auto-use when mana low
- Sustain handled server-side in `apply_dungeon_sustain`

### RPC (migration 005)
| Function | Purpose |
|----------|---------|
| `start_dungeon` | Begin session |
| `end_dungeon` | Complete / abandon |
| `get_dungeon_status` | Poll progress + auto-timeout |
| `buy_potion_pack` | Purchase 20-pack |
| `get_player_potion` | Current potion counts |

### Hooks
- `useDungeon()` — start, end, poll
- `usePotion()` — buy packs

Lihat `PRD.md` untuk aturan tokenomic lengkap.
