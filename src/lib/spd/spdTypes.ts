/**
 * Shattered Pixel Dungeon–inspired roguelike engine (web adaptation).
 * Reference: https://github.com/00-Evan/shattered-pixel-dungeon
 */

export const TILE_PX = 16;
export const MAP_W = 32;
export const MAP_H = 26;

export type TileType =
  | 'wall'
  | 'floor'
  | 'stairs_down'
  | 'grass'
  | 'water'
  | 'door_closed'
  | 'door_open';

export interface Room {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SpdEnemy {
  id: string;
  name: string;
  emoji: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  damage: number;
}

export interface SpdLevel {
  map: TileType[][];
  visible: boolean[][];
  explored: boolean[][];
  rooms: Room[];
  playerX: number;
  playerY: number;
  playerHp: number;
  playerMaxHp: number;
  depth: number;
  regionName: string;
  enemies: SpdEnemy[];
  kills: number;
  goldEarned: number;
  expEarned: number;
  message: string;
  gameOver: boolean;
  descended: boolean;
}

export interface SpdRegion {
  id: string;
  name: string;
  floorColor: string;
  wallColor: string;
  accentColor: string;
  waterChance: number;
}

export const SPD_REGIONS: SpdRegion[] = [
  { id: 'sewers', name: 'Sewers', floorColor: '#3d4a2e', wallColor: '#1a2018', accentColor: '#5a6b40', waterChance: 0.08 },
  { id: 'prison', name: 'Prison', floorColor: '#4a4a52', wallColor: '#222228', accentColor: '#6a6a78', waterChance: 0.02 },
  { id: 'caves', name: 'Caves', floorColor: '#3a3028', wallColor: '#1a1410', accentColor: '#5a4838', waterChance: 0.05 },
  { id: 'city', name: 'City', floorColor: '#484040', wallColor: '#201818', accentColor: '#685858', waterChance: 0.03 },
  { id: 'halls', name: 'Halls', floorColor: '#38304a', wallColor: '#181420', accentColor: '#584a70', waterChance: 0.04 },
];

export function regionForDungeonLevel(dungeonLevel: number): SpdRegion {
  return SPD_REGIONS[(dungeonLevel - 1) % SPD_REGIONS.length];
}
