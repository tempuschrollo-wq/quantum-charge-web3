/**
 * Extract curated LPC sprites for Quantum Charge character creation.
 * Source: LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator
 * Run: node scripts/extract-lpc-assets.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, '.tmp-lpc', 'spritesheets');
const DEST = path.join(ROOT, 'src', 'assets', 'characters');

const OUTFIT_COLORS = [
  'black',
  'blue',
  'brown',
  'forest',
  'red',
  'purple',
  'white',
  'gray',
];

const ROBE_COLORS = {
  black: 'black',
  blue: 'blue',
  brown: 'brown',
  forest: 'forest_green',
  red: 'red',
  purple: 'purple',
  white: 'white',
  gray: 'light_gray',
};

function copyRel(relSrc, relDest) {
  const from = path.join(SRC, relSrc);
  const to = path.join(DEST, relDest);
  if (!fs.existsSync(from)) {
    console.warn(`SKIP missing: ${relSrc}`);
    return false;
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  console.log(`OK ${relDest}`);
  return true;
}

function copyColorSet(srcDir, destDir, colors, map = (c) => c) {
  for (const color of colors) {
    const file = `${map(color)}.png`;
    copyRel(path.join(srcDir, file).replace(/\\/g, '/'), path.join(destDir, `${color}.png`).replace(/\\/g, '/'));
  }
}

if (!fs.existsSync(SRC)) {
  console.error('Clone LPC repo to .tmp-lpc first.');
  process.exit(1);
}

if (fs.existsSync(DEST)) {
  fs.rmSync(DEST, { recursive: true, force: true });
}
fs.mkdirSync(DEST, { recursive: true });

// Body (skin — no eyes; head + face layers added separately)
copyRel('body/bodies/male/walk.png', 'layers/body/male/walk.png');
copyRel('body/bodies/female/walk.png', 'layers/body/female/walk.png');

// Head + face (required for visible eyes/mouth — fixes black face hole)
copyRel('head/heads/human/male/walk.png', 'layers/head/male/walk.png');
copyRel('head/heads/human/female/walk.png', 'layers/head/female/walk.png');
copyRel('head/faces/male/neutral/walk.png', 'layers/face/male/walk.png');
copyRel('head/faces/female/neutral/walk.png', 'layers/face/female/walk.png');

// Hair — bangs (male) / bob (female) sit above face layer
copyRel('hair/bangs/adult/walk.png', 'layers/hair/male/walk.png');
copyRel('hair/bob/adult/walk.png', 'layers/hair/female/walk.png');
copyRel('hair/bangs/adult/walk.png', 'layers/hair/natural/walk.png');

// Legs
copyColorSet('legs/pants/male/walk', 'layers/legs/male/walk', OUTFIT_COLORS);
copyColorSet('legs/pants/thin/walk', 'layers/legs/female/walk', OUTFIT_COLORS);

// Fighter torso
copyRel('torso/chainmail/male/walk.png', 'layers/fighter/torso/male/walk.png');
copyRel('torso/chainmail/female/walk.png', 'layers/fighter/torso/female/walk.png');

// Archer torso
copyColorSet('torso/clothes/vest/male/walk', 'layers/archer/torso/male/walk', OUTFIT_COLORS);
copyColorSet('torso/clothes/tunic/female/walk', 'layers/archer/torso/female/walk', OUTFIT_COLORS);

// Mage torso — colored vest for male (not bare chest)
copyColorSet('torso/clothes/vest/male/walk', 'layers/mage/torso/male/walk', OUTFIT_COLORS);
for (const color of OUTFIT_COLORS) {
  const robeFile = ROBE_COLORS[color];
  copyRel(
    `torso/clothes/robe/female/walk/${robeFile}.png`,
    `layers/mage/torso/female/walk/${color}.png`,
  );
}

// Weapons
copyRel('weapon/sword/longsword/universal_behind/walk/longsword.png', 'layers/fighter/weapon/behind.png');
copyRel('weapon/sword/longsword/walk/longsword.png', 'layers/fighter/weapon/front.png');
copyRel('weapon/ranged/bow/normal/walk/background.png', 'layers/archer/weapon/behind.png');
copyRel('weapon/ranged/bow/normal/walk/foreground.png', 'layers/archer/weapon/front.png');
copyRel('weapon/magic/simple/background/walk/simple.png', 'layers/mage/weapon/behind.png');
copyRel('weapon/magic/simple/foreground/walk/simple.png', 'layers/mage/weapon/front.png');

// Hair palettes
const hairPalettesPath = path.join(ROOT, '.tmp-lpc', 'tools', 'palettes', 'ulpc-hair-palettes.json');
const hairPalettes = JSON.parse(fs.readFileSync(hairPalettesPath, 'utf8'));
const subset = {};
const hairKeys = ['black', 'blonde', 'chestnut', 'red', 'gray', 'platinum'];
for (const key of hairKeys) {
  if (hairPalettes[key]) subset[key] = hairPalettes[key];
}
fs.mkdirSync(path.join(DEST, 'palettes'), { recursive: true });
fs.writeFileSync(path.join(DEST, 'palettes', 'hair.json'), JSON.stringify(subset, null, 2));

fs.writeFileSync(
  path.join(DEST, 'ATTRIBUTION.txt'),
  `Universal LPC Spritesheet Character Generator
https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator

Art licensed under CC-BY-SA 3.0 / GPL 3.0 / OGA-BY 3.0 / CC0 (per asset).
See upstream CREDITS.csv for full author list. Credit LPC artists in your game credits screen.
`,
);

console.log('\nDone. Assets in src/assets/characters/');
