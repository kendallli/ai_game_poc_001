import { WorldConfig, TimeConfig, GoldConfig } from '../config';
import { GateState, TownState } from './types';
import { StructureFactory } from '../structures/StructureFactory';
import { StructureRepository } from '../structures/StructureRepository';
import { createTimeState, WorldTimeState } from './time';
import { GoldEconomy } from '../economy/GoldEconomy';

export class WorldState {
  private town: TownState;
  private structureFactory?: StructureFactory;
  private structureRepository?: StructureRepository;
  private goldEconomy: GoldEconomy;

  constructor(
    config: WorldConfig,
    timeConfig: TimeConfig,
    goldConfig: GoldConfig,
    structureFactory?: StructureFactory,
    structureRepository?: StructureRepository
  ) {
    this.goldEconomy = new GoldEconomy(goldConfig, 100);
    this.structureFactory = structureFactory;
    this.structureRepository = structureRepository;

    const gates: GateState[] = [];
    for (const [gateId, gateConfig] of Object.entries(config.gates)) {
      gates.push({
        id: gateId,
        maxHealth: gateConfig.maxHealth,
        currentHealth: gateConfig.maxHealth,
      });
    }

    // Initialize castle structures
    let castleStructureIds: { centerStructureId: string; wallStructureIds: string[] } = {
      centerStructureId: '',
      wallStructureIds: [],
    };

    if (structureFactory && structureRepository && config.castle) {
      // Create castle center
      const centerStructure = structureFactory.createCastleCenter(config.castle.centerPosition);
      structureRepository.add(centerStructure);
      castleStructureIds.centerStructureId = centerStructure.id;

      // Create wall segments
      for (const wallPos of config.castle.wallPositions) {
        const wallStructure = structureFactory.createCastleWall(wallPos);
        structureRepository.add(wallStructure);
        castleStructureIds.wallStructureIds.push(wallStructure.id);
      }
    }

    this.town = {
      health: config.town.baseHealth,
      morale: config.town.initialMorale,
      gates,
      castle: castleStructureIds,
      time: createTimeState(timeConfig),
      economy: this.goldEconomy.getState(),
    };
  }

  getTownState(): TownState {
    return this.town;
  }

  getTime(): WorldTimeState {
    return this.town.time;
  }

  getEconomy(): GoldEconomy {
    return this.goldEconomy;
  }

  applyDamageToGate(gateId: string, damage: number): void {
    const gate = this.town.gates.find((g) => g.id === gateId);
    if (gate) {
      gate.currentHealth = Math.max(0, gate.currentHealth - damage);
    }
  }

  applyDamageToTown(damage: number): void {
    this.town.health = Math.max(0, this.town.health - damage);
  }

  applyDamageToStructure(structureId: string, damage: number): void {
    if (!this.structureRepository) return;

    const structure = this.structureRepository.get(structureId);
    if (!structure) return;

    const actualDamage = Math.max(1, damage - structure.stats.armor);
    structure.stats.currentHealth = Math.max(0, structure.stats.currentHealth - actualDamage);
    this.structureRepository.update(structure);
  }

  isTownDefeated(): boolean {
    // Town is defeated if castle center is destroyed
    if (this.structureRepository && this.town.castle.centerStructureId) {
      const castleCenter = this.structureRepository.get(this.town.castle.centerStructureId);
      if (castleCenter && castleCenter.stats.currentHealth <= 0) {
        return true;
      }
    }
    // Fallback to town health for backward compatibility
    return this.town.health <= 0;
  }

  isGateDestroyed(gateId: string): boolean {
    const gate = this.town.gates.find((g) => g.id === gateId);
    return gate ? gate.currentHealth <= 0 : false;
  }

  getGate(gateId: string): GateState | undefined {
    return this.town.gates.find((g) => g.id === gateId);
  }
}
