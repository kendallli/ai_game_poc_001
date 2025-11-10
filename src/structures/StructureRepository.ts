import { Structure, StructureType } from './types';
import { StructureRole } from '../config/types';

export class StructureRepository {
  private structures: Map<string, Structure> = new Map();

  add(structure: Structure): void {
    this.structures.set(structure.id, structure);
  }

  get(id: string): Structure | undefined {
    return this.structures.get(id);
  }

  getAll(): Structure[] {
    return Array.from(this.structures.values());
  }

  getByType(type: StructureType): Structure[] {
    return this.getAll().filter(s => s.type === type);
  }

  getByRole(role: StructureRole): Structure[] {
    return this.getAll().filter(s => s.role === role);
  }

  getAlive(): Structure[] {
    return this.getAll().filter(s => s.stats.currentHealth > 0);
  }

  remove(id: string): void {
    this.structures.delete(id);
  }

  update(structure: Structure): void {
    this.structures.set(structure.id, structure);
  }
}
