# Godot 4 Game Client - Phase 7 MVP

This is a thin Godot 4 client for the Node.js + TypeScript authoritative game server. The client connects via WebSocket and displays the game world, allowing players to move their units and chat with other players and AI champions.

## Features

- **WebSocket Connection**: Connects to the game server on `ws://127.0.0.1:9001`
- **World Rendering**: Displays units (soldiers, champions, enemies) and structures (castle, walls, towers)
- **Player Movement**: Move your unit with WASD or arrow keys (server-authoritative)
- **Chat System**:
  - Broadcast chat to all players
  - Direct chat with AI champions
  - Receive AI champion responses
- **HUD**: Shows wave, time phase, gold, town health, and morale
- **Command Toolbar**: Placeholder buttons for future features (Orders, Inventory, Champion Info, Town Stats)

## Requirements

- **Godot 4.5+** (tested with Godot 4.5)
- **Node.js game server** running on port 9001

## Project Structure

```
godot_client/
├── scenes/
│   ├── Game.tscn          # Main game scene
│   ├── UnitView.tscn      # Unit sprite scene
│   └── StructureView.tscn # Structure sprite scene
├── scripts/
│   ├── Game.gd            # Main game controller
│   ├── NetworkClient.gd   # WebSocket client wrapper
│   ├── UnitView.gd        # Unit rendering logic
│   ├── StructureView.gd   # Structure rendering logic
│   ├── UiHud.gd          # Top bar and toolbar UI
│   └── ChatPanel.gd       # Chat UI and logic
├── project.godot          # Godot project configuration
└── icon.svg               # Project icon
```

## Setup Instructions

### 1. Open Project in Godot

1. Launch **Godot 4.5** (or newer)
2. Click **Import** on the project manager
3. Navigate to the `godot_client` folder and select `project.godot`
4. Click **Import & Edit**

### 2. Configure Server Connection (Optional)

By default, the client connects to `ws://127.0.0.1:9001`. To change this:

1. Open `scripts/NetworkClient.gd`
2. Modify the constants at the top:

```gdscript
const SERVER_HOST := "127.0.0.1"
const SERVER_PORT := 9001
```

### 3. Start the Game Server

Before running the client, ensure the Node.js server is running:

```bash
cd /path/to/your/game/server
npm run server
```

The server should start on port 9001.

### 4. Run the Client

1. In Godot editor, press **F5** or click the **Play** button
2. The client will automatically:
   - Connect to the server
   - Send a `join_game` message with a random player name
   - Start receiving world updates

## How to Play

### Movement

- **W / Up Arrow**: Move up
- **S / Down Arrow**: Move down
- **A / Left Arrow**: Move left
- **D / Right Arrow**: Move right

Movement is server-authoritative. The client sends input commands, and the server updates your position.

### Chat

1. Type your message in the chat input box (bottom-right)
2. Select channel:
   - **All**: Broadcast to all players
   - **Champion**: Chat with an AI champion
3. Click **Send** or press **Enter**

When a champion responds, they are automatically set as your chat target for future messages.

### UI Elements

**Top Bar** (shows live game state):
- Wave number
- Time phase (Day/Night)
- Gold amount
- Town health (color-coded: green > yellow > red)
- Town morale (color-coded)

**Command Toolbar** (bottom):
- Orders, Inventory, Champion Info, Town Stats buttons
- Currently non-functional placeholders (Phase 7 focus is on movement and chat)

## Network Protocol

### Client → Server Messages

| Type | Payload | Description |
|------|---------|-------------|
| `join_game` | `{playerName: string}` | Join the game session |
| `player_input` | `{inputId: string, movement: {x, y}, actions: []}` | Send player input |
| `chat` | `{message: string}` | Broadcast chat message |
| `chat_to_champion` | `{championUnitId: string, message: string}` | Send message to specific champion |

### Server → Client Messages

| Type | Payload | Description |
|------|---------|-------------|
| `welcome` | `{playerId: string}` | Connection accepted |
| `world_snapshot` | `{tick, time, town, units, structures, resources}` | Full world state |
| `world_diff` | `{...}` | Incremental world updates |
| `chat_broadcast` | `{playerName: string, message: string}` | Player chat message |
| `chat_from_champion` | `{championName: string, championUnitId: string, message: string}` | Champion chat response |
| `error` | `{message: string}` | Error message |

## Visual Design

### Unit Types

- **Soldiers**: Small blue circles with name labels and HP bars
- **Champions**: Larger gold circles with gold outlines, names, and HP bars
- **Enemies**: Red squares with HP bars

### Structures

- **Castle Core**: Large gray rectangle (80x80)
- **Walls/Barricades**: Brown rectangles (40x30)
- **Towers**: Dark gray rectangles (30x40)

All entities display HP bars above them (green > yellow > red based on health percentage).

## Troubleshooting

### Connection Issues

**Problem**: Client can't connect to server

**Solutions**:
- Verify server is running: `npm run server`
- Check server console for startup messages
- Confirm server is listening on port 9001
- Try changing `SERVER_HOST` in `NetworkClient.gd` to `"localhost"` or `"0.0.0.0"`

### No World Rendering

**Problem**: Connected but nothing appears on screen

**Solutions**:
- Check Godot console for errors (View → Output in editor)
- Verify server is sending `world_snapshot` messages
- Check that units/structures have valid `position` data with `x` and `y` fields
- Ensure `Game.gd` is correctly wired to `NetworkClient` signals

### Movement Not Working

**Problem**: WASD keys don't move the player

**Solutions**:
- Verify input actions in Project → Project Settings → Input Map
- Check that `player_input` messages are being sent (view Godot console)
- Confirm server is processing input and updating player position
- Make sure you have a unit in the world (check server logs)

### Chat Not Working

**Problem**: Can't send or receive chat messages

**Solutions**:
- Check `ChatPanel` is properly connected to `Game` signals
- Verify champion chat has a valid `championUnitId` (client auto-detects first champion)
- Look for error messages in chat panel or console

## Development Notes

### Client is Thin and Authoritative

- The client does **not** perform game logic
- All game state comes from the server
- Movement and actions are requests, not predictions
- No client-side prediction in Phase 7 (intentional simplicity)

### Future Enhancements (Beyond Phase 7)

- Client-side prediction for smoother movement
- Interpolation/smoothing for entity positions
- Proper world diff handling (currently treats diffs as snapshots)
- Functional command toolbar buttons
- Unit selection and orders
- Inventory management
- Champion interaction UI
- Visual effects and animations
- Sound effects and music
- Better art assets (currently simple shapes)

## Testing Checklist

Use this checklist to verify Phase 7 completion:

- [ ] Client connects to server successfully
- [ ] Welcome message received and player ID displayed in chat
- [ ] World renders with:
  - [ ] Castle center visible
  - [ ] Walls/structures visible
  - [ ] Player units visible
  - [ ] Enemy units visible (if present)
  - [ ] Champions visible (if present)
- [ ] HUD displays:
  - [ ] Wave number
  - [ ] Time phase (Day/Night)
  - [ ] Gold amount
  - [ ] Town health (with color coding)
  - [ ] Town morale (with color coding)
- [ ] Movement works:
  - [ ] WASD keys send input
  - [ ] Player unit position updates from server
  - [ ] Movement is smooth and responsive
- [ ] Chat works:
  - [ ] Can send broadcast messages
  - [ ] Broadcast messages appear in chat log
  - [ ] Can send champion chat
  - [ ] Champion responses appear in chat log (styled differently)
  - [ ] Champion auto-selected as target after reply
- [ ] Reconnection:
  - [ ] Client reconnects automatically if server restarts
  - [ ] Chat shows "Disconnected" and "Connected" messages

## License

Part of the poc_001 game project.
