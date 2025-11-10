export type UnitType = "soldier" | "champion" | "enemy";

export interface UnitStats {
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  attackRange: number;
  moveSpeed: number;
}

export interface Position {
  x: number;
  y: number;
}

export interface Unit {
  id: string;
  type: UnitType;
  archetypeId: string;
  level: number;
  stats: UnitStats;
  position: Position;
  alive: boolean;
  name?: string;
  canBePromoted?: boolean;
}
