export interface Point {
  x: number;
  y: number;
}

export interface BoltSegment {
  points: Point[];
  depth: number;
  life: number;
  decay: number;
}

export function createBolt(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  depth: number,
): BoltSegment[] {
  if (depth > 6) return [];

  const segments: BoltSegment[] = [];
  const points: Point[] = [{ x: x1, y: y1 }];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const steps = Math.max(3, Math.floor(dist / 25));
  let branches: BoltSegment[] = [];

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const jitter = (1 - depth * 0.15) * 50;
    const px = x1 + dx * t + (Math.random() - 0.5) * jitter;
    const py = y1 + dy * t + (Math.random() - 0.5) * jitter * 0.3;
    points.push({ x: px, y: py });

    if (depth < 4 && Math.random() < 0.25) {
      const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.2;
      const length = dist * (0.2 + Math.random() * 0.2);
      branches = branches.concat(
        createBolt(
          px,
          py,
          px + Math.cos(angle) * length,
          py + Math.sin(angle) * length,
          depth + 1,
        ),
      );
    }
  }

  segments.push({
    points,
    depth,
    life: 1,
    decay: 0.03 + depth * 0.01,
  });

  return segments.concat(branches);
}

export function drawBolts(
  ctx: CanvasRenderingContext2D,
  bolts: BoltSegment[],
): BoltSegment[] {
  const next: BoltSegment[] = [];

  for (const bolt of bolts) {
    const updated = { ...bolt, life: bolt.life - bolt.decay };
    if (updated.life <= 0) continue;

    next.push(updated);

    const width = Math.max(0.5, (3 - bolt.depth * 0.5) * updated.life);
    const alpha = updated.life * (bolt.depth === 0 ? 0.9 : 0.5);

    ctx.strokeStyle = `rgba(200, 200, 255, ${alpha})`;
    ctx.lineWidth = width;
    ctx.shadowBlur = 15;
    ctx.shadowColor = 'rgba(167, 139, 250, 0.5)';
    ctx.beginPath();
    ctx.moveTo(bolt.points[0].x, bolt.points[0].y);

    for (let j = 1; j < bolt.points.length; j++) {
      ctx.lineTo(bolt.points[j].x, bolt.points[j].y);
    }

    ctx.stroke();

    if (bolt.depth === 0 && updated.life > 0.5) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${(updated.life - 0.5) * 1.5})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  ctx.shadowBlur = 0;
  return next;
}

export function createStrikeBolts(width: number, height: number): BoltSegment[] {
  const x = Math.random() * width;
  return createBolt(x, 0, x + (Math.random() - 0.5) * 200, height * 0.85, 0);
}

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
  opacity: number;
}

export function createRainField(width: number, height: number, count: number): RainDrop[] {
  return Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    speed: 5 + Math.random() * 7,
    len: 8 + Math.random() * 14,
    opacity: 0.15 + Math.random() * 0.35,
  }));
}

export function drawRain(
  ctx: CanvasRenderingContext2D,
  drops: RainDrop[],
  width: number,
  height: number,
): RainDrop[] {
  ctx.lineWidth = 1;

  for (const drop of drops) {
    drop.y += drop.speed;
    if (drop.y > height + drop.len) {
      drop.y = -drop.len;
      drop.x = Math.random() * width;
    }

    ctx.strokeStyle = `rgba(147, 197, 253, ${drop.opacity})`;
    ctx.beginPath();
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 1.5, drop.y + drop.len);
    ctx.stroke();
  }

  return drops;
}

export function runThunderFlash(flashEl: HTMLDivElement | null) {
  if (!flashEl) return;

  flashEl.style.opacity = '1';
  window.setTimeout(() => {
    flashEl.style.opacity = '0';
  }, 50);
  window.setTimeout(() => {
    flashEl.style.opacity = '0.5';
    window.setTimeout(() => {
      flashEl.style.opacity = '0';
    }, 30);
  }, 100);
}
