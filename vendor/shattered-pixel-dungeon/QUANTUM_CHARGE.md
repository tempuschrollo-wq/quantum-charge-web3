# Quantum Charge patches on broqdev TeaVM fork

This vendor tree is **Shattered Pixel Dungeon** (GPLv3) with Quantum Charge embed hooks.

## Upstream

- https://github.com/broqdev/shattered-pixel-dungeon (TeaVM web)
- https://github.com/00-Evan/shattered-pixel-dungeon (original)

## QC modifications

| File | Change |
|------|--------|
| `web/.../quantum-charge-bridge.js` | iframe `postMessage` + in-game badge |
| `web/.../index.html` | loads bridge script |
| `core/.../quantumcharge/QuantumCharge.java` | run-end notification |
| `core/.../GameScene.java` | death hook |
| `core/.../AmuletScene.java` | victory hook |
| `core/.../AboutScene.java` | Quantum Charge credits |
| `web/.../WebLauncher.java` | version branding |
| `web/.../BuildWeb.java` | HTML title + copy bridge |
| `web/.../WebPlatformSupport.java` | JS native bridge |
| `SPD-classes/.../PlatformSupport.java` | platform API |

Build: `../../scripts/build-spd.ps1` or `gradlew :web:buildWebReleaseBundle`
