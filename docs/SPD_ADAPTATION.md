# Shattered Pixel Dungeon — Web Adaptation

Original: [00-Evan/shattered-pixel-dungeon](https://github.com/00-Evan/shattered-pixel-dungeon) (Java / LibGDX, Android + desktop).

Quantum Charge runs in **React + Vite** in the browser, so we cannot embed the Java game directly. This module ports the **core roguelike loop** into TypeScript:

## Implemented (SPD-inspired)

| Feature | Location |
|---------|----------|
| 5 regions (Sewers, Prison, Caves, City, Halls) | `src/lib/spd/spdTypes.ts` |
| Procedural rooms + corridors | `src/lib/spd/spdGenerator.ts` |
| Turn-based movement (WASD / click tile) | `src/lib/spd/spdEngine.ts` |
| Bump-to-attack combat | `spdEngine.ts` |
| Fog of war + explored tiles | `spdEngine.ts` |
| Enemy chase AI | `spdEngine.ts` |
| Stairs down / multi-floor descent | `SpdDungeonGame.tsx` |
| Canvas pixel rendering | `src/lib/spd/spdRenderer.ts` |
| Energy + $QUC wrapper | `DungeonPage.tsx` + `useDungeon` |

## Not yet ported from SPD

- Items, inventory, scrolls, potions on ground
- Hunger, armor tiers, talent trees
- Full enemy bestiary (100+ mobs)
- Boss floors, quests, alchemy
- Original tile sprites & sound

## Future: deeper port

1. Extract SPD tile sprites (with license attribution) into `public/spd/`
2. Map SPD entity IDs to our archetype stats
3. Optional Phaser layer for animations
4. Sync dungeon kills with Supabase `dungeon_sessions` RPC

## License note

Shattered Pixel Dungeon is GPLv3. If you ship commercial assets or code derived from SPD source, comply with GPL. Our engine is **inspired by mechanics** and written fresh in TypeScript — consult legal review before redistributing SPD art/code directly.
