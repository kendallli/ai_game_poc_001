import { Position } from '../units/types';

export type StructureType = 'castle_center' | 'castle_wall' | 'buildable';

export interface StructureStats {
  maxHealth: number;
  currentHealth: number;
  armor: number;
  level: number;
}

export interface Structure {
  id: string;
  type: StructureType;
  archetypeId: string;
  stats: StructureStats;
  position: Position;
  underConstruction: boolean;
  constructionTicksRemaining: number;
  ownerPlayerId: string | null;
}
