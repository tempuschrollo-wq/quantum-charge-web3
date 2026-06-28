import type { SpdLevel, SpdRegion } from '@/lib/spd/spdTypes';
import { MAP_H, MAP_W, TILE_PX } from '@/lib/spd/spdTypes';

const TILE_COLORS: Record<string, string> = {
  wall: '#0a0810',
  floor: '#3d4a2e',
  grass: '#4a6b3a',
  water: '#1a3a5a',
  stairs_down: '#f4c542',
  door_closed: '#4a3a28',
  door_open: '#5a5040',
};

export function drawSpdLevel(
  ctx: CanvasRenderingContext2D,
  level: SpdLevel,
  region: SpdRegion,
  heroEmoji: string,
) {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, MAP_W * TILE_PX, MAP_H * TILE_PX);

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if (!level.explored[y][x]) continue;
      const tile = level.map[y][x];
      const lit = level.visible[y][x];
      let color = TILE_COLORS[tile] ?? region.floorColor;
      if (tile === 'floor' || tile === 'grass') color = lit ? region.floorColor : '#1a1818';
      if (tile === 'wall') color = lit ? region.wallColor : '#080608';
      if (tile === 'stairs_down') color = lit ? '#f4c542' : '#6a5020';
      ctx.fillStyle = color;
      ctx.fillRect(x * TILE_PX, y * TILE_PX, TILE_PX, TILE_PX);
      if (lit && tile !== 'wall') {
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.strokeRect(x * TILE_PX + 0.5, y * TILE_PX + 0.5, TILE_PX - 1, TILE_PX - 1);
      }
    }
  }

  for (const enemy of level.enemies) {
    if (!level.visible[enemy.y]?.[enemy.x]) continue;
    ctx.font = '12px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(enemy.emoji, enemy.x * TILE_PX + TILE_PX / 2, enemy.y * TILE_PX + TILE_PX / 2);
    const pct = enemy.hp / enemy.maxHp;
    ctx.fillStyle = '#1a1020';
    ctx.fillRect(enemy.x * TILE_PX + 2, enemy.y * TILE_PX - 2, TILE_PX - 4, 3);
    ctx.fillStyle = pct > 0.3 ? '#4ade80' : '#f87171';
    ctx.fillRect(enemy.x * TILE_PX + 2, enemy.y * TILE_PX - 2, (TILE_PX - 4) * pct, 3);
  }

  ctx.font = '14px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(heroEmoji, level.playerX * TILE_PX + TILE_PX / 2, level.playerY * TILE_PX + TILE_PX / 2);
}
