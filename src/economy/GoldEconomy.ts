import { PlayerEconomyState, GoldConfig, NightStats } from './types';
import { WorldState } from '../world';
import { StructureRepository } from '../structures/StructureRepository';
import { Unit } from '../units/types';

export class GoldEconomy {
  private economy: PlayerEconomyState;

  constructor(
    private config: GoldConfig,
    initialGold: number = 100
  ) {
    this.economy = {
      gold: initialGold,
      lastIncomeTick: 0,
    };
  }

  getState(): PlayerEconomyState {
    return this.economy;
  }

  getGold(): number {
    return this.economy.gold;
  }

  /**
   * Process passive income (if enabled)
   */
  tick(currentTick: number): void {
    if (this.config.baseIncomePerTick <= 0) return;

    const ticksSinceLastIncome = currentTick - this.economy.lastIncomeTick;
    if (ticksSinceLastIncome >= this.config.incomeIntervalTicks) {
      this.economy.gold += this.config.baseIncomePerTick;
      this.economy.lastIncomeTick = currentTick;
    }
  }

  /**
   * Award gold for killing an enemy
   */
  onEnemyKilled(enemy: Unit): number {
    const reward = this.config.killRewards[enemy.archetypeId] ?? 0;
    this.economy.gold += reward;
    return reward;
  }

  /**
   * Calculate and award night clear bonus
   */
  settleNight(
    worldState: WorldState,
    structureRepo: StructureRepository,
    nightStats: NightStats
  ): number {
    let bonus = this.config.nightClearBonus.base;

    // Count remaining walls
    const wallsRemaining = worldState.getTownState().castle.wallStructureIds.filter(id => {
      const wall = structureRepo.get(id);
      return wall && wall.stats.currentHealth > 0;
    }).length;

    // Get castle center HP percentage
    const castleCenter = structureRepo.get(worldState.getTownState().castle.centerStructureId);
    const castleHpPercent = castleCenter
      ? (castleCenter.stats.currentHealth / castleCenter.stats.maxHealth) * 100
      : 0;

    // Calculate bonuses
    bonus += wallsRemaining * this.config.nightClearBonus.perWallRemaining;
    bonus += castleHpPercent * this.config.nightClearBonus.perCastleHpPercent;

    const finalBonus = Math.floor(Math.max(0, bonus));
    this.economy.gold += finalBonus;

    return finalBonus;
  }

  /**
   * Check if player can afford a cost
   */
  canAfford(cost: number): boolean {
    return this.economy.gold >= cost;
  }

  /**
   * Deduct gold (returns true if successful)
   */
  spend(cost: number): boolean {
    if (!this.canAfford(cost)) return false;
    this.economy.gold -= cost;
    return true;
  }

  /**
   * Add gold
   */
  add(amount: number): void {
    this.economy.gold += amount;
  }

  /**
   * Get build cost for a structure
   */
  getBuildCost(structureType: string): number {
    return this.config.structureCosts[structureType]?.build ?? 0;
  }

  /**
   * Get upgrade cost for a structure at a specific level
   */
  getUpgradeCost(structureType: string, currentLevel: number): number {
    const costs = this.config.structureCosts[structureType];
    if (!costs) return 0;

    const upgradeKey = `upgrade_${currentLevel}`;
    return costs[upgradeKey] ?? 0;
  }

  /**
   * Get promotion cost
   */
  getPromotionCost(): number {
    return this.config.promotionCost.soldierToChampion;
  }

  /**
   * Calculate repair cost
   */
  getRepairCost(hpToRepair: number): number {
    return Math.ceil(hpToRepair * this.config.repairCostPerHp);
  }
}
