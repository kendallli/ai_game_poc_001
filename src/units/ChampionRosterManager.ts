export class ChampionRosterManager {
  private championIds: Set<string> = new Set();
  private maxChampions: number;

  constructor(maxChampions: number) {
    this.maxChampions = maxChampions;
  }

  addChampion(championId: string): boolean {
    if (this.championIds.size >= this.maxChampions) {
      return false;
    }
    this.championIds.add(championId);
    return true;
  }

  removeChampion(championId: string): void {
    this.championIds.delete(championId);
  }

  hasChampion(championId: string): boolean {
    return this.championIds.has(championId);
  }

  getChampionCount(): number {
    return this.championIds.size;
  }

  isFull(): boolean {
    return this.championIds.size >= this.maxChampions;
  }

  getMaxChampions(): number {
    return this.maxChampions;
  }

  getAllChampionIds(): string[] {
    return Array.from(this.championIds);
  }
}
