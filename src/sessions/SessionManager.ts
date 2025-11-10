import { PlayerId, PlayerState } from './types';
import { PlayersConfig } from '../config/types';

export class SessionManager {
  private players: Map<PlayerId, PlayerState>;
  private nextPlayerId: number;
  private config: PlayersConfig;

  constructor(config: PlayersConfig) {
    this.players = new Map();
    this.nextPlayerId = 1;
    this.config = config;
  }

  createPlayer(name: string): PlayerState | null {
    if (this.players.size >= this.config.maxPlayersPerGame) {
      return null;
    }

    const id = `player_${this.nextPlayerId++}`;
    const player: PlayerState = {
      id,
      name,
      connected: true,
      unitId: null,
    };

    this.players.set(id, player);
    return player;
  }

  getPlayer(id: PlayerId): PlayerState | undefined {
    return this.players.get(id);
  }

  getAllPlayers(): PlayerState[] {
    return Array.from(this.players.values());
  }

  markDisconnected(id: PlayerId): void {
    const player = this.players.get(id);
    if (player) {
      player.connected = false;
    }
  }

  removePlayer(id: PlayerId): void {
    this.players.delete(id);
  }

  assignUnitToPlayer(playerId: PlayerId, unitId: string): void {
    const player = this.players.get(playerId);
    if (player) {
      player.unitId = unitId;
    }
  }
}
