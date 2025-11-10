import { WorldEvent } from './types';

export class WorldEventBuffer {
  private events: WorldEvent[] = [];

  add(event: WorldEvent): void {
    this.events.push(event);
  }

  getAll(): WorldEvent[] {
    return [...this.events];
  }

  clear(): void {
    this.events = [];
  }

  getAndClear(): WorldEvent[] {
    const events = this.getAll();
    this.clear();
    return events;
  }
}
