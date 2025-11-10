import { Unit } from '../units/types';
import { TownState } from '../world/types';
import { UnitRepository } from '../units';
import { WorldState } from '../world';
import { Structure } from '../structures/types';
import { StructureRepository } from '../structures/StructureRepository';
import { WorldTimeState } from '../world/time';
import { PlayerEconomyState } from '../economy/types';
import { WorldEvent as InternalWorldEvent } from '../events/types';
import {
  SerializedUnit,
  SerializedStructure,
  SerializedTownState,
  SerializedWorldState,
  SerializedWorldDiff,
  SerializedWorldTime,
  SerializedEconomy,
  WorldEvent,
} from './protocol';

export function serializeUnit(unit: Unit): SerializedUnit {
  return {
    id: unit.id,
    type: unit.type,
    archetypeId: unit.archetypeId,
    hp: unit.stats.hp,
    maxHp: unit.stats.maxHp,
    position: { x: unit.position.x, y: unit.position.y },
    name: unit.name,
  };
}

export function serializeStructure(structure: Structure): SerializedStructure {
  return {
    id: structure.id,
    type: structure.type,
    archetypeId: structure.archetypeId,
    role: structure.role,
    position: { x: structure.position.x, y: structure.position.y },
    currentHealth: structure.stats.currentHealth,
    maxHealth: structure.stats.maxHealth,
    level: structure.stats.level,
    underConstruction: structure.underConstruction,
  };
}

export function serializeTime(time: WorldTimeState): SerializedWorldTime {
  return {
    tick: time.tick,
    dayIndex: time.dayIndex,
    phase: time.phase,
    phaseTick: time.phaseTick,
  };
}

export function serializeEconomy(economy: PlayerEconomyState): SerializedEconomy {
  return {
    gold: economy.gold,
  };
}

export function serializeTownState(townState: TownState): SerializedTownState {
  return {
    health: townState.health,
    morale: townState.morale,
    gates: townState.gates.map((gate) => ({
      id: gate.id,
      currentHealth: gate.currentHealth,
      maxHealth: gate.maxHealth,
    })),
  };
}

export function serializeWorldState(
  worldState: WorldState,
  unitRepository: UnitRepository,
  structureRepository: StructureRepository,
  tick: number,
  events: InternalWorldEvent[] = []
): SerializedWorldState {
  const allUnits = unitRepository.getAll();
  const serializedUnits = allUnits.map((unit: Unit) => serializeUnit(unit));

  const allStructures = structureRepository.getAll();
  const serializedStructures = allStructures.map((structure: Structure) => serializeStructure(structure));

  const townState = worldState.getTownState();

  return {
    tick,
    time: serializeTime(townState.time),
    economy: serializeEconomy(townState.economy),
    town: serializeTownState(townState),
    units: serializedUnits,
    structures: serializedStructures,
    events: events as WorldEvent[],
  };
}

export function createWorldDiff(
  prevUnits: Map<string, SerializedUnit>,
  currentUnits: SerializedUnit[],
  prevStructures: Map<string, SerializedStructure>,
  currentStructures: SerializedStructure[],
  prevTown: SerializedTownState,
  currentTown: SerializedTownState
): SerializedWorldDiff {
  const updatedUnits: SerializedUnit[] = [];
  const removedUnitIds: string[] = [];
  const currentUnitIds = new Set<string>();

  // Check for new or updated units
  for (const unit of currentUnits) {
    currentUnitIds.add(unit.id);
    const prevUnit = prevUnits.get(unit.id);

    if (!prevUnit || hasUnitChanged(prevUnit, unit)) {
      updatedUnits.push(unit);
    }
  }

  // Check for removed units
  for (const [unitId] of prevUnits) {
    if (!currentUnitIds.has(unitId)) {
      removedUnitIds.push(unitId);
    }
  }

  const updatedStructures: SerializedStructure[] = [];
  const removedStructureIds: string[] = [];
  const currentStructureIds = new Set<string>();

  // Check for new or updated structures
  for (const structure of currentStructures) {
    currentStructureIds.add(structure.id);
    const prevStructure = prevStructures.get(structure.id);

    if (!prevStructure || hasStructureChanged(prevStructure, structure)) {
      updatedStructures.push(structure);
    }
  }

  // Check for removed structures
  for (const [structureId] of prevStructures) {
    if (!currentStructureIds.has(structureId)) {
      removedStructureIds.push(structureId);
    }
  }

  // Check if town state changed
  const townChanged = hasTownChanged(prevTown, currentTown);

  return {
    updatedUnits,
    removedUnitIds,
    updatedStructures,
    removedStructureIds,
    town: townChanged ? currentTown : null,
  };
}

function hasStructureChanged(prev: SerializedStructure, current: SerializedStructure): boolean {
  return (
    prev.currentHealth !== current.currentHealth ||
    prev.level !== current.level ||
    prev.underConstruction !== current.underConstruction
  );
}

function hasUnitChanged(prev: SerializedUnit, current: SerializedUnit): boolean {
  return (
    prev.hp !== current.hp ||
    prev.position.x !== current.position.x ||
    prev.position.y !== current.position.y
  );
}

function hasTownChanged(prev: SerializedTownState, current: SerializedTownState): boolean {
  if (prev.health !== current.health || prev.morale !== current.morale) {
    return true;
  }

  if (prev.gates.length !== current.gates.length) {
    return true;
  }

  for (let i = 0; i < prev.gates.length; i++) {
    if (
      prev.gates[i].currentHealth !== current.gates[i].currentHealth ||
      prev.gates[i].maxHealth !== current.gates[i].maxHealth
    ) {
      return true;
    }
  }

  return false;
}

export class WorldStateTracker {
  private lastSnapshot: SerializedWorldState | null = null;
  private lastUnitMap: Map<string, SerializedUnit> = new Map();
  private lastStructureMap: Map<string, SerializedStructure> = new Map();

  updateSnapshot(snapshot: SerializedWorldState): void {
    this.lastSnapshot = snapshot;
    this.lastUnitMap.clear();
    this.lastStructureMap.clear();
    for (const unit of snapshot.units) {
      this.lastUnitMap.set(unit.id, unit);
    }
    for (const structure of snapshot.structures) {
      this.lastStructureMap.set(structure.id, structure);
    }
  }

  createDiff(currentSnapshot: SerializedWorldState): SerializedWorldDiff | null {
    if (!this.lastSnapshot) {
      return null;
    }

    return createWorldDiff(
      this.lastUnitMap,
      currentSnapshot.units,
      this.lastStructureMap,
      currentSnapshot.structures,
      this.lastSnapshot.town,
      currentSnapshot.town
    );
  }
}
