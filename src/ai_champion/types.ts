export interface ChampionAiState {
  currentIntention: string;
  ticksSinceLastReevaluation: number;
}

export interface ChampionAction {
  type: 'move' | 'attack' | 'hold' | 'defend';
  targetId?: string;
  targetPosition?: { x: number; y: number };
  gateId?: string;
}
