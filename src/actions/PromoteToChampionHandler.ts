import { UnitsConfig } from '../config/types';
import { UnitRepository } from '../units/UnitRepository';
import { UnitFactory } from '../units/UnitFactory';
import { ChampionRosterManager } from '../units/ChampionRosterManager';
import { PromoteToChampionRequest, ActionResult } from './types';

export class PromoteToChampionHandler {
  constructor(
    private config: UnitsConfig,
    private unitRepository: UnitRepository,
    private unitFactory: UnitFactory,
    private championRoster: ChampionRosterManager
  ) {}

  handle(request: PromoteToChampionRequest): ActionResult {
    // 1. Check soldier exists and is alive
    const soldier = this.unitRepository.get(request.soldierUnitId);
    if (!soldier || !soldier.alive) {
      return { success: false, message: 'Soldier not found or is dead' };
    }

    // 2. Check it's actually a soldier
    if (soldier.type !== 'soldier') {
      return { success: false, message: 'Unit is not a soldier' };
    }

    // 3. Check soldier can be promoted
    if (!soldier.canBePromoted) {
      return { success: false, message: 'Soldier has not reached max level' };
    }

    // 4. Check champion roster not full
    if (this.championRoster.isFull()) {
      return {
        success: false,
        message: `Champion roster full (${this.championRoster.getMaxChampions()} max)`,
      };
    }

    // 5. Determine champion archetype from promotion map
    const championArchetypeId = this.config.promotion.soldierToChampion.promotionMap[soldier.archetypeId];
    if (!championArchetypeId) {
      return {
        success: false,
        message: `No champion promotion available for ${soldier.archetypeId}`,
      };
    }

    // 6. Create champion unit (keep soldier's name with "Sir/Dame" prefix)
    const soldierName = soldier.name || 'Unknown';
    const championName = `Sir ${soldierName}`;

    const champion = this.unitFactory.createChampion(
      championArchetypeId,
      soldier.position,
      championName
    );

    // 7. Remove soldier from repository
    this.unitRepository.remove(soldier.id);

    // 8. Add champion to repository and roster
    this.unitRepository.add(champion);
    this.championRoster.addChampion(champion.id);

    return {
      success: true,
      message: `${soldierName} has been promoted to Champion!`,
    };
  }
}
