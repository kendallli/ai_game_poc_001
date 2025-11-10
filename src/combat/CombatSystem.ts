import { UnitRepository } from '../units';
import { EventBus } from '../core';
import { computeDamage, CombatConfig } from './damage';

export class CombatSystem {
  private unitRepo: UnitRepository;
  private eventBus: EventBus;
  private combatConfig: CombatConfig;

  constructor(unitRepo: UnitRepository, eventBus: EventBus, combatConfig: CombatConfig) {
    this.unitRepo = unitRepo;
    this.eventBus = eventBus;
    this.combatConfig = combatConfig;
  }

  applyAttack(attackerId: string, defenderId: string): void {
    const attacker = this.unitRepo.get(attackerId);
    const defender = this.unitRepo.get(defenderId);

    if (!attacker || !defender || !attacker.alive || !defender.alive) {
      return;
    }

    const damage = computeDamage(attacker.stats, defender.stats, this.combatConfig);

    defender.stats.hp = Math.max(0, defender.stats.hp - damage);

    this.eventBus.publish('UnitDamaged', {
      attackerId,
      defenderId,
      damage,
      remainingHp: defender.stats.hp,
    });

    if (defender.stats.hp <= 0) {
      defender.alive = false;
      this.eventBus.publish('UnitDied', {
        unitId: defenderId,
        killerId: attackerId,
      });
    }

    this.unitRepo.update(defender);
  }

  canAttack(attackerId: string, defenderId: string): boolean {
    const attacker = this.unitRepo.get(attackerId);
    const defender = this.unitRepo.get(defenderId);

    if (!attacker || !defender || !attacker.alive || !defender.alive) {
      return false;
    }

    const distance = this.getDistance(attacker.position, defender.position);
    return distance <= attacker.stats.attackRange;
  }

  private getDistance(pos1: { x: number; y: number }, pos2: { x: number; y: number }): number {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
}
