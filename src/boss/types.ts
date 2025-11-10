export type BossPhase = 'Dormant' | 'PresentButInactive' | 'ActiveAttack' | 'Defeated';

export interface BossState {
  phase: BossPhase;
  unitId: string | null;
  firstSpottedNight: number | null;
  attackNights: number[];
  currentAttackNight: number | null;
  defeatedOnNight: number | null;
}

export interface BossBehaviorState {
  combatHistory: {
    nightIndex: number;
    damageDealt: number;
    damageTaken: number;
    wallsDestroyed: number;
    unitsKilled: number;
  }[];
  currentTactics: {
    aggressiveness: number; // 0-1, for future AI
    targetPriority: 'walls' | 'units' | 'castle'; // for future AI
  };
}

export interface BossConfig {
  archetype: string; // enemy archetype ID from units.yml
  firstPresenceNight: number;
  attackNights: number[];
  spawnPosition: { x: number; y: number };
  behaviorConfig: {
    defaultAggressiveness: number;
    defaultTargetPriority: 'walls' | 'units' | 'castle';
  };
}

export interface BossArchetypeConfig {
  displayName: string;
  baseStats: {
    hp: number;
    attack: number;
    defense: number;
    attackRange: number;
    moveSpeed: number;
  };
  equipment: {
    armor: string;
    weapon: string;
  };
}
