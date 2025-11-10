export type MemoryType = "battle_outcome" | "chat_with_player" | "town_event" | "planner_decision";

export interface ChampionMemory {
  id: string;
  championUnitId: string;
  timestampTick: number;
  type: MemoryType;
  summary: string;
  tags: string[];
  emotionalImpact: number; // 0-1
  importance: number;      // 0-1
}
