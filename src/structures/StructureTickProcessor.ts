import { StructureRepository } from './StructureRepository';
import { Structure } from './types';

export class StructureTickProcessor {
  constructor(private structureRepository: StructureRepository) {}

  tick(): void {
    const allStructures = this.structureRepository.getAll();

    for (const structure of allStructures) {
      if (structure.underConstruction) {
        this.processConstruction(structure);
      }
    }
  }

  private processConstruction(structure: Structure): void {
    structure.constructionTicksRemaining--;

    if (structure.constructionTicksRemaining <= 0) {
      // Construction complete
      structure.underConstruction = false;
      structure.constructionTicksRemaining = 0;
      structure.stats.currentHealth = structure.stats.maxHealth;

      console.log(`Structure ${structure.id} construction completed!`);
    }

    this.structureRepository.update(structure);
  }
}
