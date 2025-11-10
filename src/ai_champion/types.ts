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

export interface Personality {
  bravery: number;        // [0,1]
  empathy: number;        // [0,1]
  greed: number;          // [0,1]
  discipline: number;     // [0,1]
  loyaltyToTown: number;  // [0,1]
}

export interface RelationshipMetrics {
  trust?: number;         // [0,1]
  respect?: number;       // [0,1]
  rivalry?: number;       // [0,1]
}

export interface ChampionMeta {
  unitId: string;
  name: string;
  personality: Personality;
  relationships: Record<string, RelationshipMetrics>; // keyed by playerId or other champion ids
  profileSummary: string; // short text summary
  lastPlannerTick: number; // for tracking when to reevaluate
  currentIntention: string; // current tactical intention
}
