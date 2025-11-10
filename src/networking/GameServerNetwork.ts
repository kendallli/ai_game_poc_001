import { WebSocketServer, WebSocket } from 'ws';
import { NetworkingAdapter } from './NetworkingAdapter';
import { SessionManager, PlayerId } from '../sessions';
import { NetworkingConfig } from '../config/types';
import {
  ClientMessage,
  ServerMessage,
  JoinGamePayload,
  PlayerInputPayload,
  ChatPayload,
  ChatToChampionPayload,
  WelcomePayload,
  ErrorPayload,
  SerializedWorldState,
  SerializedWorldDiff,
  ChatBroadcastPayload,
  ChatFromChampionPayload,
} from './protocol';

interface ClientConnection {
  socket: WebSocket;
  playerId: PlayerId | null;
  hasJoined: boolean;
}

export type ChampionChatHandler = (
  playerId: PlayerId,
  championUnitId: string,
  message: string
) => Promise<{ championName: string; reply: string } | null>;

export type PlayerSpawnHandler = (
  playerId: PlayerId,
  playerName: string
) => string | null; // Returns unitId or null if failed

export class GameServerNetwork implements NetworkingAdapter {
  private wss: WebSocketServer;
  private clients: Map<WebSocket, ClientConnection>;
  private sessionManager: SessionManager;
  private config: NetworkingConfig;
  private pendingInputs: Map<PlayerId, PlayerInputPayload[]>;
  private championChatHandler: ChampionChatHandler | null = null;
  private playerSpawnHandler: PlayerSpawnHandler | null = null;

  constructor(config: NetworkingConfig, sessionManager: SessionManager) {
    this.config = config;
    this.sessionManager = sessionManager;
    this.clients = new Map();
    this.pendingInputs = new Map();

    this.wss = new WebSocketServer({
      host: config.server.host,
      port: config.server.port,
    });

    this.wss.on('connection', (socket: WebSocket) => {
      this.handleNewConnection(socket);
    });
  }

  private handleNewConnection(socket: WebSocket): void {
    if (this.clients.size >= this.config.server.maxClients) {
      this.sendError(socket, 'MAX_CLIENTS', 'Server is full');
      socket.close();
      return;
    }

    const connection: ClientConnection = {
      socket,
      playerId: null,
      hasJoined: false,
    };

    this.clients.set(socket, connection);

    socket.on('message', (data: Buffer) => {
      this.handleMessage(socket, data);
    });

    socket.on('close', () => {
      this.handleClose(socket);
    });

    socket.on('error', (error: Error) => {
      console.error('WebSocket error:', error);
    });
  }

  private handleMessage(socket: WebSocket, data: Buffer): void {
    const connection = this.clients.get(socket);
    if (!connection) return;

    try {
      const message = JSON.parse(data.toString()) as ClientMessage;

      switch (message.type) {
        case 'join_game':
          this.handleJoinGame(socket, connection, message.payload as JoinGamePayload);
          break;
        case 'player_input':
          this.handlePlayerInput(connection, message.payload as PlayerInputPayload);
          break;
        case 'chat':
          this.handleChat(connection, message.payload as ChatPayload);
          break;
        case 'chat_to_champion':
          this.handleChatToChampion(connection, message.payload as ChatToChampionPayload);
          break;
        default:
          this.sendError(socket, 'UNKNOWN_MESSAGE', `Unknown message type: ${message.type}`);
      }
    } catch (error) {
      this.sendError(socket, 'INVALID_MESSAGE', 'Failed to parse message');
    }
  }

  private handleJoinGame(
    socket: WebSocket,
    connection: ClientConnection,
    payload: JoinGamePayload
  ): void {
    if (connection.hasJoined) {
      this.sendError(socket, 'ALREADY_JOINED', 'Already joined the game');
      return;
    }

    const player = this.sessionManager.createPlayer(payload.playerName);
    if (!player) {
      this.sendError(socket, 'GAME_FULL', 'Game is full');
      socket.close();
      return;
    }

    connection.playerId = player.id;
    connection.hasJoined = true;

    // Spawn a soldier unit for the player
    if (this.playerSpawnHandler) {
      const unitId = this.playerSpawnHandler(player.id, player.name);
      if (unitId) {
        player.unitId = unitId;
        console.log(`[PLAYER] ${player.name} joined and spawned soldier: ${unitId}`);
      }
    }

    const welcomeMessage: ServerMessage<WelcomePayload> = {
      type: 'welcome',
      payload: { playerId: player.id },
    };

    this.sendMessage(socket, welcomeMessage);
  }

  private handlePlayerInput(
    connection: ClientConnection,
    payload: PlayerInputPayload
  ): void {
    if (!connection.hasJoined || !connection.playerId) {
      return;
    }

    if (!this.pendingInputs.has(connection.playerId)) {
      this.pendingInputs.set(connection.playerId, []);
    }

    const inputs = this.pendingInputs.get(connection.playerId)!;
    inputs.push(payload);

    // Enforce message limits
    if (inputs.length > this.config.server.maxMessagesPerTick) {
      inputs.shift();
    }
  }

  private handleChat(connection: ClientConnection, payload: ChatPayload): void {
    if (!connection.hasJoined || !connection.playerId) {
      return;
    }

    const player = this.sessionManager.getPlayer(connection.playerId);
    if (!player) return;

    this.broadcastChat(player.name, payload.message);
  }

  private async handleChatToChampion(
    connection: ClientConnection,
    payload: ChatToChampionPayload
  ): Promise<void> {
    if (!connection.hasJoined || !connection.playerId) {
      return;
    }

    if (!this.championChatHandler) {
      // Silently ignore if chat handler not set up
      return;
    }

    try {
      const result = await this.championChatHandler(
        connection.playerId,
        payload.championUnitId,
        payload.message
      );

      if (result) {
        // Send champion's reply to the player
        const socket = connection.socket;
        const replyMessage: ServerMessage<ChatFromChampionPayload> = {
          type: 'chat_from_champion',
          payload: {
            championUnitId: payload.championUnitId,
            championName: result.championName,
            message: result.reply,
          },
        };
        this.sendMessage(socket, replyMessage);
      }
    } catch (error) {
      console.error('Error handling chat to champion:', error);
    }
  }

  setChampionChatHandler(handler: ChampionChatHandler): void {
    this.championChatHandler = handler;
  }

  setPlayerSpawnHandler(handler: PlayerSpawnHandler): void {
    this.playerSpawnHandler = handler;
  }

  private handleClose(socket: WebSocket): void {
    const connection = this.clients.get(socket);
    if (connection && connection.playerId) {
      this.sessionManager.markDisconnected(connection.playerId);
    }
    this.clients.delete(socket);
  }

  private sendMessage(socket: WebSocket, message: ServerMessage): void {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }

  private sendError(socket: WebSocket, code: string, message: string): void {
    const errorMessage: ServerMessage<ErrorPayload> = {
      type: 'error',
      payload: { code, message },
    };
    this.sendMessage(socket, errorMessage);
  }

  private broadcast(message: ServerMessage): void {
    const messageStr = JSON.stringify(message);
    this.clients.forEach((connection, socket) => {
      if (connection.hasJoined && socket.readyState === WebSocket.OPEN) {
        socket.send(messageStr);
      }
    });
  }

  // NetworkingAdapter interface implementation
  getPendingInputs(): Map<PlayerId, PlayerInputPayload[]> {
    const inputs = new Map(this.pendingInputs);
    this.pendingInputs.clear();
    return inputs;
  }

  broadcastWorldSnapshot(snapshot: SerializedWorldState): void {
    const message: ServerMessage = {
      type: 'world_snapshot',
      payload: { tick: snapshot.tick, state: snapshot },
    };
    this.broadcast(message);
  }

  broadcastWorldDiff(diff: SerializedWorldDiff): void {
    const message: ServerMessage = {
      type: 'world_diff',
      payload: { tick: 0, changes: diff },
    };
    this.broadcast(message);
  }

  broadcastChat(from: string, message: string): void {
    const chatMessage: ServerMessage<ChatBroadcastPayload> = {
      type: 'chat_broadcast',
      payload: { from, message },
    };
    this.broadcast(chatMessage);
  }

  getServerInfo(): { host: string; port: number } {
    return {
      host: this.config.server.host,
      port: this.config.server.port,
    };
  }

  close(): void {
    this.wss.close();
  }
}
