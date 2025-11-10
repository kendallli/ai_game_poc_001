export enum SoldierState {
  Idle = "Idle",
  Patrol = "Patrol",
  Engage = "Engage",
  Retreat = "Retreat",
  Heal = "Heal",
}

export interface SoldierAiState {
  currentState: SoldierState;
  patrolTimer: number;
  targetEnemyId?: string;
}

export interface SoldierAction {
  type: 'move' | 'attack' | 'hold';
  targetId?: string;
  targetPosition?: { x: number; y: number };
}
