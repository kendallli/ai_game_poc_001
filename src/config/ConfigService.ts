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

    this.config = {
      gameRules: this.mapGameRules(gameRulesRaw),
      world: this.mapWorld(worldRaw),
      units: this.mapUnits(unitsRaw),
      aiSoldier: this.mapAiSoldier(aiSoldierRaw),
      aiChampion: this.mapAiChampion(aiChampionRaw),
      networking: this.mapNetworking(networkingRaw),
      structures: this.mapStructures(structuresRaw),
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
      promotionMap: raw.promotion_map || {},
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
      baseStats: {
        maxHealth: raw.base_stats.max_health,
        armor: raw.base_stats.armor,
      },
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
}
