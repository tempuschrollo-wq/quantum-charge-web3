#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VENDOR="$ROOT/vendor/shattered-pixel-dungeon"
OUT="$ROOT/public/spd"
BUILD="$VENDOR/web/build/release/webapp"
BRIDGE_SRC="$ROOT/scripts/spd/quantum-charge-bridge.js"

if ! command -v java >/dev/null 2>&1; then
  echo "[build-spd] ERROR: Java JDK 17+ required. Install: sudo apt install openjdk-17-jdk" >&2
  exit 1
fi

echo "[build-spd] $(java -version 2>&1 | head -n 1)"
echo "[build-spd] Compiling TeaVM web bundle (first run may take several minutes)..."

GRADLE_ARGS=(--no-daemon)
if command -v free >/dev/null 2>&1; then
  MEM_MB="$(free -m | awk '/^Mem:/{print $2}')"
  if [[ "${MEM_MB:-0}" -lt 2048 ]]; then
    echo "[build-spd] Low RAM (${MEM_MB}MB) — single worker, 512m heap (add 2G swap if build is killed)"
    GRADLE_ARGS+=(--max-workers=1 -Dorg.gradle.jvmargs=-Xmx512m -XX:MaxMetaspaceSize=256m -Dfile.encoding=UTF-8)
    export GRADLE_OPTS="${GRADLE_OPTS:--Xmx512m -XX:MaxMetaspaceSize=256m}"
  fi
fi

(cd "$VENDOR" && chmod +x gradlew && ./gradlew :web:buildWebReleaseBundle "${GRADLE_ARGS[@]}")

if [[ ! -f "$BUILD/index.html" ]]; then
  echo "[build-spd] ERROR: missing $BUILD/index.html" >&2
  exit 1
fi

echo "[build-spd] Copying to public/spd ..."
rm -rf "$OUT"
mkdir -p "$OUT"
cp -R "$BUILD/." "$OUT/"

if [[ -f "$BRIDGE_SRC" ]]; then
  cp "$BRIDGE_SRC" "$OUT/quantum-charge-bridge.js"
  echo "[build-spd] Copied quantum-charge-bridge.js"
fi

echo "[build-spd] Done."
