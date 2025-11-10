import { WorldState, isNight } from '../world';
import { UnitFactory } from '../units/UnitFactory';
import { UnitRepository } from '../units/UnitRepository';
import { SpawnConfig } from './types';
import { WorldEventBuffer } from '../events/WorldEventBuffer';

type VerboseLogger = (
  section: string,
  message: string,
  context?: Record<string, unknown>
) => void;

export class EnemySpawnProcessor {
  private currentNightIndex: number = -1;
  private wavesSpawnedThisNight: number = 0;
  private ticksSinceLastWave: number = 0;
  private isTestMode: boolean;
  private onSpawnCallback?: (count: number) => void;
  private verboseLog: VerboseLogger;

  constructor(
    private worldState: WorldState,
    private unitFactory: UnitFactory,
    private unitRepo: UnitRepository,
    private config: SpawnConfig,
    private eventBuffer: WorldEventBuffer,
    isTestMode: boolean = false,
    verboseLog: VerboseLogger = () => {}
  ) {
    this.isTestMode = isTestMode;
    this.verboseLog = verboseLog;
  }
  
  setOnSpawnCallback(callback: (count: number) => void): void {
    this.onSpawnCallback = callback;
  }

  tick(): void {
    const time = this.worldState.getTime();

    // Check if we entered a new night
    if (isNight(time) && time.dayIndex !== this.currentNightIndex) {
      this.currentNightIndex = time.dayIndex;
      this.wavesSpawnedThisNight = 0;
      this.ticksSinceLastWave = 0;
      
      if (this.isTestMode) {
        console.log(`[SPAWN] Night ${this.currentNightIndex} started - preparing ${this.config.wavesPerNight} waves`);
      }
      this.verboseLog('SPAWN', 'Night began for enemy spawning', {
        nightIndex: this.currentNightIndex,
        wavesPerNight: this.config.wavesPerNight,
      });
    }

    // Only spawn during night
    if (!isNight(time)) {
      return;
    }

    // Check if we've spawned all waves for this night
    if (this.wavesSpawnedThisNight >= this.config.wavesPerNight) {
      return;
    }

    this.ticksSinceLastWave++;

    // Check if it's time to spawn next wave
    if (this.ticksSinceLastWave >= this.config.spawnIntervalTicks) {
      this.spawnWave();
      this.wavesSpawnedThisNight++;
      this.ticksSinceLastWave = 0;
    }
  }

  private spawnWave(): void {
    const spawnedUnits: string[] = [];

    this.verboseLog('SPAWN', 'Spawning enemy wave', {
      nightIndex: this.currentNightIndex,
      waveNumber: this.wavesSpawnedThisNight + 1,
      enemiesPerWave: this.config.enemiesPerWave,
      spawnPosition: this.config.spawnPosition,
    });

    for (let i = 0; i < this.config.enemiesPerWave; i++) {
      const enemyType = this.selectEnemyType();
      const offset = (i - Math.floor(this.config.enemiesPerWave / 2)) * 2;
      
      const enemy = this.unitFactory.createEnemy(
        enemyType,
        {
          x: this.config.spawnPosition.x + offset,
          y: this.config.spawnPosition.y,
        }
      );

      this.unitRepo.add(enemy);
      spawnedUnits.push(enemy.id);
    }

    const time = this.worldState.getTime();
    
    // Emit wave spawned event
    this.eventBuffer.add({
      type: 'WaveSpawned',
      waveNumber: this.wavesSpawnedThisNight + 1,
      enemyCount: this.config.enemiesPerWave,
      tick: time.tick,
    });

    if (this.isTestMode) {
      console.log(`[SPAWN] Wave ${this.wavesSpawnedThisNight + 1}/${this.config.wavesPerNight}: Spawned ${this.config.enemiesPerWave} enemies at tick ${time.tick}`);
    }
    
    // Notify callback of spawn count
    if (this.onSpawnCallback) {
      this.onSpawnCallback(this.config.enemiesPerWave);
    }

    this.verboseLog('SPAWN', 'Wave spawn complete', {
      waveNumber: this.wavesSpawnedThisNight + 1,
      enemyIds: spawnedUnits,
      tick: time.tick,
    });
  }

  private selectEnemyType(): string {
    const totalWeight = this.config.enemyTypes.reduce((sum, type) => sum + type.weight, 0);
    let random = Math.random() * totalWeight;

    for (const type of this.config.enemyTypes) {
      random -= type.weight;
      if (random <= 0) {
        return type.archetype;
      }
    }

    return this.config.enemyTypes[0].archetype;
  }
}
