import { StructuresConfig } from '../config/types';
import { StructureRepository } from '../structures/StructureRepository';
import { StructureFactory } from '../structures/StructureFactory';
import { BuildStructureRequest, ActionResult } from './types';

export class BuildStructureHandler {
  constructor(
    private config: StructuresConfig,
    private structureRepository: StructureRepository,
    private structureFactory: StructureFactory
  ) {}

  handle(request: BuildStructureRequest): ActionResult {
    // 1. Check archetype exists
    const archetype = this.config.buildableStructures[request.archetypeId];
    if (!archetype) {
      return {
        success: false,
        message: `Unknown structure type: ${request.archetypeId}`,
      };
    }

    // 2. Check build config exists
    if (!archetype.build) {
      return {
        success: false,
        message: `Structure ${request.archetypeId} cannot be built`,
      };
    }

    // 3. Check resources (for now, just assume player has enough gold)
    // In a full implementation, you'd check player gold here
    const goldCost = archetype.build.cost.gold || 0;
    // TODO: Implement resource checking when resource system is added
    // For now, we'll just log it
    console.log(`Building ${archetype.displayName} for ${goldCost} gold`);

    // 4. Create structure
    try {
      const structure = this.structureFactory.createBuildableStructure(
        request.archetypeId,
        request.position,
        request.playerId
      );

      // 5. Add to repository
      this.structureRepository.add(structure);

      return {
        success: true,
        message: `Construction of ${archetype.displayName} started at (${request.position.x}, ${request.position.y})`,
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
