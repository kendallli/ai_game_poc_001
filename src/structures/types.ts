import { Position } from '../units/types';
import { StructureRole } from '../config/types';

export type StructureType = 'castle_center' | 'castle_wall' | 'buildable';

export interface StructureStats {
  maxHealth: number;
  currentHealth: number;
  armor: number;
  level: number;
}

export interface StructureCombatState {
  damage: number;
  range: number;
  attackCooldownTicks: number;
  cooldown: number;
  targetPriority: 'nearest_enemy' | 'strongest' | 'weakest';
}

export interface Structure {
  id: string;
  type: StructureType;
  archetypeId: string;
  role: StructureRole;
  stats: StructureStats;
  position: Position;
  underConstruction: boolean;
  constructionTicksRemaining: number;
  ownerPlayerId: string | null;
  blocksMovement: boolean;
  combat?: StructureCombatState;
}
