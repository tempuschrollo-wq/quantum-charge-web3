# Shattered Pixel Dungeon — GPLv3 Notice

Quantum Charge Web3 embeds **Shattered Pixel Dungeon** compiled to the browser via TeaVM.

## Upstream

| Project | License | URL |
|---------|---------|-----|
| Shattered Pixel Dungeon | GPLv3 | https://github.com/00-Evan/shattered-pixel-dungeon |
| Web TeaVM fork (vendor) | GPLv3 | https://github.com/broqdev/shattered-pixel-dungeon |
| Pixel Dungeon (original) | GPLv3 | https://github.com/watabou/pixel-dungeon |
| gdx-teavm | Apache-2.0 | https://github.com/xpenatan/gdx-teavm |
| TeaVM | Apache-2.0 | https://github.com/konsoletyper/teavm |

## Source location

Full modified source and assets:

```
vendor/shattered-pixel-dungeon/
```

Quantum Charge patches in that tree:

- `web/src/main/resources/webapp/quantum-charge-bridge.js` — React iframe bridge
- `core/.../quantumcharge/QuantumCharge.java` — run-end hooks
- `web/.../WebLauncher.java` — version string "Quantum Charge · SPD …"
- `web/.../BuildWeb.java` — HTML title + bridge copy
- `core/.../AboutScene.java` — in-game credits

## Your rights (GPLv3)

You may use, modify, and redistribute this combined work under GPLv3.
Corresponding source for the dungeon engine is available in this repository.

## Support the original author

Please support Evan Debenham and buy Shattered Pixel Dungeon on official stores:
https://shatteredpixel.com
