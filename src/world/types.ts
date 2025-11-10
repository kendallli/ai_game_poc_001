import { WorldTimeState } from './time';
import { PlayerEconomyState } from '../economy/types';

export interface GateState {
  id: string;
  maxHealth: number;
  currentHealth: number;
}

export interface CastleState {
  centerStructureId: string;
  wallStructureIds: string[];
}

export interface TownState {
  health: number;
  morale: number;
  gates: GateState[]; // Deprecated: kept for backward compatibility
  castle: CastleState;
  time: WorldTimeState;
  economy: PlayerEconomyState;
}
