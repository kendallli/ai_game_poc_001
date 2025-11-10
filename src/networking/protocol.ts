// Base message envelopes
export interface ClientMessage<T = unknown> {
  type: string;
  payload: T;
}

export interface ServerMessage<T = unknown> {
  type: string;
  payload: T;
}

// Client → Server message payloads
export interface JoinGamePayload {
  playerName: string;
}

export interface PlayerInputPayload {
  inputId: string;
  movement: { x: number; y: number };
  actions: string[];
}

export interface ChatPayload {
  message: string;
}

export interface ChatToChampionPayload {
  championUnitId: string;
  message: string;
}

export interface TestSpawnEnemiesPayload {
  count: number;
}

// Client → Server message types
export type ClientMessageType =
  | ClientMessage<JoinGamePayload> & { type: 'join_game' }
  | ClientMessage<PlayerInputPayload> & { type: 'player_input' }
  | ClientMessage<ChatPayload> & { type: 'chat' }
  | ClientMessage<ChatToChampionPayload> & { type: 'chat_to_champion' }
  | ClientMessage<TestSpawnEnemiesPayload> & { type: 'test_spawn_enemies' };

// Server → Client message payloads
export interface WelcomePayload {
  playerId: string;
}

export interface SerializedUnit {
  id: string;
  type: string;
  archetypeId: string;
  hp: number;
  maxHp: number;
  position: { x: number; y: number };
  name?: string;
}

export interface SerializedStructure {
  id: string;
  type: string;
  archetypeId: string;
  role: string;
  position: { x: number; y: number };
  currentHealth: number;
  maxHealth: number;
  level: number;
  underConstruction: boolean;
}

export interface SerializedTownState {
  health: number;
  morale: number;
  gates: { id: string; currentHealth: number; maxHealth: number }[];
}

export interface SerializedWorldTime {
  tick: number;
  dayIndex: number;
  phase: "day" | "night";
  phaseTick: number;
}

export interface SerializedEconomy {
  gold: number;
}

export type WorldEvent =
  | { type: 'NightStarted'; dayIndex: number; tick: number }
  | { type: 'NightEnded'; dayIndex: number; tick: number; stats: { enemiesSpawned: number; enemiesKilled: number; enemiesRetreated: number; enemiesEscaped: number; wallsRemaining: number; castleHpPercent: number; goldEarned: number } }
  | { type: 'CastleFallen'; dayIndex: number; tick: number }
  | { type: 'GoldChanged'; gold: number; delta: number; reason: string; tick: number }
  | { type: 'WaveSpawned'; waveNumber: number; enemyCount: number; tick: number }
  | { type: 'BossSpotted'; dayIndex: number; tick: number }
  | { type: 'BossAttackStarted'; dayIndex: number; tick: number }
  | { type: 'BossDefeated'; dayIndex: number; tick: number }
  | { type: 'EnemiesRetreatedAtDawn'; count: number; dayIndex: number; tick: number };

export interface SerializedWorldState {
  tick: number;
  time: SerializedWorldTime;
  economy: SerializedEconomy;
  town: SerializedTownState;
  units: SerializedUnit[];
  structures: SerializedStructure[];
  events: WorldEvent[];
}

export interface SerializedWorldDiff {
  updatedUnits: SerializedUnit[];
  removedUnitIds: string[];
  updatedStructures: SerializedStructure[];
  removedStructureIds: string[];
  town: SerializedTownState | null;
}

export interface WorldSnapshotPayload {
  tick: number;
  state: SerializedWorldState;
}

export interface WorldDiffPayload {
  tick: number;
  changes: SerializedWorldDiff;
}

export interface ChatBroadcastPayload {
  from: string;
  message: string;
}

export interface ChatFromChampionPayload {
  championUnitId: string;
  championName: string;
  message: string;
}

export interface ErrorPayload {
  code: string;
  message: string;
}

// Server → Client message types
export type ServerMessageType =
  | ServerMessage<WelcomePayload> & { type: 'welcome' }
  | ServerMessage<WorldSnapshotPayload> & { type: 'world_snapshot' }
  | ServerMessage<WorldDiffPayload> & { type: 'world_diff' }
  | ServerMessage<ChatBroadcastPayload> & { type: 'chat_broadcast' }
  | ServerMessage<ChatFromChampionPayload> & { type: 'chat_from_champion' }
  | ServerMessage<ErrorPayload> & { type: 'error' };
