import { StructuresConfig } from '../config/types';
import { StructureRepository } from '../structures/StructureRepository';
import { StructureFactory } from '../structures/StructureFactory';
import { UpgradeStructureRequest, ActionResult } from './types';

export class UpgradeStructureHandler {
  constructor(
    private config: StructuresConfig,
    private structureRepository: StructureRepository,
    private structureFactory: StructureFactory
  ) {}

  handle(request: UpgradeStructureRequest): ActionResult {
    // 1. Get structure
    const structure = this.structureRepository.get(request.structureId);
    if (!structure) {
      return {
        success: false,
        message: 'Structure not found',
      };
    }

    // 2. Check structure is fully built
    if (structure.underConstruction) {
      return {
        success: false,
        message: 'Cannot upgrade structure while under construction',
      };
    }

    // 3. Get archetype to check upgrade availability
    const archetype = this.getArchetype(structure.archetypeId, structure.type);
    if (!archetype) {
      return {
        success: false,
        message: 'Structure archetype not found',
      };
    }

    // 4. Check if next level exists
    const nextLevel = structure.stats.level + 1;
    const upgradeLevelConfig = archetype.upgradeLevels.find((l: any) => l.level === nextLevel);
    if (!upgradeLevelConfig) {
      return {
        success: false,
        message: 'Structure is already at max level',
      };
    }

    // 5. Check resources (simplified - assume player has enough)
    const goldCost = upgradeLevelConfig.cost.gold || 0;
    console.log(`Upgrading ${archetype.displayName} to level ${nextLevel} for ${goldCost} gold`);

    // 6. Apply upgrade
    try {
      this.structureFactory.upgradeStructure(structure);
      this.structureRepository.update(structure);

      return {
        success: true,
        message: `${archetype.displayName} upgraded to level ${nextLevel}`,
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private getArchetype(archetypeId: string, structureType: string): any {
    if (structureType === 'castle_center') {
      return this.config.castle.center;
    }
    if (structureType === 'castle_wall') {
      return this.config.castle.wallSegment;
    }
    return this.config.buildableStructures[archetypeId];
  }
}
