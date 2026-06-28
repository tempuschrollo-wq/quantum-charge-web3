import {
  getHairPalettes,
  HAIR_PALETTE_MAP,
  HAIR_PALETTE_SOURCE,
  LPC_FRAME_SIZE,
  type CharacterLayer,
  type LpcAnimationId,
} from '@/lib/characters/lpcAssets';
import {
  ARCHETYPE_GLOW_RGB,
  boostSpriteContrast,
  drawSoftGlow,
  recolorHairStrict,
  renderThickOutline,
} from '@/lib/characters/lpcPostProcess';
import {
  ARCHETYPE_STAGE_ACCENT,
  drawGroundShadow,
  drawStageBackdrop,
  getStanceMotion,
  getWalkMotion,
  measureOpaqueBounds,
  PREVIEW_VIEWPORT_H,
  PREVIEW_VIEWPORT_W,
  resolveFullBodyPlacement,
} from '@/lib/characters/lpcPreview';
import { resolveSheetFrame } from '@/lib/characters/lpcSheetLayout';
import type { CharacterArchetype, HairColor } from '@/types/character';

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(url: string): Promise<HTMLImageElement> {
  if (!imageCache.has(url)) {
    imageCache.set(
      url,
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Failed to load ${url}`));
        img.src = url;
      }),
    );
  }
  return imageCache.get(url)!;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '').slice(0, 6);
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function buildPaletteRgb(palette: string[]): [number, number, number][] {
  return palette.map((hex) => hexToRgb(hex));
}

function extractFrameRegion(
  source: CanvasImageSource,
  sx: number,
  sy: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = LPC_FRAME_SIZE;
  canvas.height = LPC_FRAME_SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, sx, sy, LPC_FRAME_SIZE, LPC_FRAME_SIZE, 0, 0, LPC_FRAME_SIZE, LPC_FRAME_SIZE);
  return canvas;
}

async function renderLayerFrame(
  layer: CharacterLayer,
  animation: LpcAnimationId,
  frameCol: number,
  hairColor: HairColor,
): Promise<HTMLCanvasElement> {
  const img = await loadImage(layer.url);
  const { sx, sy } = resolveSheetFrame(img.naturalWidth, img.naturalHeight, animation, frameCol);
  const frame = extractFrameRegion(img, sx, sy);

  if (layer.recolorHair) {
    const palettes = getHairPalettes();
    const source = palettes[HAIR_PALETTE_SOURCE];
    const target = palettes[HAIR_PALETTE_MAP[hairColor]];
    if (source && target) {
      const fctx = frame.getContext('2d')!;
      const imageData = fctx.getImageData(0, 0, frame.width, frame.height);
      recolorHairStrict(imageData, buildPaletteRgb(source), buildPaletteRgb(target));
      boostSpriteContrast(imageData, 1.15, 1.05);
      fctx.putImageData(imageData, 0, 0);
    }
  }

  return frame;
}

async function composeSpriteBuffer(
  layers: CharacterLayer[],
  hairColor: HairColor,
  animation: LpcAnimationId,
  frameCol: number,
  hairLag: number,
): Promise<HTMLCanvasElement> {
  const buffer = document.createElement('canvas');
  buffer.width = LPC_FRAME_SIZE;
  buffer.height = LPC_FRAME_SIZE;
  const ctx = buffer.getContext('2d')!;
  ctx.clearRect(0, 0, LPC_FRAME_SIZE, LPC_FRAME_SIZE);

  for (const layer of layers) {
    if (!layer.url) continue;

    const col =
      layer.slot === 'hair' && hairLag > 0
        ? Math.max(0, frameCol - 1)
        : frameCol;

    const frame = await renderLayerFrame(layer, animation, col, hairColor);

    if (layer.slot === 'hair' && hairLag > 0) {
      ctx.save();
      ctx.translate(0, 1);
      ctx.drawImage(frame, 0, 0);
      ctx.restore();
    } else {
      ctx.drawImage(frame, 0, 0);
    }
  }

  const bctx = buffer.getContext('2d')!;
  const imageData = bctx.getImageData(0, 0, LPC_FRAME_SIZE, LPC_FRAME_SIZE);
  boostSpriteContrast(imageData, 1.12, 1.03);
  bctx.putImageData(imageData, 0, 0);

  return buffer;
}

let presentBuffer: HTMLCanvasElement | null = null;

function getPresentBuffer(): HTMLCanvasElement {
  if (!presentBuffer) {
    presentBuffer = document.createElement('canvas');
    presentBuffer.width = PREVIEW_VIEWPORT_W;
    presentBuffer.height = PREVIEW_VIEWPORT_H;
  }
  return presentBuffer;
}

export type PreviewMotionMode = 'stance' | 'walk';

export interface ComposeOptions {
  scale?: number;
  walkStep?: number;
  frameCol?: number;
  animation?: LpcAnimationId;
  archetype?: CharacterArchetype;
  stage?: boolean;
  motionMode?: PreviewMotionMode;
}

export async function composeCharacterPreview(
  canvas: HTMLCanvasElement,
  layers: CharacterLayer[],
  hairColor: HairColor,
  scaleOrOptions: number | ComposeOptions = 3,
  walkStepArg = 0,
  animationArg: LpcAnimationId = 'walk',
): Promise<void> {
  const opts: ComposeOptions =
    typeof scaleOrOptions === 'number'
      ? { scale: scaleOrOptions, walkStep: walkStepArg, animation: animationArg }
      : scaleOrOptions;

  const scale = opts.scale ?? 3;
  const animation = opts.animation ?? 'walk';
  const walkStep = opts.walkStep ?? opts.frameCol ?? 0;
  const motionMode = opts.motionMode ?? 'stance';
  const archetype = opts.archetype ?? 'fighter';

  const motion =
    animation !== 'walk'
      ? { bob: 0, sway: 0, frameCol: walkStep, hairLag: 0, squash: 1, tilt: 0 }
      : motionMode === 'stance'
        ? getStanceMotion(walkStep, archetype)
        : getWalkMotion(walkStep);

  const sprite = await composeSpriteBuffer(
    layers,
    hairColor,
    animation,
    motion.frameCol,
    motion.hairLag,
  );

  const sctx = sprite.getContext('2d')!;
  const spriteData = sctx.getImageData(0, 0, LPC_FRAME_SIZE, LPC_FRAME_SIZE);
  const outlineData = renderThickOutline(spriteData);

  const bounds = measureOpaqueBounds(sctx, LPC_FRAME_SIZE, LPC_FRAME_SIZE);
  const placement = resolveFullBodyPlacement(
    bounds,
    PREVIEW_VIEWPORT_W,
    PREVIEW_VIEWPORT_H,
    motion.bob,
    motion.sway,
  );

  const present = getPresentBuffer();
  const pctx = present.getContext('2d')!;
  pctx.clearRect(0, 0, PREVIEW_VIEWPORT_W, PREVIEW_VIEWPORT_H);

  if (opts.stage && opts.archetype) {
    drawStageBackdrop(
      pctx,
      PREVIEW_VIEWPORT_W,
      PREVIEW_VIEWPORT_H,
      ARCHETYPE_STAGE_ACCENT[opts.archetype] ?? 'rgba(80,60,140,0.2)',
    );
  }

  drawGroundShadow(pctx, placement.shadowCx, placement.shadowY, motion.bob);

  const glowRgb = opts.archetype ? ARCHETYPE_GLOW_RGB[opts.archetype] : undefined;
  if (glowRgb && opts.stage) {
    drawSoftGlow(pctx, placement.x, placement.y, placement.drawW, placement.drawH, glowRgb);
  }

  pctx.imageSmoothingEnabled = false;

  const outlineCanvas = document.createElement('canvas');
  outlineCanvas.width = LPC_FRAME_SIZE;
  outlineCanvas.height = LPC_FRAME_SIZE;
  outlineCanvas.getContext('2d')!.putImageData(outlineData, 0, 0);

  pctx.drawImage(
    outlineCanvas,
    placement.x - 1,
    placement.y - 1,
    placement.drawW + 2,
    placement.drawH + 2,
  );

  pctx.drawImage(sprite, placement.x, placement.y, placement.drawW, placement.drawH);

  const displayW = PREVIEW_VIEWPORT_W * scale;
  const displayH = PREVIEW_VIEWPORT_H * scale;
  if (canvas.width !== displayW || canvas.height !== displayH) {
    canvas.width = displayW;
    canvas.height = displayH;
  }

  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, displayW, displayH);
  ctx.drawImage(present, 0, 0, displayW, displayH);
}

export { PREVIEW_VIEWPORT_W, PREVIEW_VIEWPORT_H, getPreviewDisplaySize } from '@/lib/characters/lpcPreview';
