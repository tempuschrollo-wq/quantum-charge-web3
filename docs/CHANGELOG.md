# Quantum Charge — Changelog

## 2026-07-07 — Mobile, payments, dungeon (latest)

### Mobile UI / UX
- **Shell layout** — Sidebar stacks as a horizontal scroll nav on phones (≤900px) instead of stealing 15.5rem width from content.
- **Top bar** — Currency chips scroll horizontally; safe-area padding for notched devices.
- **Nav icons** — Icon-only sidebar on very small screens (≤480px).
- **Character page** — Gear grid 2×2 on mobile; inventory 2 columns.
- **Hero shop / Battle Pass** — Tighter typography; battle pass stacks earlier.
- **Wallet page** — Deposit buttons full-width stack; clearer empty-QUC warning.
- **Leaderboard** — Disabled overlap layout on mobile (banner + tables stack normally).

### Mobile wallet (Phantom)
- **Fixed “Download Phantom” loop** — Removed misleading wallet modal on mobile browsers; shows **Open in Phantom** only.
- **Fixed Phantom deep link** — Added required `?ref=` param so links open the in-app browser instead of the app store.
- **Mobile banner** — “Connect on mobile” banner with setup instructions above game content.
- **Phantom detection** — Waits for `window.solana` injection inside Phantom’s browser.

### Payments & RPC
- **RPC 403 fix** — Auto-failover across public Solana endpoints when primary RPC is blocked.
- **Player-facing errors** — No more dev-only “add VITE_SOLANA_RPC_URL” text in-game.
- **Helius setup guide** — `docs/HELIUS_RPC_SETUP.md` with step-by-step API key instructions.
- **Token-2022 balance** — Improved $QUC detection in Phantom (Pump.fun tokens).
- **Battle Pass UI** — Shows Phantom USDC balance before purchase.

### Dungeon (SPD)
- **Hero picker** — Choose any owned hero (Andre, Maria, Julio, etc.) before entering a gate; cross-class runs supported.
- **Run supplies panel** — Inventory visible in gate lobby and during runs (potions, gear, gold, food buff).
- **Merchant potions in SPD** — Up to 15 health + 15 mana potions added to SPD backpack at run start (requires `npm run build:spd`).
- **Food buffs** — Active merchant food buff applies stat bonuses and is consumed when a run starts.
- **Julio battle pass** — Counts as fighter premium hero in SPD.
- **Power bonuses** — Premium skin stats always apply for selected run hero; Java bonus caps raised.

### Copy / i18n
- All player-facing strings kept in **English** (wallet connect, tutorials, merchant tips, SPD embed).

---

## Deploy checklist (VPS)

```bash
cd ~/quantum-charge
git pull origin main
# .env must include VITE_SOLANA_RPC_URL (Helius) — see docs/HELIUS_RPC_SETUP.md
bash scripts/vps-env-check.sh
npm run build
npm run build:spd   # required for in-dungeon potions (Linux: bash + JDK 17)
sudo systemctl reload nginx
```

---

## Prior commits (same release window)

| Commit | Summary |
|--------|---------|
| `4c533ea` | Solana RPC failover, Token-2022 reads, USDC on Battle Pass, English copy |
| `861b4b9` | VPS TypeScript build fix, Helius RPC documentation |
| `afd21bb` | Mobile Phantom connect + responsive shell layout |
