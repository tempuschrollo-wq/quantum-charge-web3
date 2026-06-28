#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VENDOR="$ROOT/vendor/shattered-pixel-dungeon"
OUT="$ROOT/public/spd"
BUILD="$VENDOR/web/build/release/webapp"

if ! command -v java >/dev/null 2>&1; then
  echo "[build-spd] ERROR: Java JDK 17+ required. https://adoptium.net/" >&2
  exit 1
fi

echo "[build-spd] Compiling TeaVM web bundle (first run may take several minutes)..."
(cd "$VENDOR" && ./gradlew :web:buildWebReleaseBundle --no-daemon)

if [[ ! -f "$BUILD/index.html" ]]; then
  echo "[build-spd] ERROR: missing $BUILD/index.html" >&2
  exit 1
fi

echo "[build-spd] Copying to public/spd ..."
rm -rf "$OUT"
mkdir -p "$OUT"
cp -R "$BUILD/." "$OUT/"

echo "[build-spd] Done."
