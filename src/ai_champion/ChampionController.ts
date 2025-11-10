import { UnitRepository, Unit, Position } from '../units';
import { AiChampionConfig } from '../config';
import { ChampionAiState, ChampionAction } from './types';

export class ChampionController {
  private unitRepo: UnitRepository;
  private config: AiChampionConfig;
  private championStates: Map<string, ChampionAiState> = new Map();
  private gatePositions: Map<string, Position> = new Map();

  constructor(unitRepo: UnitRepository, config: AiChampionConfig) {
    this.unitRepo = unitRepo;
    this.config = config;

    this.gatePositions.set('north', { x: 0, y: 10 });
    this.gatePositions.set('south', { x: 0, y: -10 });
  }

  tick(): void {
    const champions = this.unitRepo.getAliveByType('champion');

    for (const champion of champions) {
      this.ensureChampionState(champion.id);
      const action = this.decideChampionAction(champion);
      this.executeChampionAction(champion, action);
    }
  }

  private ensureChampionState(championId: string): void {
    if (!this.championStates.has(championId)) {
      this.championStates.set(championId, {
        currentIntention: this.config.intentions.defaultIntention,
        ticksSinceLastReevaluation: 0,
      });
    }
  }

  private decideChampionAction(champion: Unit): ChampionAction {
    const state = this.championStates.get(champion.id)!;

    state.ticksSinceLastReevaluation += 1;

    if (state.ticksSinceLastReevaluation >= this.config.intentions.reevaluateIntervalTicks) {
      state.ticksSinceLastReevaluation = 0;
      // In Phase 1, we just keep the default intention
      state.currentIntention = this.config.intentions.defaultIntention;
    }

    const enemies = this.unitRepo.getAliveByType('enemy');

    if (state.currentIntention === 'HOLD_LINE') {
      if (enemies.length > 0) {
        const closestEnemyToGate = this.findClosestEnemyToGate(enemies, 'north');
        const distance = this.getDistance(champion.position, closestEnemyToGate.position);

        if (distance <= champion.stats.attackRange) {
          return { type: 'attack', targetId: closestEnemyToGate.id };
        } else {
          return { type: 'move', targetPosition: closestEnemyToGate.position };
        }
      } else {
        const northGate = this.gatePositions.get('north')!;
        return { type: 'defend', gateId: 'north', targetPosition: northGate };
      }
    }

    return { type: 'hold' };
  }

  private executeChampionAction(champion: Unit, action: ChampionAction): void {
    // Execution is handled by the caller (e.g., combat system, movement system)
    // This is just a placeholder for future movement logic
  }

  private findClosestEnemyToGate(enemies: Unit[], gateId: string): Unit {
    const gatePosition = this.gatePositions.get(gateId) ?? { x: 0, y: 0 };

    let closest = enemies[0];
    let minDistance = this.getDistance(gatePosition, closest.position);

    for (let i = 1; i < enemies.length; i++) {
      const distance = this.getDistance(gatePosition, enemies[i].position);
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

  getChampionAction(championId: string): ChampionAction | undefined {
    const champion = this.unitRepo.get(championId);
    if (!champion || !champion.alive || champion.type !== 'champion') {
      return undefined;
    }

    this.ensureChampionState(championId);
    return this.decideChampionAction(champion);
  }
}
