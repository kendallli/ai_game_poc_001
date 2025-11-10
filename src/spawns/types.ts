export interface SpawnConfig {
  wavesPerNight: number;
  enemiesPerWave: number;
  spawnIntervalTicks: number;
  spawnPosition: { x: number; y: number };
  enemyTypes: Array<{ archetype: string; weight: number }>;
}
