# Quantum Charge — Asset Checklist

Assets the game references today. **Done by code (LPC/SVG placeholders)** vs **you provide** when ready.

---

## Already handled in code (no action needed now)

| Asset | Location / fallback |
|-------|---------------------|
| Gold icon | `GameIcons.tsx` — pixel SVG |
| $QUC icon | `GameIcons.tsx` |
| Energy icon | `GameIcons.tsx` |
| Health potion icon | `GameIcons.tsx` |
| Mana potion icon | `GameIcons.tsx` |
| Gear slot icons (weapon, helmet, armor, boots) | `GameIcons.tsx` |
| Skill icons (slash, shoot, spell) | `GameIcons.tsx` — placeholder until real skills |
| Mob display (no PNG yet) | Emoji per `src/data/monsters.ts` |
| Base hero portraits | `public/male-fighter.png`, etc. (you added) |
| Premium hero portraits | `public/*-andre.png`, etc. (you added) |

---

## You provide — Hero skins (in progress)

Path: `public/`

| File | Status |
|------|--------|
| `male-fighter.png`, `female-fighter.png` | Base |
| `male-archer.png`, `female-archer.png` | Base |
| `male-mage.png`, `female-mage.png` | Base |
| `male-fighter-andre.png`, `female-fighter-gremory.png` | Premium |
| `male-archer-will.png`, `female-archer-maria.png` | Premium |
| `male-mage-loki.png`, `male-mage-roxxy.png` | Premium |

**Later (in-game hero shop):** same files; unlock with USDC.

---

## You provide — Monster sprites

Path: `public/mobs/` (create folder)

Set `spritePath` in `src/data/monsters.ts` when each file exists.

| ID | Name | Suggested file |
|----|------|----------------|
| crystal-slime | Crystal Slime | `crystal-slime.png` |
| cave-bat | Cave Bat | `cave-bat.png` |
| rock-golem | Rock Golem (boss D1) | `rock-golem.png` |
| shade-lurker | Shade Lurker | `shade-lurker.png` |
| bone-soldier | Bone Soldier | `bone-soldier.png` |
| void-wisp | Void Wisp (boss D2) | `void-wisp.png` |
| rift-hound | Rift Hound | `rift-hound.png` |
| arc-spark | Arc Spark | `arc-spark.png` |
| quantum-knight | Quantum Knight (boss D3) | `quantum-knight.png` |
| sanctum-imp | Sanctum Imp | `sanctum-imp.png` |
| null-weaver | Null Weaver | `null-weaver.png` |
| void-archon | Void Archon (boss D4) | `void-archon.png` |
| abyss-fang | Abyss Fang | `abyss-fang.png` |
| core-shade | Core Shade | `core-shade.png` |
| abyss-tyrant | Abyss Tyrant (boss D5) | `abyss-tyrant.png` |

**Recommended:** 64×64 or 128×128, **transparent PNG**, facing right or ¾ view.

---

## You provide — Loot & consumables (optional upgrade)

| Asset | Path | Notes |
|-------|------|--------|
| Health potion (inventory) | `public/items/health-potion.png` | Replaces SVG in shop/inventory |
| Mana potion | `public/items/mana-potion.png` | |
| Gold pile / coin | `public/items/gold.png` | Optional top bar |
| $QUC token | `public/items/quc.png` | Optional branding |

---

## You provide — Gear icons (optional)

Path: `public/gear/`

Per archetype optional variants:

- `sword.png`, `bow.png`, `staff.png` (weapons)
- `helmet-fighter.png`, `armor-fighter.png`, `boots-fighter.png`
- Same pattern for archer / mage

Until then: `GameIcons.tsx` gear SVGs are used.

---

## You provide — Skills (future)

Path: `public/skills/`

| Skill | File | Class |
|-------|------|-------|
| Power Slash | `slash.png` | Fighter |
| Piercing Shot | `shoot.png` | Archer |
| Arcane Bolt | `spell.png` | Mage |

Add more in `GameIcons.tsx` / skill data when combat skills ship.

---

## You provide — Branding & UI

| Asset | Path | Size hint |
|-------|------|-----------|
| Game logo | `public/logo.png` | Sidebar + favicon |
| Zone banners (optional) | `public/zones/d1-crystal-cavern.png` | 400×80 |
| App favicon | `public/favicon.svg` | Already exists |

---

## You provide — Audio (later)

- `public/audio/battle-loop.mp3`
- `public/audio/ui-click.wav`
- `public/audio/clear-dungeon.wav`

---

## LPC pipeline (dev-only, for animated chars later)

If you want LPC walk/combat sprites instead of static hero PNGs:

```bash
git clone https://github.com/LiberatedPixelCup/Universal-LPC-spritesheet .tmp-lpc
node scripts/extract-lpc-assets.mjs
```

See `docs/CHARACTER_ASSETS.md`. **Not required** while hero PNGs look good.

---

## Quick priority order

1. **Monster sprites** for D1–D2 (6 files) — biggest visual upgrade on Dungeons page  
2. **Logo** for sidebar  
3. **Item PNGs** for potions if you want custom art in shop  
4. **Zone art** (optional polish)  
5. **Skills** when skill system is built  

When you add a file, set the matching `spritePath` or `imagePath` in `src/data/monsters.ts` or `heroSkins.ts`.
