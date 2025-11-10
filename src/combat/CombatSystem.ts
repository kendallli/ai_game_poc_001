import { UnitRepository } from '../units';
import { EventBus } from '../core';
import { computeDamage, CombatConfig } from './damage';
import { StructureRepository } from '../structures/StructureRepository';

export class CombatSystem {
  private unitRepo: UnitRepository;
  private structureRepo?: StructureRepository;
  private eventBus: EventBus;
  private combatConfig: CombatConfig;
  private isTestMode: boolean;

  constructor(
    unitRepo: UnitRepository,
    eventBus: EventBus,
    combatConfig: CombatConfig,
    structureRepo?: StructureRepository,
    isTestMode: boolean = false
  ) {
    this.unitRepo = unitRepo;
    this.eventBus = eventBus;
    this.combatConfig = combatConfig;
    this.structureRepo = structureRepo;
    this.isTestMode = isTestMode;
  }

  applyAttack(attackerId: string, defenderId: string): void {
    // Try to get attacker as unit first, then structure
    let attacker = this.unitRepo.get(attackerId);
    let attackerStructure = this.structureRepo?.get(attackerId);
    const defender = this.unitRepo.get(defenderId);

    if (!defender || !defender.alive) {
      return;
    }

    // Validate attacker exists and is alive
    if (attacker && !attacker.alive) {
      return;
    }
    if (attackerStructure && attackerStructure.stats.currentHealth <= 0) {
      return;
    }
    if (!attacker && !attackerStructure) {
      return;
    }

    // Calculate damage
    let damage: number;
    if (attacker) {
      damage = computeDamage(attacker.stats, defender.stats, this.combatConfig);
    } else if (attackerStructure && attackerStructure.combat) {
      // Structure attack: use structure's combat damage directly
      damage = Math.max(1, attackerStructure.combat.damage - defender.stats.defense);
    } else {
      return;
    }

    const oldHp = defender.stats.hp;
    defender.stats.hp = Math.max(0, defender.stats.hp - damage);

    // Log combat in test mode
    if (this.isTestMode) {
      const attackerName = attacker?.name || (attackerStructure ? attackerStructure.archetypeId : attackerId);
      const defenderName = defender.name || `${defender.type}#${defenderId.substring(0, 4)}`;
      console.log(`[COMBAT] ${attackerName} hit ${defenderName} for ${damage} damage (hp ${oldHp} → ${defender.stats.hp})`);
    }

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
    const attackerStructure = this.structureRepo?.get(attackerId);
    const defender = this.unitRepo.get(defenderId);

    if (!defender || !defender.alive) {
      return false;
    }

    // Check if attacker is valid
    if (attacker && !attacker.alive) {
      return false;
    }
    if (attackerStructure && attackerStructure.stats.currentHealth <= 0) {
      return false;
    }
    if (!attacker && !attackerStructure) {
      return false;
    }

    let attackerPos: { x: number; y: number };
    let attackRange: number;

    if (attacker) {
      attackerPos = attacker.position;
      attackRange = attacker.stats.attackRange;
    } else if (attackerStructure && attackerStructure.combat) {
      attackerPos = attackerStructure.position;
      attackRange = attackerStructure.combat.range;
    } else {
      return false;
    }

    const dx = attackerPos.x - defender.position.x;
    const dy = attackerPos.y - defender.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    return distance <= attackRange;
  }

  private getDistance(pos1: { x: number; y: number }, pos2: { x: number; y: number }): number {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
}
