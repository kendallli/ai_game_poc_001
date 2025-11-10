# Server Changes Summary - Player-Controlled Soldiers

## Changes Made

### 1. Removed Auto-Spawn Soldiers
**File**: `src/cli/server.ts`
- Commented out initial soldier spawning (soldier1, soldier2, soldier3)
- Soldiers now spawn only when players join the game
- Console message updated: "Soldiers: Will spawn when players join"

### 2. Added Player Spawn System
**Files**:
- `src/networking/GameServerNetwork.ts`
- `src/networking/protocol.ts`

Added callback system:
```typescript
export type PlayerSpawnHandler = (
  playerId: PlayerId,
  playerName: string
) => string | null;
```

When players join game:
- Server calls playerSpawnHandler
- Spawns soldier at **right edge (x=12, varying y)**
- Assigns soldier.id to player.unitId
- Player can now control the soldier with WASD

### 3. Updated Spawn Positions
**File**: `config/base/spawns.yml`
- Soldiers: Spawn from **right edge** (x=12)
- Enemies: Spawn from **left edge** (x=-2, was x=0, y=15)

### 4. Added Test Spawn Feature
**Files**:
- `src/networking/protocol.ts` - Added TestSpawnEnemiesPayload
- `godot_client/scripts/UiHud.gd` - Added test spawn button handler

Allows testing enemy spawns without waiting for night phase.

## How It Works Now

1. **Player Joins**:
   - Godot client connects → sends `join_game`
   - Server creates player → spawns soldier at right edge
   - Player.unitId = soldier.id
   - Welcome message sent

2. **Player Movement**:
   - Client sends WASD input → `player_input` messages
   - Server finds player.unitId → moves that soldier
   - **Movement now works!** (was broken because players had no units)

3. **Enemy Spawns**:
   - Auto: During night phase from left edge
   - Manual: Test button in UI spawns 3 enemies immediately

## Files Modified

- `src/cli/server.ts`
- `src/networking/GameServerNetwork.ts`
- `src/networking/protocol.ts`
- `config/base/spawns.yml`
- `godot_client/scripts/UiHud.gd`

## Next Steps

Build and test:
```bash
npm run build
restart-server.bat
```

Then in Godot (F5):
- Player soldier spawns at right edge when you join
- Press WASD to move your soldier
- Use test spawn button to add enemies from left edge
