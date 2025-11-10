import { ChampionMemory } from './types';

export class ChampionMemoryStore {
  private memories: Map<string, ChampionMemory[]> = new Map();

  addMemory(mem: ChampionMemory): void {
    const championId = mem.championUnitId;
    if (!this.memories.has(championId)) {
      this.memories.set(championId, []);
    }
    this.memories.get(championId)!.push(mem);
  }

  getRecentImportantMemories(championId: string, maxCount: number): ChampionMemory[] {
    const championMemories = this.memories.get(championId) || [];

    // Sort by importance desc, then timestamp desc
    const sorted = [...championMemories].sort((a, b) => {
      if (b.importance !== a.importance) {
        return b.importance - a.importance;
      }
      return b.timestampTick - a.timestampTick;
    });

    return sorted.slice(0, maxCount);
  }

  getRecentMemoriesByTags(championId: string, tags: string[], maxCount: number): ChampionMemory[] {
    const championMemories = this.memories.get(championId) || [];

    // Filter memories that have any of the specified tags
    const filtered = championMemories.filter(mem =>
      mem.tags.some(tag => tags.includes(tag))
    );

    // Sort by timestamp desc
    const sorted = [...filtered].sort((a, b) => b.timestampTick - a.timestampTick);

    return sorted.slice(0, maxCount);
  }

  getAllMemories(championId: string): ChampionMemory[] {
    return this.memories.get(championId) || [];
  }

  clear(championId: string): void {
    this.memories.delete(championId);
  }

  clearAll(): void {
    this.memories.clear();
  }
}
