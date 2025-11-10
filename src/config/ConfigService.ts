import * as fs from 'fs';
import * as path from 'path';
import * as YAML from 'yaml';
import {
  Config,
  GameRulesConfig,
  WorldConfig,
  UnitsConfig,
  AiSoldierConfig,
  AiChampionConfig,
  NetworkingConfig,
  StructuresConfig,
  TimeConfig,
  GoldConfig,
  SpawnConfig,
  BossConfig,
  AiLlmConfig,
} from './types';

export class ConfigService {
  private config: Config;

  constructor(configRootDir: string) {
    const baseDir = path.join(configRootDir, 'base');

    const gameRulesRaw = this.loadYaml(path.join(baseDir, 'game_rules.yml'));
    const worldRaw = this.loadYaml(path.join(baseDir, 'world.yml'));
    const unitsRaw = this.loadYaml(path.join(baseDir, 'units.yml'));
    const aiSoldierRaw = this.loadYaml(path.join(baseDir, 'ai_soldier.yml'));
    const aiChampionRaw = this.loadYaml(path.join(baseDir, 'ai_champion.yml'));
    const networkingRaw = this.loadYaml(path.join(baseDir, 'networking.yml'));
    const structuresRaw = this.loadYaml(path.join(baseDir, 'structures.yml'));
    const timeRaw = this.loadYaml(path.join(baseDir, 'time.yml'));
    const goldRaw = this.loadYaml(path.join(baseDir, 'gold.yml'));
    const spawnsRaw = this.loadYaml(path.join(baseDir, 'spawns.yml'));
    const bossRaw = this.loadYaml(path.join(baseDir, 'boss.yml'));
    const aiLlmRaw = this.loadYaml(path.join(baseDir, 'ai_llm.yml'));

    this.config = {
      gameRules: this.mapGameRules(gameRulesRaw),
      world: this.mapWorld(worldRaw),
      units: this.mapUnits(unitsRaw),
      aiSoldier: this.mapAiSoldier(aiSoldierRaw),
      aiChampion: this.mapAiChampion(aiChampionRaw),
      networking: this.mapNetworking(networkingRaw),
      structures: this.mapStructures(structuresRaw),
      time: this.mapTime(timeRaw),
      gold: this.mapGold(goldRaw),
      spawns: this.mapSpawns(spawnsRaw),
      boss: this.mapBoss(bossRaw),
      aiLlm: this.mapAiLlm(aiLlmRaw),
    };
  }

  get(): Config {
    return this.config;
  }

  private loadYaml(filePath: string): any {
    const fileContent = fs.readFileSync(filePath, 'utf8');
    return YAML.parse(fileContent);
  }

  private mapGameRules(raw: any): GameRulesConfig {
    return {
      tickRate: raw.tick_rate,
      simulation: {
        maxTicks: raw.simulation.max_ticks,
      },
      combat: {
        minDamage: raw.combat.min_damage,
        attackDefenseFactor: raw.combat.attack_defense_factor,
      },
    };
  }

  private mapWorld(raw: any): WorldConfig {
    return {
      town: {
        baseHealth: raw.town.base_health,
        initialMorale: raw.town.initial_morale,
      },
      gates: raw.gates,
      castle: {
        centerPosition: {
          x: raw.castle?.center_position?.x || 10,
          y: raw.castle?.center_position?.y || 10,
        },
        wallPositions: raw.castle?.wall_positions?.map((pos: any) => ({
          x: pos.x,
          y: pos.y,
        })) || [],
      },
    };
  }

  private mapUnits(raw: any): UnitsConfig {
    return {
      soldiers: this.mapSoldiers(raw.soldiers),
      champions: this.mapChampions(raw.champions),
      enemies: this.mapEnemies(raw.enemies),
      championsGlobal: {
        maxChampions: raw.champions_global?.max_champions || 10,
      },
      soldiersNaming: {
        firstNames: raw.soldiers_naming?.first_names || [],
        lastNames: raw.soldiers_naming?.last_names || [],
        format: {
          pattern: raw.soldiers_naming?.format?.pattern || '{first} {last}',
        },
      },
      promotion: {
        soldierToChampion: {
          enabled: raw.promotion?.soldier_to_champion?.enabled ?? true,
          promotionMap: raw.promotion?.soldier_to_champion?.promotion_map || {},
          promotionCost: raw.promotion?.soldier_to_champion?.promotion_cost || {},
        },
      },
    };
  }

  private mapSoldiers(raw: any): Record<string, any> {
    const result: Record<string, any> = {};
    for (const [key, value] of Object.entries(raw)) {
      const v = value as any;
      result[key] = {
        displayName: v.display_name,
        maxLevel: v.max_level,
        baseStats: {
          hp: v.base_stats.hp,
          attack: v.base_stats.attack,
          defense: v.base_stats.defense,
          attackRange: v.base_stats.attack_range,
          moveSpeed: v.base_stats.move_speed,
        },
        growthPerLevel: {
          hp: v.growth_per_level?.hp,
          attack: v.growth_per_level?.attack,
          defense: v.growth_per_level?.defense,
          attackRange: v.growth_per_level?.attack_range,
          moveSpeed: v.growth_per_level?.move_speed,
        },
      };
    }
    return result;
  }

  private mapChampions(raw: any): Record<string, any> {
    const result: Record<string, any> = {};
    for (const [key, value] of Object.entries(raw)) {
      const v = value as any;
      result[key] = {
        displayName: v.display_name,
        baseLevel: v.base_level,
        baseStats: {
          hp: v.base_stats.hp,
          attack: v.base_stats.attack,
          defense: v.base_stats.defense,
          attackRange: v.base_stats.attack_range,
          moveSpeed: v.base_stats.move_speed,
        },
        personality: v.personality ? {
          bravery: v.personality.bravery,
          empathy: v.personality.empathy,
          greed: v.personality.greed,
          discipline: v.personality.discipline,
          loyaltyToTown: v.personality.loyalty_to_town,
        } : undefined,
        profileSummary: v.profile_summary,
      };
    }
    return result;
  }

  private mapEnemies(raw: any): Record<string, any> {
    const result: Record<string, any> = {};
    for (const [key, value] of Object.entries(raw)) {
      const v = value as any;
      result[key] = {
        displayName: v.display_name,
        baseStats: {
          hp: v.base_stats.hp,
          attack: v.base_stats.attack,
          defense: v.base_stats.defense,
          attackRange: v.base_stats.attack_range,
          moveSpeed: v.base_stats.move_speed,
        },
      };
    }
    return result;
  }

  private mapAiSoldier(raw: any): AiSoldierConfig {
    return {
      vision: { range: raw.vision.range },
      retreat: { hpThresholdRatio: raw.retreat.hp_threshold_ratio },
      heal: { healStationRadius: raw.heal.heal_station_radius },
      patrol: { waitTimeAtPoint: raw.patrol.wait_time_at_point },
    };
  }

  private mapAiChampion(raw: any): AiChampionConfig {
    return {
      intentions: {
        defaultIntention: raw.intentions.default_intention,
        reevaluateIntervalTicks: raw.intentions.reevaluate_interval_ticks,
      },
    };
  }

  private mapNetworking(raw: any): NetworkingConfig {
    return {
      server: {
        host: raw.server.host,
        port: raw.server.port,
        maxClients: raw.server.max_clients,
        tickRate: raw.server.tick_rate,
        maxMessagesPerTick: raw.server.max_messages_per_tick,
      },
      protocol: {
        snapshotIntervalTicks: raw.protocol.snapshot_interval_ticks,
        diffIntervalTicks: raw.protocol.diff_interval_ticks,
        compressionEnabled: raw.protocol.compression_enabled,
      },
      players: {
        maxPlayersPerGame: raw.players.max_players_per_game,
      },
    };
  }

  private mapStructures(raw: any): StructuresConfig {
    return {
      castle: {
        center: this.mapStructureArchetype(raw.castle.center),
        wallSegment: this.mapStructureArchetype(raw.castle.wall_segment),
      },
      buildableStructures: this.mapBuildableStructures(raw.buildable_structures),
    };
  }

  private mapStructureArchetype(raw: any): any {
    return {
      id: raw.id,
      displayName: raw.display_name,
      role: raw.role || 'defensive',
      baseStats: {
        maxHealth: raw.base_stats.max_health,
        armor: raw.base_stats.armor,
      },
      blocksMovement: raw.blocks_movement ?? false,
      combat: raw.combat ? {
        attackDamage: raw.combat.attack_damage,
        attackRange: raw.combat.attack_range,
        attackCooldownTicks: raw.combat.attack_cooldown_ticks,
        targetPriority: raw.combat.target_priority,
      } : undefined,
      build: raw.build ? {
        cost: raw.build.cost,
        buildTimeTicks: raw.build.build_time_ticks,
      } : undefined,
      upgradeLevels: raw.upgrade_levels?.map((level: any) => ({
        level: level.level,
        maxHealthBonus: level.max_health_bonus,
        armorBonus: level.armor_bonus,
        cost: level.cost,
      })) || [],
      provides: raw.provides ? {
        visionRangeBonus: raw.provides.vision_range_bonus,
        attackSlotCount: raw.provides.attack_slot_count,
      } : undefined,
    };
  }

  private mapBuildableStructures(raw: any): Record<string, any> {
    const result: Record<string, any> = {};
    for (const [key, value] of Object.entries(raw)) {
      result[key] = this.mapStructureArchetype(value);
    }
    return result;
  }

  private mapTime(raw: any): TimeConfig {
    return {
      dayTicks: raw.time.day_ticks,
      nightTicks: raw.time.night_ticks,
      startPhase: raw.time.start_phase,
    };
  }

  private mapGold(raw: any): GoldConfig {
    return {
      baseIncomePerTick: raw.gold.base_income_per_tick,
      incomeIntervalTicks: raw.gold.income_interval_ticks,
      killRewards: raw.gold.kill_rewards,
      nightClearBonus: {
        base: raw.gold.night_clear_bonus.base,
        perWallRemaining: raw.gold.night_clear_bonus.per_wall_remaining,
        perCastleHpPercent: raw.gold.night_clear_bonus.per_castle_hp_percent,
      },
      perEnemyRetreatedPenalty: raw.gold.per_enemy_retreated_penalty,
      repairCostPerHp: raw.gold.repair_cost_per_hp,
      structureCosts: raw.gold.structure_costs,
      promotionCost: {
        soldierToChampion: raw.gold.promotion_cost.soldier_to_champion,
      },
    };
  }

  private mapSpawns(raw: any): SpawnConfig {
    return {
      wavesPerNight: raw.spawns.waves_per_night,
      enemiesPerWave: raw.spawns.enemies_per_wave,
      spawnIntervalTicks: raw.spawns.spawn_interval_ticks,
      spawnPosition: {
        x: raw.spawns.spawn_position.x,
        y: raw.spawns.spawn_position.y,
      },
      enemyTypes: raw.spawns.enemy_types.map((type: any) => ({
        archetype: type.archetype,
        weight: type.weight,
      })),
    };
  }

  private mapBoss(raw: any): BossConfig {
    return {
      archetype: raw.boss.archetype,
      firstPresenceNight: raw.boss.first_presence_night,
      attackNights: raw.boss.attack_nights,
      spawnPosition: {
        x: raw.boss.spawn_position.x,
        y: raw.boss.spawn_position.y,
      },
      behaviorConfig: {
        defaultAggressiveness: raw.boss.behavior_config.default_aggressiveness,
        defaultTargetPriority: raw.boss.behavior_config.default_target_priority,
      },
    };
  }

  private mapAiLlm(raw: any): AiLlmConfig {
    return {
      provider: raw.ai_llm.provider,
      model: raw.ai_llm.model,
      apiBaseUrl: raw.ai_llm.api_base_url,
      timeouts: {
        requestTimeoutMs: raw.ai_llm.timeouts.request_timeout_ms,
        maxRetries: raw.ai_llm.timeouts.max_retries,
      },
      championPlanner: {
        enabled: raw.ai_llm.champion_planner.enabled,
        temperature: raw.ai_llm.champion_planner.temperature,
        topP: raw.ai_llm.champion_planner.top_p,
        maxTokens: raw.ai_llm.champion_planner.max_tokens,
        maxMemories: raw.ai_llm.champion_planner.max_memories,
        maxRecentEvents: raw.ai_llm.champion_planner.max_recent_events,
        reevaluateIntervalTicks: raw.ai_llm.champion_planner.reevaluate_interval_ticks,
        maxPersonalityDeltaPerCall: raw.ai_llm.champion_planner.max_personality_delta_per_call,
        maxRelationshipDeltaPerCall: raw.ai_llm.champion_planner.max_relationship_delta_per_call,
      },
      chat: {
        enabled: raw.ai_llm.chat.enabled,
        temperature: raw.ai_llm.chat.temperature,
        topP: raw.ai_llm.chat.top_p,
        maxTokens: raw.ai_llm.chat.max_tokens,
        maxRecentChatMessages: raw.ai_llm.chat.max_recent_chat_messages,
      },
      prompts: {
        championPlannerSystem: raw.ai_llm.prompts.champion_planner_system,
        championChatSystem: raw.ai_llm.prompts.champion_chat_system,
      },
    };
  }
}
