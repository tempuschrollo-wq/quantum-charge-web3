import { useCallback, useEffect, useRef, useState } from 'react';
import { descendFloor, createSpdRun, movePlayer } from '@/lib/spd/spdEngine';
import { drawSpdLevel } from '@/lib/spd/spdRenderer';
import { regionForDungeonLevel } from '@/lib/spd/spdTypes';
import { MAP_H, MAP_W, TILE_PX } from '@/lib/spd/spdTypes';
import { PixelButton } from '@/components/ui/PixelButton';
import { getArchetype } from '@/utils/archetype';
import { applyFoodBuffToStats } from '@/utils/buffs';
import type { Player } from '@/types';

interface SpdDungeonGameProps {
  dungeonLevel: number;
  player: Player;
  targetDepth: number;
  onRunUpdate: (payload: { kills: number; gold: number; exp: number }) => void;
  onComplete: (payload: { kills: number; gold: number; exp: number; depth: number }) => void;
  onAbandon: () => void;
  onDeath: () => void;
}

function playerDamage(player: Player): number {
  if (!player.baseStats || !player.archetype) return 8;
  const stats = applyFoodBuffToStats(player.baseStats, player.activeFoodBuff);
  const arch = player.archetype;
  if (arch === 'mage') return Math.floor(stats.intelligence * 0.9 + stats.attack * 0.3);
  if (arch === 'archer') return Math.floor(stats.agility * 0.7 + stats.attack * 0.5);
  return Math.floor(stats.attack * 0.9 + stats.defense * 0.2);
}

export function SpdDungeonGame({
  dungeonLevel,
  player,
  targetDepth,
  onRunUpdate,
  onComplete,
  onAbandon,
  onDeath,
}: SpdDungeonGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const region = regionForDungeonLevel(dungeonLevel);
  const arch = player.archetype ? getArchetype(player.archetype) : null;
  const heroEmoji = arch?.icon ?? '🧙';
  const dmg = playerDamage(player);
  const maxHp = 40 + (player.baseStats?.defense ?? 5) * 2;

  const [level, setLevel] = useState(() => createSpdRun(1, region, maxHp));
  const [focused, setFocused] = useState(false);
  const levelRef = useRef(level);
  levelRef.current = level;

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawSpdLevel(ctx, levelRef.current, region, heroEmoji);
  }, [region, heroEmoji]);

  useEffect(() => {
    paint();
  }, [level, paint]);

  const applyMove = useCallback(
    (dx: number, dy: number) => {
      const next = movePlayer({ ...levelRef.current }, dx, dy, dmg);
      setLevel(next);
      onRunUpdate({ kills: next.kills, gold: next.goldEarned, exp: next.expEarned });
      if (next.gameOver) onDeath();
    },
    [dmg, onRunUpdate, onDeath],
  );

  const handleDescend = useCallback(() => {
    const cur = levelRef.current;
    if (!cur.descended) return;
    if (cur.depth >= targetDepth) {
      onComplete({ kills: cur.kills, gold: cur.goldEarned, exp: cur.expEarned, depth: cur.depth });
      return;
    }
    const next = descendFloor(cur, region, dmg);
    setLevel(next);
    onRunUpdate({ kills: next.kills, gold: next.goldEarned, exp: next.expEarned });
  }, [region, dmg, targetDepth, onComplete, onRunUpdate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!focused) return;
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') applyMove(0, -1);
      else if (k === 's' || k === 'arrowdown') applyMove(0, 1);
      else if (k === 'a' || k === 'arrowleft') applyMove(-1, 0);
      else if (k === 'd' || k === 'arrowright') applyMove(1, 0);
      else if (k === 'enter' || k === '.' || k === '>') handleDescend();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focused, applyMove, handleDescend]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setFocused(true);
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = (MAP_W * TILE_PX) / rect.width;
    const scaleY = (MAP_H * TILE_PX) / rect.height;
    const tx = Math.floor(((e.clientX - rect.left) * scaleX) / TILE_PX);
    const ty = Math.floor(((e.clientY - rect.top) * scaleY) / TILE_PX);
    const cur = levelRef.current;
    const dx = Math.sign(tx - cur.playerX);
    const dy = Math.sign(ty - cur.playerY);
    if (dx === 0 && dy === 0) {
      if (cur.map[cur.playerY][cur.playerX] === 'stairs_down') handleDescend();
      return;
    }
    if (Math.abs(tx - cur.playerX) > Math.abs(ty - cur.playerY)) applyMove(dx, 0);
    else applyMove(0, dy);
  };

  return (
    <div className="spd-dungeon">
      <div className="spd-dungeon__hud raven-panel">
        <div>
          <p className="spd-dungeon__title">
            {region.name} · Floor {level.depth}/{targetDepth}
          </p>
          <p className="spd-dungeon__msg">{level.message || 'Explore. Bump enemies to fight.'}</p>
        </div>
        <div className="spd-dungeon__stats">
          <span>HP {level.playerHp}/{level.playerMaxHp}</span>
          <span>Kills {level.kills}</span>
          <span>Gold +{level.goldEarned}</span>
        </div>
      </div>

      <div
        className={`spd-dungeon__viewport ${focused ? 'spd-dungeon__viewport--focused' : ''}`}
        onFocus={() => setFocused(true)}
        tabIndex={0}
      >
        <canvas
          ref={canvasRef}
          width={MAP_W * TILE_PX}
          height={MAP_H * TILE_PX}
          className="spd-dungeon__canvas"
          onClick={handleCanvasClick}
        />
        {!focused && (
          <div className="spd-dungeon__focus-hint">
            <p>Click map to focus</p>
            <p>WASD move · Bump mobs · Enter on stairs</p>
          </div>
        )}
      </div>

      <div className="spd-dungeon__actions">
        {level.descended && (
          <PixelButton variant="primary" onClick={handleDescend}>
            {level.depth >= targetDepth ? 'COMPLETE RUN' : 'DESCEND ▼'}
          </PixelButton>
        )}
        <PixelButton variant="default" onClick={onAbandon}>
          ABANDON RUN
        </PixelButton>
      </div>

      <p className="spd-dungeon__credit">
        Roguelike adapted from{' '}
        <a href="https://github.com/00-Evan/shattered-pixel-dungeon" target="_blank" rel="noreferrer">
          Shattered Pixel Dungeon
        </a>
      </p>
    </div>
  );
}
