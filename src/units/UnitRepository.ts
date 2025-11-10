import { Unit, UnitType } from './types';

export class UnitRepository {
  private units: Map<string, Unit> = new Map();

  add(unit: Unit): void {
    this.units.set(unit.id, unit);
  }

  get(id: string): Unit | undefined {
    return this.units.get(id);
  }

  getAll(): Unit[] {
    return Array.from(this.units.values());
  }

  getByType(type: UnitType): Unit[] {
    return this.getAll().filter((u) => u.type === type);
  }

  getAlive(): Unit[] {
    return this.getAll().filter((u) => u.alive);
  }

  getAliveByType(type: UnitType): Unit[] {
    return this.getAll().filter((u) => u.type === type && u.alive);
  }

  remove(id: string): void {
    this.units.delete(id);
  }

  update(unit: Unit): void {
    this.units.set(unit.id, unit);
  }
}
