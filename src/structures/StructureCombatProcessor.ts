import { StructureRepository } from './StructureRepository';
import { UnitRepository } from '../units/UnitRepository';
import { CombatSystem } from '../combat/CombatSystem';
import { Structure } from './types';
import { Unit } from '../units/types';

export class StructureCombatProcessor {
  constructor(
    private structureRepo: StructureRepository,
    private unitRepo: UnitRepository,
    private combatSystem: CombatSystem
  ) {}

  tick(): void {
    const structures = this.structureRepo.getAll();

    for (const structure of structures) {
      // Skip if structure has no combat capability, is destroyed, or under construction
      if (!structure.combat || structure.stats.currentHealth <= 0 || structure.underConstruction) {
        continue;
      }

      // Count down cooldown
      if (structure.combat.cooldown > 0) {
        structure.combat.cooldown--;
        continue;
      }

      // Find target
      const target = this.findTarget(structure);
      if (!target) continue;

      // Attack target
      if (this.combatSystem.canAttack(structure.id, target.id)) {
        this.combatSystem.applyAttack(structure.id, target.id);
        structure.combat.cooldown = structure.combat.attackCooldownTicks;
      }
    }
  }

  private findTarget(structure: Structure): Unit | null {
    const enemies = this.unitRepo.getAliveByType('enemy');
    if (enemies.length === 0) return null;

    const inRange = enemies.filter(enemy => {
      const distance = this.getDistance(structure.position, enemy.position);
      return distance <= structure.combat!.range;
    });

    if (inRange.length === 0) return null;

    // Apply target priority
    switch (structure.combat!.targetPriority) {
      case 'nearest_enemy':
        return this.findNearest(structure, inRange);
      case 'strongest':
        return this.findStrongest(inRange);
      case 'weakest':
        return this.findWeakest(inRange);
      default:
        return inRange[0];
    }
  }

  private findNearest(structure: Structure, enemies: Unit[]): Unit {
    let nearest = enemies[0];
    let minDistance = this.getDistance(structure.position, nearest.position);

    for (const enemy of enemies) {
      const distance = this.getDistance(structure.position, enemy.position);
      if (distance < minDistance) {
        minDistance = distance;
        nearest = enemy;
      }
    }

    return nearest;
  }

  private findStrongest(enemies: Unit[]): Unit {
    let strongest = enemies[0];
    for (const enemy of enemies) {
      if (enemy.stats.hp > strongest.stats.hp) {
        strongest = enemy;
      }
    }
    return strongest;
  }

  private findWeakest(enemies: Unit[]): Unit {
    let weakest = enemies[0];
    for (const enemy of enemies) {
      if (enemy.stats.hp < weakest.stats.hp) {
        weakest = enemy;
      }
    }
    return weakest;
  }

  private getDistance(pos1: { x: number; y: number }, pos2: { x: number; y: number }): number {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Check if a position is blocked by a structure
   */
  isPositionBlocked(x: number, y: number): boolean {
    const structures = this.structureRepo.getAll();
    
    for (const structure of structures) {
      if (!structure.blocksMovement || structure.stats.currentHealth <= 0) {
        continue;
      }

      // Simple collision check (can be enhanced with actual hitboxes)
      const distance = this.getDistance(structure.position, { x, y });
      if (distance < 1.0) {
        return true;
      }
    }

    return false;
  }

  /**
   * Get all blocking structures (walls with HP > 0)
   */
  getBlockingStructures(): Structure[] {
    return this.structureRepo.getAll().filter(s => 
      s.blocksMovement && s.stats.currentHealth > 0
    );
  }
}
