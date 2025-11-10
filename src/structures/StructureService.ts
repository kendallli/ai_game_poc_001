import { StructuresConfig, StructureArchetypeConfig } from '../config/types';
import { StructureRepository } from './StructureRepository';
import { StructureFactory } from './StructureFactory';
import { UnitRepository } from '../units/UnitRepository';
import { GoldEconomy } from '../economy/GoldEconomy';
import { Position } from '../units/types';

export interface BuildStructureRequest {
  requesterUnitId: string;
  archetypeId: string;
  position: Position;
}

export interface UpgradeStructureRequest {
  requesterUnitId: string;
  structureId: string;
}

export class StructureService {
  constructor(
    private config: StructuresConfig,
    private structureRepo: StructureRepository,
    private structureFactory: StructureFactory,
    private unitRepo: UnitRepository,
    private economy: GoldEconomy
  ) {}

  buildStructure(request: BuildStructureRequest): boolean {
    // Validate archetype exists
    const archetype = this.config.buildableStructures[request.archetypeId];
    if (!archetype || !archetype.build) {
      return false;
    }

    // Validate requester unit exists and is valid (player hero or champion)
    const requester = this.unitRepo.get(request.requesterUnitId);
    if (!requester || !requester.alive) {
      return false;
    }

    // Only champions can build structures (simplified logic)
    if (requester.type !== 'champion') {
      return false;
    }

    // Check and spend resources
    const goldCost = archetype.build.cost.gold || 0;
    if (this.economy.getGold() < goldCost) {
      return false;
    }

    // Deduct cost
    this.economy.add(-goldCost);

    // Create structure
    const structure = this.structureFactory.createBuildableStructure(
      request.archetypeId,
      request.position,
      request.requesterUnitId
    );

    this.structureRepo.add(structure);
    return true;
  }

  upgradeStructure(request: UpgradeStructureRequest): boolean {
    // Find structure
    const structure = this.structureRepo.get(request.structureId);
    if (!structure || structure.stats.currentHealth <= 0) {
      return false;
    }

    // Validate requester
    const requester = this.unitRepo.get(request.requesterUnitId);
    if (!requester || !requester.alive) {
      return false;
    }

    // Get archetype
    let archetype: StructureArchetypeConfig;
    if (structure.type === 'castle_center') {
      archetype = this.config.castle.center;
    } else if (structure.type === 'castle_wall') {
      archetype = this.config.castle.wallSegment;
    } else {
      archetype = this.config.buildableStructures[structure.archetypeId];
    }

    if (!archetype) {
      return false;
    }

    // Find next upgrade level
    const nextLevel = structure.stats.level + 1;
    const upgradeLevelConfig = archetype.upgradeLevels.find(l => l.level === nextLevel);
    if (!upgradeLevelConfig) {
      return false;
    }

    // Check and spend cost
    const goldCost = upgradeLevelConfig.cost.gold || 0;
    if (this.economy.getGold() < goldCost) {
      return false;
    }

    // Deduct cost
    this.economy.add(-goldCost);

    // Apply upgrade using factory method
    this.structureFactory.upgradeStructure(structure);
    this.structureRepo.update(structure);

    return true;
  }
}
