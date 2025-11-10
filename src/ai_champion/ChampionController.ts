import { UnitRepository, Unit, Position } from '../units';
import { AiChampionConfig, AiLlmConfig } from '../config';
import { ChampionAiState, ChampionAction } from './types';
import { ChampionPlanner, ChampionPlannerInput } from './ChampionPlanner';
import { ChampionMetaStore } from './ChampionMetaStore';
import { ChampionMemoryStore } from '../memory/ChampionMemoryStore';
import { WorldState } from '../world';

export class ChampionController {
  private unitRepo: UnitRepository;
  private config: AiChampionConfig;
  private championStates: Map<string, ChampionAiState> = new Map();
  private gatePositions: Map<string, Position> = new Map();
  private planner: ChampionPlanner | null = null;
  private metaStore: ChampionMetaStore | null = null;
  private memoryStore: ChampionMemoryStore | null = null;
  private worldState: WorldState | null = null;
  private availableIntentions: string[] = ['HOLD_LINE', 'DEFEND_GATE', 'ATTACK_PRIORITY', 'RETREAT'];
  private currentTick: number = 0;

  constructor(
    unitRepo: UnitRepository,
    config: AiChampionConfig,
    aiLlmConfig?: AiLlmConfig,
    metaStore?: ChampionMetaStore,
    memoryStore?: ChampionMemoryStore,
    worldState?: WorldState
  ) {
    this.unitRepo = unitRepo;
    this.config = config;

    this.gatePositions.set('north', { x: 0, y: 10 });
    this.gatePositions.set('south', { x: 0, y: -10 });

    // Initialize LLM planner if config provided
    if (aiLlmConfig && metaStore && memoryStore && worldState) {
      this.planner = new ChampionPlanner(aiLlmConfig);
      this.metaStore = metaStore;
      this.memoryStore = memoryStore;
      this.worldState = worldState;
    }
  }

  tick(): void {
    this.currentTick++;
    const champions = this.unitRepo.getAliveByType('champion');

    for (const champion of champions) {
      this.ensureChampionState(champion.id);

      // Reevaluate intention using LLM planner if available
      if (this.planner && this.metaStore && this.memoryStore && this.worldState) {
        const meta = this.metaStore.get(champion.id);
        if (meta && this.shouldReevaluate(meta)) {
          this.reevaluateChampionIntention(champion, meta).catch(err => {
            console.error(`Error reevaluating champion ${champion.id}:`, err);
          });
        }
      }

      const action = this.decideChampionAction(champion);
      this.executeChampionAction(champion, action);
    }
  }

  private shouldReevaluate(meta: any): boolean {
    const config = this.planner ? (this.planner as any).config.championPlanner : null;
    if (!config || !config.enabled) {
      return false;
    }

    const ticksSinceLastPlan = this.currentTick - meta.lastPlannerTick;
    return ticksSinceLastPlan >= config.reevaluateIntervalTicks;
  }

  private async reevaluateChampionIntention(champion: Unit, meta: any): Promise<void> {
    if (!this.planner || !this.metaStore || !this.memoryStore || !this.worldState) {
      return;
    }

    const townState = this.worldState.getTownState();
    const castle = townState.castle;
    const time = this.worldState.getTime();

    // Castle HP percent - we don't have direct access to structure repo here
    // so we approximate based on town health as a proxy
    const castleHpPercent = Math.max(0, Math.min(1, townState.health / 100));

    // Build planner input
    const input: ChampionPlannerInput = {
      championState: {
        unitId: champion.id,
        name: champion.name || 'Champion',
        profileSummary: meta.profileSummary,
        personality: meta.personality,
        relationships: meta.relationships,
      },
      currentSituation: {
        waveNumber: 1, // TODO: track wave number properly
        timePhase: time.phase,
        townStatus: {
          castleHpPercent,
          wallsIntactCount: castle.wallStructureIds.length,
          wallsTotalCount: castle.wallStructureIds.length,
          morale: townState.morale,
        },
        playerRecentActionSummary: 'Player is defending the town.',
      },
      recentMemories: this.memoryStore.getRecentImportantMemories(
        champion.id,
        (this.planner as any).config.championPlanner.maxMemories
      ).map(mem => ({
        summary: mem.summary,
        tags: mem.tags,
        emotionalImpact: mem.emotionalImpact,
      })),
      availableIntentions: this.availableIntentions,
    };

    const output = await this.planner.planChampionIntention(input);

    // Apply personality and relationship adjustments
    this.planner.applyAdjustments(meta, output);

    // Update intention
    meta.currentIntention = output.chosenIntention;
    meta.lastPlannerTick = this.currentTick;

    // Update state
    const state = this.championStates.get(champion.id);
    if (state) {
      state.currentIntention = output.chosenIntention;
    }

    // Store dialogue if any (would be sent to player via network later)
    if (output.dialogueToPlayer) {
      console.log(`[${champion.name}]: ${output.dialogueToPlayer}`);
    }
  }

  private ensureChampionState(championId: string): void {
    if (!this.championStates.has(championId)) {
      this.championStates.set(championId, {
        currentIntention: this.config.intentions.defaultIntention,
        ticksSinceLastReevaluation: 0,
      });
    }
  }

  private decideChampionAction(champion: Unit): ChampionAction {
    const state = this.championStates.get(champion.id)!;

    // Get current intention from meta store if available, otherwise use state
    let currentIntention = state.currentIntention;
    if (this.metaStore) {
      const meta = this.metaStore.get(champion.id);
      if (meta) {
        currentIntention = meta.currentIntention;
      }
    }

    state.ticksSinceLastReevaluation += 1;

    if (state.ticksSinceLastReevaluation >= this.config.intentions.reevaluateIntervalTicks) {
      state.ticksSinceLastReevaluation = 0;
      // If not using LLM planner, fallback to default intention
      if (!this.planner) {
        state.currentIntention = this.config.intentions.defaultIntention;
        currentIntention = state.currentIntention;
      }
    }

    const enemies = this.unitRepo.getAliveByType('enemy');

    // Execute actions based on intention
    if (currentIntention === 'HOLD_LINE' || currentIntention === 'DEFEND_GATE' || currentIntention === 'ATTACK_PRIORITY') {
      if (enemies.length > 0) {
        const closestEnemyToGate = this.findClosestEnemyToGate(enemies, 'north');
        const distance = this.getDistance(champion.position, closestEnemyToGate.position);

        if (distance <= champion.stats.attackRange) {
          return { type: 'attack', targetId: closestEnemyToGate.id };
        } else {
          return { type: 'move', targetPosition: closestEnemyToGate.position };
        }
      } else {
        const northGate = this.gatePositions.get('north')!;
        return { type: 'defend', gateId: 'north', targetPosition: northGate };
      }
    }

    return { type: 'hold' };
  }

  private executeChampionAction(champion: Unit, action: ChampionAction): void {
    // Execution is handled by the caller (e.g., combat system, movement system)
    // This is just a placeholder for future movement logic
  }

  private findClosestEnemyToGate(enemies: Unit[], gateId: string): Unit {
    const gatePosition = this.gatePositions.get(gateId) ?? { x: 0, y: 0 };

    let closest = enemies[0];
    let minDistance = this.getDistance(gatePosition, closest.position);

    for (let i = 1; i < enemies.length; i++) {
      const distance = this.getDistance(gatePosition, enemies[i].position);
      if (distance < minDistance) {
        minDistance = distance;
        closest = enemies[i];
      }
    }

    return closest;
  }

  private getDistance(pos1: Position, pos2: Position): number {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  getChampionAction(championId: string): ChampionAction | undefined {
    const champion = this.unitRepo.get(championId);
    if (!champion || !champion.alive || champion.type !== 'champion') {
      return undefined;
    }

    this.ensureChampionState(championId);
    return this.decideChampionAction(champion);
  }
}
