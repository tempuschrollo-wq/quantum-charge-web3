import type { CharacterArchetype } from '@/types/character';

/** Tall viewport — full body + weapon headroom (RO select-screen style) */
export const PREVIEW_VIEWPORT_W = 96;
export const PREVIEW_VIEWPORT_H = 120;

/** Fit entire sprite inside viewport margins */
export const PREVIEW_EXTRA_SCALE = 1.02;

/** Hero stance frame per class (walk sheet, south row) */
export const STANCE_FRAME: Record<CharacterArchetype, number> = {
  fighter: 2,
  archer: 1,
  mage: 2,
};

export const STANCE_STEP_COUNT = 6;

const WALK_FRAMES = [0, 1, 2, 3, 4, 3, 2, 1] as const;
export const WALK_STEP_COUNT = 8;

export function getStanceMotion(
  seqIndex: number,
  archetype: CharacterArchetype,
): {
  bob: number;
  sway: number;
  hairLag: number;
  frameCol: number;
  squash: number;
  tilt: number;
} {
  const i = seqIndex % STANCE_STEP_COUNT;
  const base = STANCE_FRAME[archetype];
  const frameCol = i % 2 === 0 ? base : Math.min(base + 1, 4);
  const bob = i === 1 || i === 4 ? -1 : 0;
  const sway = archetype === 'fighter' ? (i === 2 ? 1 : i === 5 ? -1 : 0) : 0;
  const hairLag = bob < 0 ? 1 : 0;

  return { frameCol, bob, sway, hairLag, squash: 1, tilt: 0 };
}

export function getWalkMotion(seqIndex: number): {
  bob: number;
  sway: number;
  hairLag: number;
  frameCol: number;
  squash: number;
  tilt: number;
} {
  const i = seqIndex % WALK_STEP_COUNT;
  const phase = (i / WALK_STEP_COUNT) * Math.PI * 2;

  return {
    frameCol: WALK_FRAMES[i] ?? 0,
    bob: Math.round(Math.sin(phase) * 2),
    sway: Math.round(Math.cos(phase * 0.5) * 1.5),
    hairLag: Math.sin(phase) < 0 ? 1 : 0,
    squash: 1 - Math.abs(Math.sin(phase)) * 0.02,
    tilt: 0,
  };
}

export function getPreviewDisplaySize(scale: number): { width: number; height: number } {
  return {
    width: PREVIEW_VIEWPORT_W * scale,
    height: PREVIEW_VIEWPORT_H * scale,
  };
}

export interface OpaqueBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function measureOpaqueBounds(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  alphaMin = 28,
): OpaqueBounds {
  const { data } = ctx.getImageData(0, 0, w, h);
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3]! > alphaMin) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX) {
    return { minX: 0, minY: 0, maxX: w - 1, maxY: h - 1 };
  }

  return { minX, minY, maxX, maxY };
}

/** Scale sprite to fit full body inside preview box */
export function resolveFullBodyPlacement(
  bounds: OpaqueBounds,
  viewportW: number,
  viewportH: number,
  bobY: number,
  swayX: number,
): { x: number; y: number; drawW: number; drawH: number; shadowCx: number; shadowY: number } {
  const contentW = bounds.maxX - bounds.minX + 1;
  const contentH = bounds.maxY - bounds.minY + 1;

  const marginX = 5;
  const marginTop = 4;
  const marginBottom = 6;
  const availW = viewportW - marginX * 2;
  const availH = viewportH - marginTop - marginBottom;

  const fitScale = Math.min(availW / contentW, availH / contentH) * PREVIEW_EXTRA_SCALE;
  const drawW = 64 * fitScale;
  const drawH = 64 * fitScale;

  const x = Math.round((viewportW - contentW * fitScale) / 2 - bounds.minX * fitScale + swayX);
  const y = Math.round(marginTop - bounds.minY * fitScale + bobY);

  const shadowCx = x + (bounds.minX + contentW / 2) * fitScale;
  const shadowY = y + (bounds.maxY + 1) * fitScale;

  return { x, y, drawW, drawH, shadowCx, shadowY };
}

export function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  feetY: number,
  bobY: number,
): void {
  const y = feetY + bobY * 0.1;
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(centerX, y, 22, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStageBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  accent: string,
): void {
  const cx = w / 2;
  const cy = h * 0.55;
  const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, w * 0.55);
  grad.addColorStop(0, accent);
  grad.addColorStop(0.55, 'rgba(12, 8, 18, 0.55)');
  grad.addColorStop(1, 'rgba(4, 2, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

export const ARCHETYPE_STAGE_ACCENT: Record<string, string> = {
  fighter: 'rgba(255, 72, 32, 0.22)',
  archer: 'rgba(48, 200, 110, 0.2)',
  mage: 'rgba(120, 72, 255, 0.24)',
};
