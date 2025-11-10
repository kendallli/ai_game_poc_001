import { PlayerId } from '../sessions/types';
import {
  PlayerInputPayload,
  SerializedWorldState,
  SerializedWorldDiff,
} from './protocol';

export interface NetworkingAdapter {
  getPendingInputs(): Map<PlayerId, PlayerInputPayload[]>;
  broadcastWorldSnapshot(snapshot: SerializedWorldState): void;
  broadcastWorldDiff(diff: SerializedWorldDiff): void;
  broadcastChat(from: string, message: string): void;
}
