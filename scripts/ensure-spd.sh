#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/public/spd"
INDEX="$OUT/index.html"
BRIDGE="$OUT/quantum-charge-bridge.js"
BRIDGE_SRC="$ROOT/scripts/spd/quantum-charge-bridge.js"

if [[ ! -f "$INDEX" ]]; then
  echo "[ensure-spd] public/spd/index.html missing — running build:spd (JDK 17+, ~1-3 min)..."
  bash "$ROOT/scripts/build-spd.sh"
  exit $?
fi

if [[ ! -f "$BRIDGE_SRC" ]]; then
  echo "[ensure-spd] ERROR: missing $BRIDGE_SRC" >&2
  exit 1
fi

if [[ ! -f "$BRIDGE" ]]; then
  mkdir -p "$OUT"
  cp "$BRIDGE_SRC" "$BRIDGE"
  echo "[ensure-spd] Copied quantum-charge-bridge.js"
fi

echo "[ensure-spd] SPD bundle OK."
