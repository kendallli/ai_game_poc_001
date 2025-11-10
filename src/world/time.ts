export type TimePhase = "day" | "night";

export interface WorldTimeState {
  tick: number;           // global ticks since game start
  dayIndex: number;       // 0-based day counter (increments when night→day)
  phase: TimePhase;       // current phase
  phaseTick: number;      // ticks elapsed in current phase
}

export interface TimeConfig {
  dayTicks: number;
  nightTicks: number;
  startPhase: TimePhase;
}

export interface TimeTransition {
  occurred: boolean;
  fromPhase?: TimePhase;
  toPhase?: TimePhase;
  dayIndex?: number;
}

/**
 * Create initial time state from config
 */
export function createTimeState(config: TimeConfig): WorldTimeState {
  return {
    tick: 0,
    dayIndex: 0,
    phase: config.startPhase,
    phaseTick: 0,
  };
}

/**
 * Advance time by one tick. Returns transition info if phase changed.
 */
export function advanceTime(
  time: WorldTimeState,
  config: TimeConfig
): TimeTransition {
  time.tick++;
  time.phaseTick++;

  const phaseLimit = time.phase === "day" ? config.dayTicks : config.nightTicks;

  if (time.phaseTick >= phaseLimit) {
    const fromPhase = time.phase;
    time.phaseTick = 0;

    if (time.phase === "day") {
      time.phase = "night";
    } else {
      time.phase = "day";
      time.dayIndex++;
    }

    return {
      occurred: true,
      fromPhase,
      toPhase: time.phase,
      dayIndex: time.dayIndex,
    };
  }

  return { occurred: false };
}

/**
 * Helper predicates for phase checks
 */
export function isDay(time: WorldTimeState): boolean {
  return time.phase === "day";
}

export function isNight(time: WorldTimeState): boolean {
  return time.phase === "night";
}
