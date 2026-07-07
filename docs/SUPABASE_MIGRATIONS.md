# Supabase — Migrasi Database (Quantum Charge)

Panduan step-by-step. **Satu file per Run.** Kalau **Success** → lanjut file berikutnya. Kalau **error merah** → stop, jangan lanjut, kirim pesan error.

## Sudah selesai (jangan diulang)

- [x] `player_progress` (cloud save lama — biarkan)
- [x] `supabase/schema.sql`
- [x] `002_archetype_integration.sql`
- [x] `003_dungeon_system.sql`

## Tab SQL Editor

**Untitled query boleh di-close** (ikon X di tab). Query yang sudah di-Run tidak hilang dari database — yang ditutup cuma tab editor.

Tips: rename tab sebelum Run, misalnya `004 dungeon sessions`.

---

## Langkah 5 → 15 (urutan wajib)

| # | File | Isi singkat |
|---|------|-------------|
| 5 | `004_dungeon_system.sql` | Tabel `dungeon_sessions`, `start_dungeon`, `end_dungeon`, polling |
| 6 | `005_dungeon_potions.sql` | Potion shop, 20 mob, cap 5 menit, sustain |
| 7 | `006_energy_system.sql` | Energy, cooldown 30 menit, gate energy |
| 8 | `007_dungeon_system.sql` | Konsolidasi dungeon (versi canonical) |
| 9 | `008_character_appearance.sql` | Gender, hair, outfit, hero skin kolom |
| 10 | `009_character_creation_rpc.sql` | `create_player` dengan appearance |
| 11 | `010_hero_skin.sql` | Premium hero skins |
| 12 | `011_hero_skin_usdc.sql` | Pembayaran USDC hero |
| 13 | `012_spd_dungeon_end.sql` | SPD embed rewards, `end_spd_run`, 10 gates |
| 14 | `013_spd_session_status.sql` | SPD timeout 90 menit (bukan 5 menit idle) |
| 15 | `014_battle_pass.sql` | Battle pass + max energy 20 |
| 16 | `015_dungeon_session_token.sql` | HMAC session token anti-RPC script |
| 17 | `016_onchain_quc.sql` | USDC battle pass, QUC deposit/withdraw ledger |
| 18 | `017_player_progress_sync.sql` | Monster Fields persist, normalize level/exp |
| 19 | `018_promo_wallets.sql` | Promo/ad wallets — battle pass + gear Lv10 |
| 20 | `019_promo_wallet_tiers.sql` | Promo tiers full/starter + seed ad wallets |
| 21 | `020_leaderboard.sql` | Season leaderboard (Battle Pass entry) |
| 22 | `021_leaderboard_season1_dates.sql` | Season 1 end date |
| 23 | `022_leaderboard_top10_2m.sql` | Top 10 prizes · 2M $QUC pool (superseded by 023) |
| 24 | `023_leaderboard_top20_10m.sql` | **Top 20 prizes · 10M $QUC pool (5M per track)** |
| 25 | `024_leaderboard_season1_extend_aug17.sql` | **Season 1 extended to 17 Aug 2026** |

### Cara run (sama setiap langkah)

1. Buka file di repo: `supabase/migrations/00X_....sql`
2. Select all → Copy
3. Supabase → SQL Editor → **New query**
4. Paste → **Run** (Ctrl+Enter)
5. Tunggu **Success** → lanjut nomor berikutnya

---

## Verifikasi per checkpoint

### Setelah 004

```sql
SELECT to_regclass('public.dungeon_sessions') IS NOT NULL AS has_dungeon_sessions;
```

Harus: `true`

### Setelah 005

```sql
SELECT column_name FROM information_schema.columns
WHERE table_name = 'players' AND column_name IN ('health_potion', 'mana_potion');
```

Harus: 2 baris

### Setelah 006

```sql
SELECT routine_name FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN ('get_player_energy_status', 'spend_dungeon_energy')
ORDER BY 1;
```

### Setelah 007

```sql
SELECT routine_name FROM information_schema.routines
WHERE routine_schema = 'public' AND routine_name = 'get_dungeon_status';
```

Harus: 1 baris

### Setelah 008

```sql
SELECT column_name FROM information_schema.columns
WHERE table_name = 'players'
  AND column_name IN ('gender', 'hair_color', 'outfit_color', 'hero_skin');
```

Harus: 4 baris

### Setelah 010

```sql
SELECT to_regclass('public.hero_skin_payments') IS NOT NULL AS has_hero_payments;
```

### Setelah 012

```sql
SELECT routine_name FROM information_schema.routines
WHERE routine_schema = 'public' AND routine_name = 'end_spd_run';
```

*(Signature lama — akan diganti di 015)*

### Setelah 014

```sql
SELECT column_name FROM information_schema.columns
WHERE table_name = 'players' AND column_name = 'battle_pass_owned';
```

Harus: 1 baris

### Setelah 015 (final)

```sql
SELECT routine_name, pg_get_function_identity_arguments(p.oid) AS args
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('end_spd_run', 'start_dungeon', 'get_dungeon_status')
ORDER BY 1;
```

`end_spd_run` harus punya argumen `p_session_token` (migration 015).

### Setelah 016

```sql
SELECT routine_name, pg_get_function_identity_arguments(p.oid) AS args
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('purchase_battle_pass', 'confirm_quc_deposit', 'request_quc_withdraw')
ORDER BY 1;
```

Harus 3 baris. Tabel `quc_ledger` harus ada:

```sql
SELECT to_regclass('public.quc_ledger') IS NOT NULL AS has_quc_ledger;
```

### Setelah 017

```sql
SELECT column_name FROM information_schema.columns
WHERE table_name = 'players' AND column_name = 'total_mob_kills';

SELECT routine_name FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN ('apply_monster_field_kill', 'sync_player_level_from_exp')
ORDER BY 1;
```

Harus: kolom `total_mob_kills` + 2 fungsi.

### Setelah 018

```sql
SELECT to_regclass('public.promo_wallets') IS NOT NULL AS has_promo_wallets;

SELECT routine_name FROM information_schema.routines
WHERE routine_schema = 'public' AND routine_name = 'sync_promo_wallet_perks';
```

Tambah wallet iklan:

```sql
INSERT INTO promo_wallets (wallet_address, note)
VALUES ('PhantomWalletAddressHere', 'TikTok ad demo')
ON CONFLICT (wallet_address) DO NOTHING;
```

### Setelah 019

```sql
SELECT wallet_address, tier, note FROM promo_wallets ORDER BY tier, wallet_address;
```

Harus 3 baris (2× `full`, 1× `starter`).

---

## Setelah semua migrasi — HMAC secret (wajib production)

Jalankan **sekali** di SQL Editor (ganti secret-nya):

```sql
ALTER DATABASE postgres SET app.dungeon_hmac_secret = 'GANTI_DENGAN_STRING_RANDOM_PANJANG_MIN_32_KARAKTER';
```

Generate contoh (di terminal): `openssl rand -hex 32`

---

## Cek akhir — semua tabel game

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
ORDER BY table_name;
```

Harus ada (minimal): `players`, `player_gears`, `token_burns`, `dungeon_progress`, `dungeon_logs`, `dungeon_sessions`, `dungeon_potion_usage`, `hero_skin_payments`, `battle_pass_purchases`, `quc_ledger`, plus `player_progress` (lama).

---

## Error umum

| Pesan | Artinya |
|-------|---------|
| `already exists` | File itu sudah pernah di-run — **skip** file itu |
| `does not exist` | Migrasi sebelumnya belum jalan — cek urutan |
| `function ... does not exist` | Run migrasi dependency yang lebih kecil dulu |

---

## `.env` setelah DB siap

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

Project Settings → API di dashboard Supabase.
