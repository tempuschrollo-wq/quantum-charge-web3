#!/usr/bin/env bash
# Run on VPS: bash scripts/vps-env-check.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "=== Quantum Charge VPS env check ==="
echo "Project: $ROOT"
echo

if [[ ! -f .env ]]; then
  echo "ERROR: .env missing. Copy from .env.example and fill values."
  exit 1
fi

required=(
  VITE_SUPABASE_URL
  VITE_SUPABASE_ANON_KEY
  VITE_SOLANA_NETWORK
  VITE_SOLANA_RPC_URL
  VITE_MERCHANT_WALLET_ADDRESS
  VITE_GAME_TREASURY_WALLET
  VITE_QUC_MINT
)

missing=0
for key in "${required[@]}"; do
  if ! grep -q "^${key}=" .env; then
    echo "MISSING key: $key"
    missing=1
  else
    val=$(grep "^${key}=" .env | cut -d= -f2- | tr -d '\r')
    if [[ -z "$val" || "$val" == Your* ]]; then
      echo "EMPTY/placeholder: $key"
      missing=1
    else
      echo "OK: $key"
    fi
  fi
done

echo "--- RPC ---"
rpc=$(grep '^VITE_SOLANA_RPC_URL=' .env | cut -d= -f2- | tr -d '\r')
if [[ -z "$rpc" ]]; then
  echo "WARN: VITE_SOLANA_RPC_URL empty — app uses public fallbacks (may be slow)"
else
  echo "OK: VITE_SOLANA_RPC_URL set"
fi
echo
echo "--- Optional promo wallets ---"
grep -E '^VITE_PROMO_WALLETS' .env || echo "(none — add VITE_PROMO_WALLETS_FULL / STARTER for ad demos)"

echo
echo "--- Build bake test (merchant in dist?) ---"
if [[ ! -d dist/assets ]]; then
  echo "WARN: dist/ not built — run: npm run build"
else
  merchant=$(grep '^VITE_MERCHANT_WALLET_ADDRESS=' .env | cut -d= -f2- | tr -d '\r')
  if grep -rq "$merchant" dist/assets/ 2>/dev/null; then
    echo "OK: merchant wallet found in dist bundle"
  else
    echo "ERROR: merchant wallet NOT in dist — .env was changed after last build?"
    echo "       Fix: npm run build && sudo systemctl reload nginx"
    missing=1
  fi
fi

echo
if [[ $missing -eq 1 ]]; then
  echo "Fix .env then: npm run build && sudo systemctl reload nginx"
  exit 1
fi
echo "Env looks good. If purchases still fail, run Supabase migrations 011b–019."
