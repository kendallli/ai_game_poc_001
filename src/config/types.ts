export interface GameRulesConfig {
  tickRate: number;
  simulation: {
    maxTicks: number;
  };
  combat: {
    minDamage: number;
    attackDefenseFactor: number;
  };
}

export interface UnitStatsConfig {
  hp: number;
  attack: number;
  defense: number;
  attackRange: number;
  moveSpeed: number;
}

export interface SoldierArchetypeConfig {
  displayName: string;
  maxLevel: number;
  baseStats: UnitStatsConfig;
  growthPerLevel: Partial<UnitStatsConfig>;
}

export interface ChampionArchetypeConfig {
  displayName: string;
  baseLevel: number;
  baseStats: UnitStatsConfig;
}

export interface EnemyArchetypeConfig {
  displayName: string;
  baseStats: UnitStatsConfig;
}

export interface ChampionsGlobalConfig {
  maxChampions: number;
}

export interface SoldiersNamingConfig {
  firstNames: string[];
  lastNames: string[];
  format: {
    pattern: string;
  };
}

export interface UnitsConfig {
  soldiers: Record<string, SoldierArchetypeConfig>;
  champions: Record<string, ChampionArchetypeConfig>;
  enemies: Record<string, EnemyArchetypeConfig>;
  championsGlobal: ChampionsGlobalConfig;
  soldiersNaming: SoldiersNamingConfig;
  promotionMap: Record<string, string>;
}

export interface AiSoldierConfig {
  vision: { range: number };
  retreat: { hpThresholdRatio: number };
  heal: { healStationRadius: number };
  patrol: { waitTimeAtPoint: number };
}

export interface AiChampionConfig {
  intentions: {
    defaultIntention: string;
    reevaluateIntervalTicks: number;
  };
}

export interface Position {
  x: number;
  y: number;
}

export interface WorldConfig {
  town: {
    baseHealth: number;
    initialMorale: number;
  };
  gates: Record<string, { maxHealth: number }>;
  castle: {
    centerPosition: Position;
    wallPositions: Position[];
  };
}

export interface NetworkingServerConfig {
  host: string;
  port: number;
  maxClients: number;
  tickRate: number;
  maxMessagesPerTick: number;
}

export interface NetworkingProtocolConfig {
  snapshotIntervalTicks: number;
  diffIntervalTicks: number;
  compressionEnabled: boolean;
}

export interface PlayersConfig {
  maxPlayersPerGame: number;
}

export interface NetworkingConfig {
  server: NetworkingServerConfig;
  protocol: NetworkingProtocolConfig;
  players: PlayersConfig;
}

export interface StructureStatsConfig {
  maxHealth: number;
  armor: number;
}

export interface StructureUpgradeLevelConfig {
  level: number;
  maxHealthBonus: number;
  armorBonus: number;
  cost: Record<string, number>;
}

export interface BuildConfig {
  cost: Record<string, number>;
  buildTimeTicks: number;
}

export interface StructureArchetypeConfig {
  id?: string;
  displayName: string;
  baseStats: StructureStatsConfig;
  build?: BuildConfig;
  upgradeLevels: StructureUpgradeLevelConfig[];
  provides?: {
    visionRangeBonus?: number;
    attackSlotCount?: number;
  };
}

export interface StructuresConfig {
  castle: {
    center: StructureArchetypeConfig;
    wallSegment: StructureArchetypeConfig;
  };
  buildableStructures: Record<string, StructureArchetypeConfig>;
}

export interface Config {
  gameRules: GameRulesConfig;
  world: WorldConfig;
  units: UnitsConfig;
  aiSoldier: AiSoldierConfig;
  aiChampion: AiChampionConfig;
  networking: NetworkingConfig;
  structures: StructuresConfig;
}
