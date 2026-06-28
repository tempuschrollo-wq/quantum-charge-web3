import type { Room, SpdEnemy, SpdLevel, SpdRegion, TileType } from '@/lib/spd/spdTypes';
import { MAP_H, MAP_W } from '@/lib/spd/spdTypes';

const ENEMY_POOL = [
  { name: 'Rat', emoji: '🐀' },
  { name: 'Gnoll', emoji: '👺' },
  { name: 'Crab', emoji: '🦀' },
  { name: 'Bat', emoji: '🦇' },
  { name: 'Skeleton', emoji: '💀' },
  { name: 'Thief', emoji: '🥷' },
  { name: 'Brute', emoji: '👹' },
  { name: 'Wraith', emoji: '👻' },
];

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function emptyMap(fill: TileType = 'wall'): TileType[][] {
  return Array.from({ length: MAP_H }, () => Array(MAP_W).fill(fill));
}

function emptyBool(): boolean[][] {
  return Array.from({ length: MAP_H }, () => Array(MAP_W).fill(false));
}

function roomOverlaps(rooms: Room[], r: Room, pad = 1): boolean {
  return rooms.some(
    (o) =>
      r.x < o.x + o.w + pad &&
      r.x + r.w + pad > o.x &&
      r.y < o.y + o.h + pad &&
      r.y + r.h + pad > o.y,
  );
}

function carveRoom(map: TileType[][], room: Room, region: SpdRegion, rng: () => number) {
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      if (rng() < region.waterChance) map[y][x] = 'water';
      else if (rng() < 0.06) map[y][x] = 'grass';
      else map[y][x] = 'floor';
    }
  }
}

function hCorridor(map: TileType[][], x1: number, x2: number, y: number) {
  const lo = Math.min(x1, x2);
  const hi = Math.max(x1, x2);
  for (let x = lo; x <= hi; x++) {
    if (map[y][x] === 'wall') map[y][x] = 'floor';
  }
}

function vCorridor(map: TileType[][], y1: number, y2: number, x: number) {
  const lo = Math.min(y1, y2);
  const hi = Math.max(y1, y2);
  for (let y = lo; y <= hi; y++) {
    if (map[y][x] === 'wall') map[y][x] = 'floor';
  }
}

function roomCenter(r: Room) {
  return { x: Math.floor(r.x + r.w / 2), y: Math.floor(r.y + r.h / 2) };
}

function floorTiles(map: TileType[][]): { x: number; y: number }[] {
  const tiles: { x: number; y: number }[] = [];
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const t = map[y][x];
      if (t === 'floor' || t === 'grass') tiles.push({ x, y });
    }
  }
  return tiles;
}

export function generateSpdLevel(
  depth: number,
  region: SpdRegion,
  playerMaxHp: number,
  seed = Date.now(),
): SpdLevel {
  const rng = mulberry32(seed + depth * 997);
  const map = emptyMap('wall');
  const rooms: Room[] = [];

  const targetRooms = 5 + Math.floor(rng() * 3);
  for (let i = 0; i < 60 && rooms.length < targetRooms; i++) {
    const w = 4 + Math.floor(rng() * 5);
    const h = 4 + Math.floor(rng() * 5);
    const x = 1 + Math.floor(rng() * (MAP_W - w - 2));
    const y = 1 + Math.floor(rng() * (MAP_H - h - 2));
    const room = { x, y, w, h };
    if (!roomOverlaps(rooms, room)) {
      carveRoom(map, room, region, rng);
      rooms.push(room);
    }
  }

  for (let i = 1; i < rooms.length; i++) {
    const a = roomCenter(rooms[i - 1]);
    const b = roomCenter(rooms[i]);
    if (rng() < 0.5) {
      hCorridor(map, a.x, b.x, a.y);
      vCorridor(map, a.y, b.y, b.x);
    } else {
      vCorridor(map, a.y, b.y, a.x);
      hCorridor(map, a.x, b.x, b.y);
    }
  }

  const first = roomCenter(rooms[0] ?? { x: 2, y: 2, w: 4, h: 4 });
  const last = roomCenter(rooms[rooms.length - 1] ?? first);
  map[last.y][last.x] = 'stairs_down';

  const enemyCount = 3 + depth + Math.floor(rng() * 3);
  const tiles = floorTiles(map).filter((t) => !(t.x === first.x && t.y === first.y));
  const enemies: SpdEnemy[] = [];

  for (let i = 0; i < enemyCount && tiles.length > 0; i++) {
    const idx = Math.floor(rng() * tiles.length);
    const pos = tiles.splice(idx, 1)[0];
    const kind = ENEMY_POOL[Math.floor(rng() * ENEMY_POOL.length)];
    const maxHp = 12 + depth * 6 + Math.floor(rng() * 8);
    enemies.push({
      id: `e-${depth}-${i}`,
      name: kind.name,
      emoji: kind.emoji,
      x: pos.x,
      y: pos.y,
      hp: maxHp,
      maxHp,
      damage: 3 + depth * 2,
    });
  }

  return {
    map,
    visible: emptyBool(),
    explored: emptyBool(),
    rooms,
    playerX: first.x,
    playerY: first.y,
    playerHp: playerMaxHp,
    playerMaxHp,
    depth,
    regionName: region.name,
    enemies,
    kills: 0,
    goldEarned: 0,
    expEarned: 0,
    message: `Floor ${depth} — ${region.name}. Tap tiles or WASD to move. Bump enemies to attack.`,
    gameOver: false,
    descended: false,
  };
}

export function isWalkable(map: TileType[][], x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return false;
  const t = map[y][x];
  return t === 'floor' || t === 'grass' || t === 'stairs_down' || t === 'door_open';
}
