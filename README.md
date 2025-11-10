# Town Defense Game - Phase 1

A modular, config-driven town defense game server implemented in TypeScript.

## Prerequisites

- Node.js 20+ (download from https://nodejs.org/)
- npm (comes with Node.js)

## Installation

1. Install dependencies:
```bash
npm install
```

## Build

Compile TypeScript to JavaScript:
```bash
npm run build
```

## Run

Execute the simulation:
```bash
npm start
```

Or build and run in one command:
```bash
npm run dev
```

## Project Structure

```
project-root/
  src/
    core/           - Tick loop and event bus
    config/         - Configuration loading and types
    world/          - Town and gates state management
    units/          - Unit types, factory, and repository
    combat/         - Damage calculations and combat system
    ai_soldier/     - Soldier AI finite state machine
    ai_champion/    - Champion AI controller (stub for Phase 1)
    cli/            - CLI entrypoint and demo runner
  config/
    base/           - YAML configuration files
      game_rules.yml
      world.yml
      units.yml
      ai_soldier.yml
      ai_champion.yml
```

## Configuration

All gameplay parameters are defined in YAML files under `config/base/`:

- **game_rules.yml** - Tick rate, simulation length, combat formulas
- **world.yml** - Town health, morale, gate configurations
- **units.yml** - Soldier, champion, and enemy stats and archetypes
- **ai_soldier.yml** - Soldier AI parameters (vision range, retreat thresholds, etc.)
- **ai_champion.yml** - Champion AI parameters (intentions, re-evaluation intervals)

## Phase 1 Implementation

Phase 1 includes:
- ✅ Config-driven design (no hard-coded gameplay constants)
- ✅ Modular architecture with separated concerns
- ✅ Tick-based simulation loop
- ✅ Event bus for decoupled communication
- ✅ Town and gate state management
- ✅ Unit factory and repository
- ✅ Combat system with configurable damage formulas
- ✅ Soldier AI with FSM (Idle, Patrol, Engage, Retreat, Heal)
- ✅ Champion AI controller (no LLM integration yet)
- ✅ CLI demo that runs a battle simulation

## What's Not Included (Future Phases)

- Networking (Phase 2)
- Database persistence (Phase 2)
- LLM integration for champions (Phase 3+)
- Real-time movement and pathfinding
- Advanced graphics or UI

## Example Output

When you run the simulation, you should see output like:

```
=== Town Defense Game - Phase 1 ===

Loading configuration...
  Tick rate: 20 ticks/second
  Max ticks: 200
  Town health: 1000

Spawning units...
  Soldiers: 3 (Town Guards)
  Champions: 1 (Aria)
  Enemies: 3 (Invaders)

Starting simulation...

Tick 10: Soldiers=3, Champions=1, Enemies=3, Deaths=0
  [DEATH] enemy unit_5 was slain
Tick 20: Soldiers=3, Champions=1, Enemies=2, Deaths=1
...

=== Simulation Complete ===
Total ticks: 200
Total deaths: 3
Total damage dealt: 450
Town health: 1000

Final unit counts:
  Soldiers alive: 3/3
  Champions alive: 1/1
  Enemies alive: 0/3

Result: VICTORY - All enemies defeated!
```

## Development Notes

- All numeric constants are sourced from config files
- Modules are decoupled through TypeScript interfaces
- No I/O operations in domain logic (only in config and CLI)
- TypeScript strict mode enabled
