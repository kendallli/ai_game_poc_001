import { UnitsConfig, UnitStatsConfig, SoldierArchetypeConfig } from '../config';
import { Unit, UnitStats, Position } from './types';
import { SoldierNameGenerator } from './SoldierNameGenerator';

export class UnitFactory {
  private config: UnitsConfig;
  private nextId: number = 1;
  private nameGenerator: SoldierNameGenerator;

  constructor(config: UnitsConfig, nameGenerator?: SoldierNameGenerator) {
    this.config = config;
    this.nameGenerator = nameGenerator || new SoldierNameGenerator(config.soldiersNaming, Math.random);
  }

  createSoldier(archetypeId: string, level: number, position: Position): Unit {
    const archetype = this.config.soldiers[archetypeId];
    if (!archetype) {
      throw new Error(`Unknown soldier archetype: ${archetypeId}`);
    }

    const stats = this.computeSoldierStats(archetype, level);
    const name = this.nameGenerator.nextName();
    const canBePromoted = level >= archetype.maxLevel;

    return {
      id: this.generateId(),
      type: 'soldier',
      archetypeId,
      level,
      stats,
      position,
      alive: true,
      name,
      canBePromoted,
    };
  }

  createChampion(archetypeId: string, position: Position, name?: string): Unit {
    const archetype = this.config.champions[archetypeId];
    if (!archetype) {
      throw new Error(`Unknown champion archetype: ${archetypeId}`);
    }

    const stats: UnitStats = {
      hp: archetype.baseStats.hp,
      maxHp: archetype.baseStats.hp,
      attack: archetype.baseStats.attack,
      defense: archetype.baseStats.defense,
      attackRange: archetype.baseStats.attackRange,
      moveSpeed: archetype.baseStats.moveSpeed,
    };

    return {
      id: this.generateId(),
      type: 'champion',
      archetypeId,
      level: archetype.baseLevel,
      stats,
      position,
      alive: true,
      name: name || archetype.displayName,
      canBePromoted: false,
    };
  }

  createEnemy(archetypeId: string, position: Position): Unit {
    const archetype = this.config.enemies[archetypeId];
    if (!archetype) {
      throw new Error(`Unknown enemy archetype: ${archetypeId}`);
    }

    const stats: UnitStats = {
      hp: archetype.baseStats.hp,
      maxHp: archetype.baseStats.hp,
      attack: archetype.baseStats.attack,
      defense: archetype.baseStats.defense,
      attackRange: archetype.baseStats.attackRange,
      moveSpeed: archetype.baseStats.moveSpeed,
    };

    return {
      id: this.generateId(),
      type: 'enemy',
      archetypeId,
      level: 1,
      stats,
      position,
      alive: true,
    };
  }

  private computeSoldierStats(archetype: SoldierArchetypeConfig, level: number): UnitStats {
    const levelsToApply = level - 1;

    const hp = archetype.baseStats.hp + (archetype.growthPerLevel.hp ?? 0) * levelsToApply;
    const attack = archetype.baseStats.attack + (archetype.growthPerLevel.attack ?? 0) * levelsToApply;
    const defense = archetype.baseStats.defense + (archetype.growthPerLevel.defense ?? 0) * levelsToApply;
    const attackRange = archetype.baseStats.attackRange + (archetype.growthPerLevel.attackRange ?? 0) * levelsToApply;
    const moveSpeed = archetype.baseStats.moveSpeed + (archetype.growthPerLevel.moveSpeed ?? 0) * levelsToApply;

    return {
      hp,
      maxHp: hp,
      attack,
      defense,
      attackRange,
      moveSpeed,
    };
  }

  private generateId(): string {
    return `unit_${this.nextId++}`;
  }
}
