import { EventBus } from './EventBus';

export interface SimulationDependencies {
  eventBus: EventBus;
  maxTicks: number;
  onTick: (tick: number) => void;
}

export class Simulation {
  private currentTick: number = 0;
  private maxTicks: number;
  private eventBus: EventBus;
  private onTick: (tick: number) => void;

  constructor(deps: SimulationDependencies) {
    this.maxTicks = deps.maxTicks;
    this.eventBus = deps.eventBus;
    this.onTick = deps.onTick;
  }

  getCurrentTick(): number {
    return this.currentTick;
  }

  step(): void {
    this.currentTick++;
    this.eventBus.publish('tick', { tick: this.currentTick });
    this.onTick(this.currentTick);
  }

  run(): void {
    while (this.currentTick < this.maxTicks) {
      this.step();
    }
  }

  isComplete(): boolean {
    return this.currentTick >= this.maxTicks;
  }
}
