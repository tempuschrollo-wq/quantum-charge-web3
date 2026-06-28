# Shattered Pixel Dungeon — Quantum Charge Web Embed

## Approach

Quantum Charge runs the **real** Shattered Pixel Dungeon in the browser:

- **Engine:** Java / LibGDX source from [broqdev/shattered-pixel-dungeon](https://github.com/broqdev/shattered-pixel-dungeon) (TeaVM web port)
- **Upstream:** [00-Evan/shattered-pixel-dungeon](https://github.com/00-Evan/shattered-pixel-dungeon) (GPLv3)
- **Integration:** iframe at `/spd/index.html` + `postMessage` bridge
- **Server load:** zero simulation — Supabase only handles energy, sessions, and rewards

The old TypeScript canvas placeholder (`src/lib/spd/*`) has been removed.

## Build the dungeon bundle

Requires **JDK 17+**.

```bash
npm run build:spd
```

Output: `public/spd/` (served by Vite as static files).

CI: `.github/workflows/build-spd-web.yml` builds on push to `vendor/shattered-pixel-dungeon/**`.

## Architecture

```
DungeonPage (React)
  └── SpdDungeonEmbed (iframe)
        └── /spd/index.html  ← TeaVM compile of full SPD
              └── quantum-charge-bridge.js
                    postMessage ↔ useDungeon (energy, $QUC)
```

### Bridge events

| Direction | Type | Purpose |
|-----------|------|---------|
| iframe → parent | `ready` | bundle loaded |
| iframe → parent | `stats` | kills / gold / depth (future) |
| iframe → parent | `run-end` | death or amulet victory |
| parent → iframe | `init` | session metadata |

Java hooks: `GameScene.gameOver()`, `AmuletScene` win → `QuantumCharge.notifyRunEnd()`.

## Branding

- Browser tab title: **Quantum Charge**
- In-game version string: **Quantum Charge · SPD 3.3.8**
- Overlay badge on canvas when embedded
- About screen credits block for Quantum Charge + SPD attribution

## License

GPLv3 — full source in `vendor/shattered-pixel-dungeon/`. See `LICENSE-SPD.md`.

Please support the original game at https://shatteredpixel.com
