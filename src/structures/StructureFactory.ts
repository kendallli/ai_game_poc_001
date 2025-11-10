import { StructuresConfig, StructureArchetypeConfig } from '../config/types';
import { Structure, StructureType } from './types';
import { Position } from '../units/types';

export class StructureFactory {
  private nextId = 1;

  constructor(private config: StructuresConfig) {}

  createCastleCenter(position: Position): Structure {
    const archetype = this.config.castle.center;
    const level1Config = archetype.upgradeLevels.find(l => l.level === 1);

    const maxHealth = archetype.baseStats.maxHealth + (level1Config?.maxHealthBonus || 0);
    const armor = archetype.baseStats.armor + (level1Config?.armorBonus || 0);

    return {
      id: `structure_${this.nextId++}`,
      type: 'castle_center',
      archetypeId: archetype.id || 'castle_center',
      stats: {
        maxHealth,
        currentHealth: maxHealth,
        armor,
        level: 1,
      },
      position,
      underConstruction: false,
      constructionTicksRemaining: 0,
      ownerPlayerId: null,
    };
  }

  createCastleWall(position: Position): Structure {
    const archetype = this.config.castle.wallSegment;
    const level1Config = archetype.upgradeLevels.find(l => l.level === 1);

    const maxHealth = archetype.baseStats.maxHealth + (level1Config?.maxHealthBonus || 0);
    const armor = archetype.baseStats.armor + (level1Config?.armorBonus || 0);

    return {
      id: `structure_${this.nextId++}`,
      type: 'castle_wall',
      archetypeId: archetype.id || 'castle_wall',
      stats: {
        maxHealth,
        currentHealth: maxHealth,
        armor,
        level: 1,
      },
      position,
      underConstruction: false,
      constructionTicksRemaining: 0,
      ownerPlayerId: null,
    };
  }

  createBuildableStructure(
    archetypeId: string,
    position: Position,
    ownerPlayerId: string
  ): Structure {
    const archetype = this.config.buildableStructures[archetypeId];
    if (!archetype) {
      throw new Error(`Unknown buildable structure archetype: ${archetypeId}`);
    }

    const buildConfig = archetype.build;
    if (!buildConfig) {
      throw new Error(`Structure ${archetypeId} has no build config`);
    }

    const maxHealth = archetype.baseStats.maxHealth;
    const armor = archetype.baseStats.armor;

    return {
      id: `structure_${this.nextId++}`,
      type: 'buildable',
      archetypeId,
      stats: {
        maxHealth,
        currentHealth: 0, // Starts at 0, will be set to max when construction completes
        armor,
        level: 1,
      },
      position,
      underConstruction: true,
      constructionTicksRemaining: buildConfig.buildTimeTicks,
      ownerPlayerId,
    };
  }

  upgradeStructure(structure: Structure): void {
    const archetype = this.getArchetype(structure);
    const nextLevel = structure.stats.level + 1;
    const upgradeLevelConfig = archetype.upgradeLevels.find(l => l.level === nextLevel);

    if (!upgradeLevelConfig) {
      throw new Error(`No upgrade config for structure ${structure.id} level ${nextLevel}`);
    }

    structure.stats.level = nextLevel;
    structure.stats.maxHealth += upgradeLevelConfig.maxHealthBonus;
    structure.stats.armor += upgradeLevelConfig.armorBonus;
    // Optionally heal 50% of the bonus health
    structure.stats.currentHealth = Math.min(
      structure.stats.currentHealth + Math.floor(upgradeLevelConfig.maxHealthBonus * 0.5),
      structure.stats.maxHealth
    );
  }

  private getArchetype(structure: Structure): StructureArchetypeConfig {
    switch (structure.type) {
      case 'castle_center':
        return this.config.castle.center;
      case 'castle_wall':
        return this.config.castle.wallSegment;
      case 'buildable':
        return this.config.buildableStructures[structure.archetypeId];
      default:
        throw new Error(`Unknown structure type: ${structure.type}`);
    }
  }
}
