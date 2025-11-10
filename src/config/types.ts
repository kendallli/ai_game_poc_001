import { TimePhase } from '../world/time';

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

export interface PersonalityConfig {
  bravery: number;
  empathy: number;
  greed: number;
  discipline: number;
  loyaltyToTown: number;
}

export interface ChampionArchetypeConfig {
  displayName: string;
  baseLevel: number;
  baseStats: UnitStatsConfig;
  personality?: PersonalityConfig;
  profileSummary?: string;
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

export interface PromotionConfig {
  soldierToChampion: {
    enabled: boolean;
    promotionMap: Record<string, string>;
    promotionCost: Record<string, number>;
  };
}

export interface UnitsConfig {
  soldiers: Record<string, SoldierArchetypeConfig>;
  champions: Record<string, ChampionArchetypeConfig>;
  enemies: Record<string, EnemyArchetypeConfig>;
  championsGlobal: ChampionsGlobalConfig;
  soldiersNaming: SoldiersNamingConfig;
  promotion: PromotionConfig;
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

export type StructureRole = "core" | "barrier" | "defensive";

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
  role: StructureRole;
  baseStats: StructureStatsConfig;
  blocksMovement?: boolean;
  combat?: {
    attackDamage: number;
    attackRange: number;
    attackCooldownTicks: number;
    targetPriority: string;
  };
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

export interface TimeConfig {
  dayTicks: number;
  nightTicks: number;
  startPhase: TimePhase;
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
  perEnemyRetreatedPenalty: number;
  repairCostPerHp: number;
  structureCosts: Record<string, Record<string, number>>;
  promotionCost: {
    soldierToChampion: number;
  };
}

export interface SpawnConfig {
  wavesPerNight: number;
  enemiesPerWave: number;
  spawnIntervalTicks: number;
  spawnPosition: { x: number; y: number };
  enemyTypes: Array<{ archetype: string; weight: number }>;
}

export interface BossConfig {
  archetype: string;
  firstPresenceNight: number;
  attackNights: number[];
  spawnPosition: { x: number; y: number };
  behaviorConfig: {
    defaultAggressiveness: number;
    defaultTargetPriority: 'walls' | 'units' | 'castle';
  };
}

export interface AiLlmTimeoutConfig {
  requestTimeoutMs: number;
  maxRetries: number;
}

export interface ChampionPlannerConfig {
  enabled: boolean;
  temperature: number;
  topP: number;
  maxTokens: number;
  maxMemories: number;
  maxRecentEvents: number;
  reevaluateIntervalTicks: number;
  maxPersonalityDeltaPerCall: number;
  maxRelationshipDeltaPerCall: number;
}

export interface ChatConfig {
  enabled: boolean;
  temperature: number;
  topP: number;
  maxTokens: number;
  maxRecentChatMessages: number;
}

export interface AiLlmPromptConfig {
  championPlannerSystem: string;
  championChatSystem: string;
}

export interface AiLlmConfig {
  provider: string;
  model: string;
  apiBaseUrl?: string;
  timeouts: AiLlmTimeoutConfig;
  championPlanner: ChampionPlannerConfig;
  chat: ChatConfig;
  prompts: AiLlmPromptConfig;
}

export interface Config {
  gameRules: GameRulesConfig;
  world: WorldConfig;
  units: UnitsConfig;
  aiSoldier: AiSoldierConfig;
  aiChampion: AiChampionConfig;
  networking: NetworkingConfig;
  structures: StructuresConfig;
  time: TimeConfig;
  gold: GoldConfig;
  spawns: SpawnConfig;
  boss: BossConfig;
  aiLlm: AiLlmConfig;
}
