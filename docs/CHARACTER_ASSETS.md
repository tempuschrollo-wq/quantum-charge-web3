# Character Art Pipeline

Goal: RO / RavenQuest-quality pixel heroes in Quantum Charge.

## Current stack (Phase 1 — shipped)

**Source:** [Universal LPC Spritesheet Character Generator](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator) (CC-BY-SA / GPL / OGA-BY)

| Layer | Purpose |
|-------|---------|
| `weapon_back` | Bow/sword behind body |
| `body` | Skin / limbs (no eyes) |
| `legs` | Pants |
| `torso` | Armor / clothes |
| `head` | Head skin shape |
| `face` | Eyes, mouth, expression |
| `hair` | Bangs / bob above face |
| `weapon_front` | Weapon in front |

Extract: `node scripts/extract-lpc-assets.mjs` (requires `.tmp-lpc/` clone)

**Limitation:** LPC is **south-facing 3/4 top-down walk**, not isometric like RavenQuest or Diablo refs. Good for MVP; not 1:1 with premium refs.

## Phase 2 — Better LPC (low cost)

1. More hair styles (`messy`, `curtains`, `long`) with `hair_back` + `hair_front` split
2. Colored armor variants per archetype (plate, leather, robe)
3. `combat_idle` sheets where weapon layers exist
4. Tools: [LibreSprite](https://libresprite.github.io/), [Aseprite](https://www.aseprite.org/) (paid), [Piskel](https://www.piskelapp.com/) (free web)

## Phase 3 — Match RavenQuest / Diablo refs (custom art)

LPC will not reach isometric detail + dynamic poses without **custom sprites**.

| Route | Pros | Cons |
|-------|------|------|
| **Commission pixel artist** | Exact style match | Cost, time |
| **OpenGameArt / itch.io** packs | Fast, free/CC | License check, style mismatch |
| **AI + manual cleanup** | Fast iteration | Legal/quality review needed |
| **RPG Maker / Mana Seed packs** | RO-adjacent quality | License, resize to 64×64 |

Recommended free sources to evaluate:

- [OpenGameArt — LPC extensions](https://opengameart.org/)
- [itch.io — pixel character bases](https://itch.io/game-assets/free/tag-character)
- [Mana Seed](https://seliel-the-shaper.itch.io/) character packs (paid, high quality)

## Phase 4 — In-game rendering

- Keep canvas compositor + thick outline post-process
- Optional: palette swap per class (fighter warm, mage cool)
- Future: swap LPC preview for **pre-rendered archetype portraits** (static PNG per class/gender)

## Commands

```bash
git clone https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator.git .tmp-lpc
node scripts/extract-lpc-assets.mjs
npm run dev
```
