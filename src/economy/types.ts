export interface PlayerEconomyState {
  gold: number;
  lastIncomeTick: number;
}

export interface GoldConfig {
  baseIncomePerTick: number;
  incomeIntervalTicks: number;
  killRewards: Record<string, number>;
  nightClearBonus: {
    base: number;
    perWallRemaining: number;
    perCastleHpPercent: number;
  };
  repairCostPerHp: number;
  structureCosts: Record<string, Record<string, number>>;
  promotionCost: {
    soldierToChampion: number;
  };
}

export interface NightStats {
  enemiesKilled: number;
  enemiesEscaped: number;
  wallsRemaining: number;
  castleHpPercent: number;
}
