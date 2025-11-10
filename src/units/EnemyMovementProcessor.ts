import { UnitRepository } from './UnitRepository';
import { WorldState, isNight } from '../world';
import { Unit } from './types';

/**
 * Moves enemies toward the castle during night phase
 */
export class EnemyMovementProcessor {
  constructor(
    private unitRepo: UnitRepository,
    private worldState: WorldState,
    private targetY: number = 0, // Castle is at y=0
    private isTestMode: boolean = false
  ) {}

  tick(): void {
    const time = this.worldState.getTime();

    // Only move during night
    if (!isNight(time)) {
      return;
    }

    const enemies = this.unitRepo.getAliveByType('enemy');

    for (const enemy of enemies) {
      this.moveEnemyTowardCastle(enemy);
    }
  }

  private moveEnemyTowardCastle(enemy: Unit): void {
    // Enemy moves toward castle (y = 0) from spawn (y = 15)
    const movement = enemy.stats.moveSpeed * 0.1; // Scale for per-tick movement

    if (enemy.position.y > this.targetY) {
      // Move forward (decrease y toward castle)
      enemy.position.y = Math.max(this.targetY, enemy.position.y - movement);

      // Update in repository
      this.unitRepo.update(enemy);

      if (this.isTestMode && Math.abs(enemy.position.y - this.targetY) < 0.1) {
        console.log(`[MOVEMENT] Enemy ${enemy.id} reached castle position`);
      }
    } else if (enemy.position.y < this.targetY) {
      // Move forward (increase y toward castle)
      enemy.position.y = Math.min(this.targetY, enemy.position.y + movement);

      // Update in repository
      this.unitRepo.update(enemy);

      if (this.isTestMode && Math.abs(enemy.position.y - this.targetY) < 0.1) {
        console.log(`[MOVEMENT] Enemy ${enemy.id} reached castle position`);
      }
    }
  }

  /**
   * Get distance of closest enemy to castle
   */
  getClosestEnemyDistance(): number {
    const enemies = this.unitRepo.getAliveByType('enemy');
    if (enemies.length === 0) return Infinity;

    let minDistance = Infinity;
    for (const enemy of enemies) {
      const distance = Math.abs(enemy.position.y - this.targetY);
      minDistance = Math.min(minDistance, distance);
    }
    return minDistance;
  }
}
