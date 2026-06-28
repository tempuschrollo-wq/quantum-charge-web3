import { generateSpdLevel, isWalkable } from '@/lib/spd/spdGenerator';
import type { SpdEnemy, SpdLevel, SpdRegion } from '@/lib/spd/spdTypes';
import { MAP_H, MAP_W } from '@/lib/spd/spdTypes';

const VIEW_RADIUS = 8;

function reveal(level: SpdLevel) {
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      level.visible[y][x] = false;
    }
  }
  for (let y = level.playerY - VIEW_RADIUS; y <= level.playerY + VIEW_RADIUS; y++) {
    for (let x = level.playerX - VIEW_RADIUS; x <= level.playerX + VIEW_RADIUS; x++) {
      if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) continue;
      const dx = x - level.playerX;
      const dy = y - level.playerY;
      if (dx * dx + dy * dy <= VIEW_RADIUS * VIEW_RADIUS) {
        level.visible[y][x] = true;
        level.explored[y][x] = true;
      }
    }
  }
}

function enemyAt(level: SpdLevel, x: number, y: number): SpdEnemy | undefined {
  return level.enemies.find((e) => e.x === x && e.y === y && e.hp > 0);
}

function attackEnemy(level: SpdLevel, enemy: SpdEnemy, damage: number): string {
  enemy.hp -= damage;
  if (enemy.hp <= 0) {
    level.kills += 1;
    const gold = 4 + level.depth * 2 + Math.floor(Math.random() * 4);
    const exp = 2 + level.depth + Math.floor(Math.random() * 3);
    level.goldEarned += gold;
    level.expEarned += exp;
    level.enemies = level.enemies.filter((e) => e.id !== enemy.id);
    return `Slain ${enemy.name}! +${gold}g +${exp}xp`;
  }
  return `Hit ${enemy.name} for ${damage}!`;
}

function enemyTurn(level: SpdLevel, playerDamage: number) {
  for (const enemy of level.enemies) {
    if (enemy.hp <= 0) continue;
    const dx = level.playerX - enemy.x;
    const dy = level.playerY - enemy.y;
    const dist = Math.abs(dx) + Math.abs(dy);
    if (dist === 1) {
      level.playerHp -= enemy.damage;
      if (level.playerHp <= 0) {
        level.playerHp = 0;
        level.gameOver = true;
        level.message = 'You died! Retreat to end the run.';
      } else {
        level.message = `${enemy.name} hits you for ${enemy.damage}!`;
      }
      continue;
    }
    if (dist < 10) {
      const nx = enemy.x + Math.sign(dx);
      const ny = enemy.y + Math.sign(dy);
      if (!enemyAt(level, nx, ny) && isWalkable(level.map, nx, ny) && !(nx === level.playerX && ny === level.playerY)) {
        if (Math.abs(dx) > Math.abs(dy)) enemy.x = nx;
        else enemy.y = ny;
      } else if (isWalkable(level.map, nx, enemy.y) && !enemyAt(level, nx, enemy.y)) {
        enemy.x = nx;
      } else if (isWalkable(level.map, enemy.x, ny) && !enemyAt(level, enemy.x, ny)) {
        enemy.y = ny;
      }
    }
  }
  void playerDamage;
}

export function createSpdRun(
  depth: number,
  region: SpdRegion,
  playerMaxHp: number,
  seed?: number,
): SpdLevel {
  const level = generateSpdLevel(depth, region, playerMaxHp, seed);
  reveal(level);
  return level;
}

export function movePlayer(level: SpdLevel, dx: number, dy: number, playerDamage: number): SpdLevel {
  if (level.gameOver) return level;
  const nx = level.playerX + dx;
  const ny = level.playerY + dy;
  if (!isWalkable(level.map, nx, ny)) {
    return { ...level, message: 'Blocked.' };
  }
  const foe = enemyAt(level, nx, ny);
  if (foe) {
    const msg = attackEnemy(level, foe, playerDamage);
    enemyTurn(level, playerDamage);
    reveal(level);
    return { ...level, message: msg };
  }
  level.playerX = nx;
  level.playerY = ny;
  if (level.map[ny][nx] === 'stairs_down') {
    level.descended = true;
    level.message = 'Stairs down — descend to continue (press > or Enter).';
  } else {
    level.message = '';
  }
  enemyTurn(level, playerDamage);
  reveal(level);
  return { ...level };
}

export function descendFloor(
  level: SpdLevel,
  region: SpdRegion,
  playerDamage: number,
): SpdLevel {
  const next = createSpdRun(level.depth + 1, region, level.playerHp, Date.now());
  next.kills = level.kills;
  next.goldEarned = level.goldEarned;
  next.expEarned = level.expEarned;
  next.message = `Descended to floor ${next.depth}.`;
  void playerDamage;
  return next;
}
