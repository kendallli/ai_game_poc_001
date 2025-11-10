import { ChampionMeta, Personality } from './types';
import { ChampionArchetypeConfig } from '../config/types';

export class ChampionMetaStore {
  private metas: Map<string, ChampionMeta> = new Map();

  initializeChampion(
    unitId: string,
    name: string,
    archetypeConfig: ChampionArchetypeConfig,
    currentTick: number
  ): void {
    if (this.metas.has(unitId)) {
      return; // Already initialized
    }

    const personality: Personality = archetypeConfig.personality || {
      bravery: 0.5,
      empathy: 0.5,
      greed: 0.5,
      discipline: 0.5,
      loyaltyToTown: 0.5,
    };

    const profileSummary = archetypeConfig.profileSummary ||
      `${name} is a champion warrior defending the town.`;

    this.metas.set(unitId, {
      unitId,
      name,
      personality,
      relationships: {},
      profileSummary,
      lastPlannerTick: currentTick,
      currentIntention: 'HOLD_LINE',
    });
  }

  get(unitId: string): ChampionMeta | undefined {
    return this.metas.get(unitId);
  }

  getAll(): ChampionMeta[] {
    return Array.from(this.metas.values());
  }

  update(unitId: string, updates: Partial<ChampionMeta>): void {
    const meta = this.metas.get(unitId);
    if (!meta) {
      console.warn(`Attempted to update non-existent champion meta: ${unitId}`);
      return;
    }

    Object.assign(meta, updates);
  }

  delete(unitId: string): void {
    this.metas.delete(unitId);
  }

  clear(): void {
    this.metas.clear();
  }
}
