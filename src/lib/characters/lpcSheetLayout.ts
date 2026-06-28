import type { LpcAnimationId } from '@/lib/characters/lpcAssets';
import { LPC_FRAME_SIZE } from '@/lib/characters/lpcAssets';

/** Compact walk sheets: rows 0=n, 1=w, 2=s (camera), 3=e */
export const LPC_SOUTH_ROW_COMPACT = 2;

const UNIVERSAL_ANIM: Record<LpcAnimationId, { row: number; frameCount: number }> = {
  walk: { row: 10, frameCount: 9 },
  slash: { row: 14, frameCount: 6 },
  shoot: { row: 18, frameCount: 13 },
  spellcast: { row: 2, frameCount: 7 },
};

export interface ResolvedFrame {
  sx: number;
  sy: number;
  frameCount: number;
}

/** Pick sprite coordinates based on actual PNG dimensions (compact vs universal). */
export function resolveSheetFrame(
  imgW: number,
  imgH: number,
  animation: LpcAnimationId,
  frameCol: number,
): ResolvedFrame {
  const sheetRows = Math.floor(imgH / LPC_FRAME_SIZE);
  const sheetCols = Math.floor(imgW / LPC_FRAME_SIZE);

  if (sheetRows <= 4) {
    const frameCount = Math.min(9, sheetCols);
    const col = ((frameCol % frameCount) + frameCount) % frameCount;
    return {
      sx: col * LPC_FRAME_SIZE,
      sy: LPC_SOUTH_ROW_COMPACT * LPC_FRAME_SIZE,
      frameCount,
    };
  }

  if (sheetRows <= 8) {
    const frameCount = Math.min(9, sheetCols);
    const col = ((frameCol % frameCount) + frameCount) % frameCount;
    return {
      sx: col * LPC_FRAME_SIZE,
      sy: LPC_SOUTH_ROW_COMPACT * LPC_FRAME_SIZE,
      frameCount,
    };
  }

  const def = UNIVERSAL_ANIM[animation];
  const col = Math.min(Math.max(0, frameCol), def.frameCount - 1);
  return {
    sx: col * LPC_FRAME_SIZE,
    sy: def.row * LPC_FRAME_SIZE,
    frameCount: def.frameCount,
  };
}

export function getWalkFrameCount(imgH: number, imgW: number): number {
  return resolveSheetFrame(imgW, imgH, 'walk', 0).frameCount;
}

export function getCombatFrameCount(imgH: number, imgW: number, animation: LpcAnimationId): number {
  const sheetRows = Math.floor(imgH / LPC_FRAME_SIZE);
  if (sheetRows <= 8) {
    return resolveSheetFrame(imgW, imgH, 'walk', 0).frameCount;
  }
  return UNIVERSAL_ANIM[animation].frameCount;
}
