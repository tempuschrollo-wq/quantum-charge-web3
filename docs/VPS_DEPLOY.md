# VPS deploy & `.env` checklist

`VITE_*` variables are **baked at build time**. Editing `.env` without `npm run build` does nothing on the live site.

## 1. SSH to VPS

```bash
ssh quantumcharge@103.93.135.68
cd ~/quantum-charge
```

## 2. Pull latest code

```bash
git pull origin main
```

## 3. `.env` must contain (copy from `.env.example`)

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...your-anon-key

VITE_SOLANA_NETWORK=mainnet-beta

# Solana RPC — REQUIRED for deposits & USDC checkout (see docs/HELIUS_RPC_SETUP.md)
VITE_SOLANA_RPC_URL=https://mainnet.helius-rpc.com/?api-key=PASTE_HELIUS_API_KEY_HERE

VITE_MERCHANT_WALLET_ADDRESS=9sYxpknJuyoHLXDTG5U2BxZTP4PQEEXjWUiKM4s1u9Xa
VITE_GAME_TREASURY_WALLET=9hxb2nt6FGBtPpuNRYiyjtMz2CUdDZrA8w5U1GdZGunZ
VITE_QUC_MINT=4ba5BSyeqrE7fyaw7BNKVJnLzWyc35BzHxCdmRPipump
VITE_QUC_DECIMALS=6

VITE_PROMO_WALLETS_FULL=8dSbJ2Xx5j6yfuYXqyaSsXss7ZAnMT5MTi3Keq8ALXVH,9sYxpknJuyoHLXDTG5U2BxZTP4PQEEXjWUiKM4s1u9Xa
VITE_PROMO_WALLETS_STARTER=CEcoT2vURsZm77owY94PeFo3CfJFoD68h372wzfZvJKG
```

**Do not use** `NEXT_PUBLIC_*` keys — this app is Vite and only reads `VITE_*`.

## 4. Verify env + build

```bash
bash scripts/vps-env-check.sh
npm run build
npm run build:spd   # Linux VPS — uses bash + JDK 17 (not PowerShell)
sudo systemctl reload nginx
```

**SPA routes** (`/whitepaper`, etc.) need nginx to fall back to `index.html`:

```nginx
location / {
    root /home/quantumcharge/quantum-charge/dist;
    try_files $uri $uri/ /index.html;
}
```

Without `try_files ... /index.html`, direct URLs like `/whitepaper` serve the game shell from cache or 404.

**SPD build on VPS** requires Java 17:

```bash
sudo apt update && sudo apt install -y openjdk-17-jdk
java -version
```

**1 GB RAM VPS:** Gradle’s default heap is 2 GB — builds are slow and may be `Killed` without swap. One-time fix:

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h
```

`scripts/build-spd.sh` auto-lowers Gradle memory when total RAM &lt; 2 GB. First `build:spd` can still take **20–45 minutes** on a small VPS; later builds are faster.

**Helius API key (first time):** follow **`docs/HELIUS_RPC_SETUP.md`** — signup → copy UUID key → paste into `VITE_SOLANA_RPC_URL` → rebuild.

## 5. Supabase migrations (required for buy hero / battle pass / deposit)

Run in SQL Editor, in order: `011b`, `016`, `017`, `018`, `019`  
See `docs/SUPABASE_MIGRATIONS.md`.

## 6. Quick live-site sanity check

After deploy, Hero Gallery should show **$5 USDC** (not $QUC).  
Battle Pass should show **$10 USDC**.  
Wallet should show **Phantom wallet $QUC** + deposit form (not "Phase 2 / Anchor").

## Troubleshooting purchases

| Symptom | Likely cause |
|---------|----------------|
| `Solana RPC blocked (403)` / deposit fails | No Helius key in `.env`, or `npm run build` not run after editing `.env` |
| `npm run build` fails on VPS | Pull latest `main` (TS fix in `rpcConnection.ts`), then rebuild |
| "USDC checkout not configured" | `VITE_MERCHANT_WALLET_ADDRESS` missing at **build** time |
| "Database RPC not found" | Migration `011b` or `016` not run on Supabase |
| "Connected wallet must match" | Phantom wallet ≠ wallet used to create character |
| Promo wallet still asked to pay | Migration `019` not run + rebuild without `VITE_PROMO_WALLETS_*` |
