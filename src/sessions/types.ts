export type PlayerId = string;

export interface PlayerState {
  id: PlayerId;
  name: string;
  connected: boolean;
  unitId: string | null;
}
