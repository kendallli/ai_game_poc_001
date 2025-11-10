export interface NightStats {
  enemiesSpawned: number;
  enemiesKilled: number;
  enemiesRetreated: number;
  enemiesEscaped: number;
  wallsRemaining: number;
  castleHpPercent: number;
  goldEarned: number;
}

export type WorldEvent =
  | { type: 'NightStarted'; dayIndex: number; tick: number }
  | { type: 'NightEnded'; dayIndex: number; tick: number; stats: NightStats }
  | { type: 'CastleFallen'; dayIndex: number; tick: number }
  | { type: 'GoldChanged'; gold: number; delta: number; reason: string; tick: number }
  | { type: 'WaveSpawned'; waveNumber: number; enemyCount: number; tick: number }
  | { type: 'BossSpotted'; dayIndex: number; tick: number }
  | { type: 'BossAttackStarted'; dayIndex: number; tick: number }
  | { type: 'BossDefeated'; dayIndex: number; tick: number }
  | { type: 'EnemiesRetreatedAtDawn'; count: number; dayIndex: number; tick: number };
