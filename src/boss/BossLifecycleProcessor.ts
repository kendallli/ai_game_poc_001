import { WorldState, isNight } from '../world';
import { UnitFactory } from '../units/UnitFactory';
import { UnitRepository } from '../units/UnitRepository';
import { BossState, BossConfig, BossBehaviorState } from './types';
import { WorldEventBuffer } from '../events/WorldEventBuffer';

type VerboseLogger = (
  section: string,
  message: string,
  context?: Record<string, unknown>
) => void;

export class BossLifecycleProcessor {
  private bossState: BossState;
  private behaviorState: BossBehaviorState;
  private hasSpawnedThisNight: boolean = false;
  private verboseLog: VerboseLogger;

  constructor(
    private worldState: WorldState,
    private unitFactory: UnitFactory,
    private unitRepo: UnitRepository,
    private config: BossConfig,
    private eventBuffer: WorldEventBuffer,
    private isTestMode: boolean = false,
    verboseLog: VerboseLogger = () => {}
  ) {
    this.verboseLog = verboseLog;
    // Initialize boss state
    this.bossState = {
      phase: 'Dormant',
      unitId: null,
      firstSpottedNight: null,
      attackNights: config.attackNights,
      currentAttackNight: null,
      defeatedOnNight: null,
    };

    // Initialize behavior state for future AI
    this.behaviorState = {
      combatHistory: [],
      currentTactics: {
        aggressiveness: config.behaviorConfig.defaultAggressiveness,
        targetPriority: config.behaviorConfig.defaultTargetPriority,
      },
    };
  }

  getState(): BossState {
    return this.bossState;
  }

  getBehaviorState(): BossBehaviorState {
    return this.behaviorState;
  }

  tick(): void {
    const time = this.worldState.getTime();
    const currentNight = time.dayIndex;

    // Update phase based on current state
    this.updatePhase(currentNight);

    // Handle phase-specific logic
    switch (this.bossState.phase) {
      case 'Dormant':
        // Boss hasn't appeared yet
        break;

      case 'PresentButInactive':
        // Boss is present but not attacking
        // Could show in HUD as "watching" or "preparing"
        break;

      case 'ActiveAttack':
        // Boss is actively attacking
        if (isNight(time) && !this.hasSpawnedThisNight) {
          this.spawnBoss();
          this.hasSpawnedThisNight = true;
        }
        
        // Check if boss unit is defeated
        if (this.bossState.unitId) {
          const bossUnit = this.unitRepo.get(this.bossState.unitId);
          if (bossUnit && !bossUnit.alive) {
            this.defeatBoss(currentNight);
          }
        }
        break;

      case 'Defeated':
        // Boss is defeated, no further action
        break;
    }

    // Reset spawn flag when day starts
    if (!isNight(time)) {
      this.hasSpawnedThisNight = false;
    }
  }

  private updatePhase(currentNight: number): void {
    const time = this.worldState.getTime();

    // Skip if already defeated
    if (this.bossState.phase === 'Defeated') {
      return;
    }

    // Check if boss should become present
    if (
      this.bossState.phase === 'Dormant' &&
      currentNight >= this.config.firstPresenceNight &&
      isNight(time)
    ) {
      this.bossState.phase = 'PresentButInactive';
      this.bossState.firstSpottedNight = currentNight;
      
      this.eventBuffer.add({
        type: 'BossSpotted',
        dayIndex: currentNight,
        tick: time.tick,
      });
      this.verboseLog('BOSS', 'Boss spotted', {
        nightIndex: currentNight,
        tick: time.tick,
      });

      if (this.isTestMode) {
        console.log(`[BOSS] Warlord spotted on Night ${currentNight} - preparing for future assault`);
      }
    }

    // Check if boss should start attacking
    if (
      (this.bossState.phase === 'PresentButInactive' || this.bossState.phase === 'Dormant') &&
      this.bossState.attackNights.includes(currentNight) &&
      isNight(time)
    ) {
      this.bossState.phase = 'ActiveAttack';
      this.bossState.currentAttackNight = currentNight;
      
      this.eventBuffer.add({
        type: 'BossAttackStarted',
        dayIndex: currentNight,
        tick: time.tick,
      });
      this.verboseLog('BOSS', 'Boss attack started', {
        nightIndex: currentNight,
        tick: time.tick,
      });

      if (this.isTestMode) {
        console.log(`[BOSS] Warlord begins assault on Night ${currentNight}!`);
      }
    }

    // Reset to inactive when day starts (if not defeated)
    if (
      !isNight(time) &&
      this.bossState.phase === 'ActiveAttack' &&
      this.bossState.unitId
    ) {
      const bossUnit = this.unitRepo.get(this.bossState.unitId);
      if (bossUnit && bossUnit.alive) {
        // Boss survived the night, retreat
        bossUnit.alive = false; // Remove from field
        this.bossState.phase = 'PresentButInactive';
        this.bossState.unitId = null;
        
        if (this.isTestMode) {
          console.log(`[BOSS] Warlord retreats at dawn`);
        }
        this.verboseLog('BOSS', 'Boss retreated at dawn', {
          nightIndex: currentNight,
          tick: time.tick,
        });
      }
    }
  }

  private spawnBoss(): void {
    const time = this.worldState.getTime();
    
    const bossUnit = this.unitFactory.createEnemy(
      this.config.archetype,
      this.config.spawnPosition
    );

    this.unitRepo.add(bossUnit);
    this.bossState.unitId = bossUnit.id;

    if (this.isTestMode) {
      console.log(`[BOSS] Warlord spawned at (${this.config.spawnPosition.x}, ${this.config.spawnPosition.y}) - HP: ${bossUnit.stats.hp}`);
    }
    this.verboseLog('BOSS', 'Boss spawned', {
      unitId: bossUnit.id,
      position: this.config.spawnPosition,
      hp: bossUnit.stats.hp,
      tick: time.tick,
    });
  }

  private defeatBoss(currentNight: number): void {
    const time = this.worldState.getTime();
    
    this.bossState.phase = 'Defeated';
    this.bossState.defeatedOnNight = currentNight;

    this.eventBuffer.add({
      type: 'BossDefeated',
      dayIndex: currentNight,
      tick: time.tick,
    });

    if (this.isTestMode) {
      console.log(`[BOSS] Warlord has been defeated on Night ${currentNight}!`);
    }
    this.verboseLog('BOSS', 'Boss defeated', {
      nightIndex: currentNight,
      tick: time.tick,
    });

    // Record combat history for future AI analysis
    this.recordCombatHistory(currentNight);
  }

  private recordCombatHistory(nightIndex: number): void {
    // Placeholder for future AI to analyze
    // Could track: damage dealt, damage taken, walls destroyed, etc.
    this.behaviorState.combatHistory.push({
      nightIndex,
      damageDealt: 0, // TODO: Track from combat events
      damageTaken: 0, // TODO: Track from combat events
      wallsDestroyed: 0, // TODO: Track from structure events
      unitsKilled: 0, // TODO: Track from unit death events
    });
  }

  /**
   * Future AI hook: Adjust boss tactics based on combat history
   * This method can be called by an AI system to modify behavior
   */
  adjustTactics(aggressiveness: number, targetPriority: 'walls' | 'units' | 'castle'): void {
    // Clamp aggressiveness to valid range
    this.behaviorState.currentTactics.aggressiveness = Math.max(0, Math.min(1, aggressiveness));
    this.behaviorState.currentTactics.targetPriority = targetPriority;

    if (this.isTestMode) {
      console.log(`[BOSS AI] Tactics adjusted: aggression=${aggressiveness.toFixed(2)}, priority=${targetPriority}`);
    }
    this.verboseLog('BOSS', 'Boss tactics adjusted', {
      aggressiveness,
      targetPriority,
    });
  }

  /**
   * Future AI hook: Get combat analysis for AI decision making
   */
  getCombatAnalysis(): {
    totalNightsAttacked: number;
    totalDamageDealt: number;
    totalDamageTaken: number;
    averageWallsDestroyed: number;
  } {
    const history = this.behaviorState.combatHistory;
    
    return {
      totalNightsAttacked: history.length,
      totalDamageDealt: history.reduce((sum, h) => sum + h.damageDealt, 0),
      totalDamageTaken: history.reduce((sum, h) => sum + h.damageTaken, 0),
      averageWallsDestroyed: history.length > 0
        ? history.reduce((sum, h) => sum + h.wallsDestroyed, 0) / history.length
        : 0,
    };
  }
}
