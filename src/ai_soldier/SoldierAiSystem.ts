import { UnitRepository, Unit, Position } from '../units';
import { AiSoldierConfig } from '../config';
import { SoldierState, SoldierAiState, SoldierAction } from './types';

export class SoldierAiSystem {
  private unitRepo: UnitRepository;
  private config: AiSoldierConfig;
  private soldierStates: Map<string, SoldierAiState> = new Map();
  private safeZone: Position = { x: 0, y: 0 };

  constructor(unitRepo: UnitRepository, config: AiSoldierConfig) {
    this.unitRepo = unitRepo;
    this.config = config;
  }

  tick(): void {
    const soldiers = this.unitRepo.getAliveByType('soldier');

    for (const soldier of soldiers) {
      this.ensureSoldierState(soldier.id);
      const action = this.decideSoldierAction(soldier);
      this.executeSoldierAction(soldier, action);
    }
  }

  private ensureSoldierState(soldierId: string): void {
    if (!this.soldierStates.has(soldierId)) {
      this.soldierStates.set(soldierId, {
        currentState: SoldierState.Idle,
        patrolTimer: 0,
      });
    }
  }

  private decideSoldierAction(soldier: Unit): SoldierAction {
    const state = this.soldierStates.get(soldier.id)!;
    const hpRatio = soldier.stats.hp / soldier.stats.maxHp;

    const nearbyEnemies = this.findNearbyEnemies(soldier);

    if (hpRatio <= this.config.retreat.hpThresholdRatio && state.currentState !== SoldierState.Heal) {
      state.currentState = SoldierState.Retreat;
      return { type: 'move', targetPosition: this.safeZone };
    }

    const distanceToSafeZone = this.getDistance(soldier.position, this.safeZone);
    if (state.currentState === SoldierState.Retreat && distanceToSafeZone <= this.config.heal.healStationRadius) {
      state.currentState = SoldierState.Heal;
      return { type: 'hold' };
    }

    if (nearbyEnemies.length > 0) {
      const closestEnemy = this.findClosestEnemy(soldier, nearbyEnemies);
      state.currentState = SoldierState.Engage;
      state.targetEnemyId = closestEnemy.id;

      const distance = this.getDistance(soldier.position, closestEnemy.position);
      if (distance <= soldier.stats.attackRange) {
        return { type: 'attack', targetId: closestEnemy.id };
      } else {
        return { type: 'move', targetPosition: closestEnemy.position };
      }
    }

    state.currentState = SoldierState.Patrol;
    state.patrolTimer += 1;

    if (state.patrolTimer >= this.config.patrol.waitTimeAtPoint) {
      state.patrolTimer = 0;
    }

    return { type: 'hold' };
  }

  private executeSoldierAction(soldier: Unit, action: SoldierAction): void {
    // Execution is handled by the caller (e.g., combat system, movement system)
    // This is just a placeholder for future movement logic
  }

  private findNearbyEnemies(soldier: Unit): Unit[] {
    const enemies = this.unitRepo.getAliveByType('enemy');
    return enemies.filter((enemy) => {
      const distance = this.getDistance(soldier.position, enemy.position);
      return distance <= this.config.vision.range;
    });
  }

  private findClosestEnemy(soldier: Unit, enemies: Unit[]): Unit {
    let closest = enemies[0];
    let minDistance = this.getDistance(soldier.position, closest.position);

    for (let i = 1; i < enemies.length; i++) {
      const distance = this.getDistance(soldier.position, enemies[i].position);
      if (distance < minDistance) {
        minDistance = distance;
        closest = enemies[i];
      }
    }

    return closest;
  }

  private getDistance(pos1: Position, pos2: Position): number {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  getSoldierAction(soldierId: string): SoldierAction | undefined {
    const soldier = this.unitRepo.get(soldierId);
    if (!soldier || !soldier.alive || soldier.type !== 'soldier') {
      return undefined;
    }

    this.ensureSoldierState(soldierId);
    return this.decideSoldierAction(soldier);
  }
}
