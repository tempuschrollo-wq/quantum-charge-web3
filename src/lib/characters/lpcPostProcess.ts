/** RO-style pixel post-process — thick outline, clean contrast, no washed-out faces */

export function boostSpriteContrast(
  data: ImageData,
  saturation = 1.18,
  brightness = 1.04,
): void {
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3]!;
    if (a < 16) continue;

    let r = px[i]! * brightness;
    let g = px[i + 1]! * brightness;
    let b = px[i + 2]! * brightness;

    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    r = gray + (r - gray) * saturation;
    g = gray + (g - gray) * saturation;
    b = gray + (b - gray) * saturation;

    px[i] = Math.min(255, Math.max(0, r));
    px[i + 1] = Math.min(255, Math.max(0, g));
    px[i + 2] = Math.min(255, Math.max(0, b));
  }
}

function isLikelySkin(r: number, g: number, b: number): boolean {
  return r > 155 && g > 95 && g < 220 && b > 65 && b < 195 && r > g && g > b * 0.8;
}

/** Recolor hair pixels in upper sprite band only (face layer drawn separately) */
export function recolorHairStrict(
  data: ImageData,
  sourcePalette: [number, number, number][],
  targetPalette: [number, number, number][],
  maxDist = 4800,
): void {
  const { width: w, height: h, data: pixels } = data;
  const hairMaxY = Math.floor(h * 0.42);

  for (let y = 0; y < hairMaxY; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = pixels[i + 3]!;
      if (a < 48) continue;

      const r = pixels[i]!;
      const g = pixels[i + 1]!;
      const b = pixels[i + 2]!;
      if (isLikelySkin(r, g, b)) continue;

      const px: [number, number, number] = [r, g, b];
      let bestIdx = 0;
      let bestDist = Infinity;

      for (let p = 0; p < sourcePalette.length; p++) {
        const sp = sourcePalette[p]!;
        const d = (px[0] - sp[0]) ** 2 + (px[1] - sp[1]) ** 2 + (px[2] - sp[2]) ** 2;
        if (d < bestDist) {
          bestDist = d;
          bestIdx = p;
        }
      }

      if (bestDist > maxDist || bestIdx < 1) continue;

      const target = targetPalette[bestIdx] ?? px;
      pixels[i] = target[0];
      pixels[i + 1] = target[1];
      pixels[i + 2] = target[2];
    }
  }
}

/** Thick near-black outline (reference style) */
export function renderThickOutline(source: ImageData): ImageData {
  const { width: w, height: h, data } = source;
  const out = new Uint8ClampedArray(data.length);
  const alphaAt = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    return data[(y * w + x) * 4 + 3]!;
  };

  const isSolid = (x: number, y: number) => alphaAt(x, y) > 80;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (isSolid(x, y)) continue;

      const edge =
        isSolid(x - 1, y) ||
        isSolid(x + 1, y) ||
        isSolid(x, y - 1) ||
        isSolid(x, y + 1) ||
        isSolid(x - 1, y - 1) ||
        isSolid(x + 1, y - 1) ||
        isSolid(x - 1, y + 1) ||
        isSolid(x + 1, y + 1);

      if (edge) {
        out[i] = 8;
        out[i + 1] = 4;
        out[i + 2] = 16;
        out[i + 3] = 255;
      }
    }
  }

  return new ImageData(out, w, h);
}

export function drawSoftGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rgb: [number, number, number],
): void {
  const cx = x + w / 2;
  const cy = y + h * 0.55;
  const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, Math.max(w, h) * 0.45);
  grad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.2)`);
  grad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.restore();
}

export const ARCHETYPE_GLOW_RGB: Record<string, [number, number, number]> = {
  fighter: [255, 95, 50],
  archer: [50, 220, 120],
  mage: [140, 90, 255],
};
