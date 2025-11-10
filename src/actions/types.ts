import { Position } from '../units/types';

export interface PromoteToChampionRequest {
  playerId: string;
  soldierUnitId: string;
}

export interface BuildStructureRequest {
  playerId: string;
  archetypeId: string;
  position: Position;
}

export interface UpgradeStructureRequest {
  playerId: string;
  structureId: string;
}

export interface ActionResult {
  success: boolean;
  message?: string;
}
