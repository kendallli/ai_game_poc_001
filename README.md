# Town Defense Game - Authoritative Game Server

A 2D tower defense game with **LLM-powered champion AI** built on Node.js + TypeScript. Features real-time multiplayer, dynamic champion personalities, and natural language chat with AI-driven NPCs.

## 🎮 Features

### Core Gameplay
- **Real-time multiplayer** via WebSockets
- **Authoritative server** - all game logic server-side
- **Day/Night cycle** with spawning mechanics
- **Town defense** with castle, walls, and structures
- **Unit system**: Soldiers, Champions, and Enemies
- **Boss encounters** with multi-phase lifecycle
- **Economy system** with gold rewards and penalties
- **Building & upgrades** for defensive structures
- **Champion promotion** from max-level soldiers

### 🤖 AI-Powered Champions (Phase 6)

Champions are intelligent NPCs powered by **Phi-3 Mini** open-source LLM:

✨ **Dynamic Personalities**
- 5 personality traits: bravery, empathy, greed, discipline, loyalty
- Traits evolve over time based on events
- Each champion has unique character profile

🧠 **LLM-Driven Decisions**
- Champions choose tactical intentions using AI
- Context-aware: considers game state, memories, personality
- Graceful fallback to deterministic behavior if AI unavailable

💬 **Natural Language Chat**
- Players can chat with champions in real-time
- In-character responses reflecting personality
- Conversations influence champion relationships

🎭 **Relationship System**
- Champions form relationships with players
- Trust, respect, and rivalry metrics
- Relationships evolve through interactions

📚 **Memory System**
- Champions remember battles, chats, and events
- Memories influence future decisions
- Importance and emotional impact ratings

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm

### Installation

```bash
# Clone repository
git clone <repository-url>
cd poc_001

# Install dependencies
npm install

# Build TypeScript
npm run build
```

### Run Without AI (Basic Mode)

```bash
npm run server
```

Server starts on `ws://0.0.0.0:9001`. Champions use deterministic AI.

### Run With AI (Full Mode)

**Recommended: Use Phi-3 Mini via Ollama (free, open-source, local)**

```bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Download Phi-3 Mini (~2.3GB)
ollama pull phi3

# Start Ollama server
ollama serve

# In another terminal, start game
npm run server
```

Champions now use AI! 🎉

**See [AI_SETUP_GUIDE.md](AI_SETUP_GUIDE.md) for detailed setup, alternative providers, and troubleshooting.**

## 📖 Documentation

- **[PHASE_COMPLETION.md](PHASE_COMPLETION.md)** - Complete implementation details for all phases
- **[AI_SETUP_GUIDE.md](AI_SETUP_GUIDE.md)** - Step-by-step AI server setup and configuration
- **Config Files:**
  - [config/base/](config/base/) - All gameplay configuration (YAML)
  - [config/prompts/](config/prompts/) - AI system prompts

## 🎯 Architecture

### Config-Driven Design
All gameplay parameters defined in YAML:
- No hard-coded constants
- Easy balancing and tuning
- Modular configuration

### Modular Components
```
src/
├── ai_llm/          # LLM client (OpenAI/Phi-3/Anthropic)
├── ai_champion/     # Champion AI and personality system
├── memory/          # Memory storage for champions
├── config/          # Configuration loading
├── core/            # Event bus and simulation
├── world/           # World state and time system
├── units/           # Unit factory and repository
├── combat/          # Combat calculations
├── structures/      # Buildings and castle
├── networking/      # WebSocket server
└── cli/             # Server entrypoints
```

### Event-Based Communication
- Publishers emit events (e.g., `UnitDied`, `PhaseTransition`)
- Subscribers react independently
- Decoupled systems

## 🔧 Configuration

### AI Settings

Edit [config/base/ai_llm.yml](config/base/ai_llm.yml):

```yaml
ai_llm:
  provider: "openai"  # OpenAI-compatible (Phi-3, Ollama, LM Studio)
  model: "phi3"       # Model name
  api_base_url: "http://localhost:11434/v1"  # Local Ollama server

  champion_planner:
    enabled: true     # AI-driven tactical decisions
    temperature: 0.5
    reevaluate_interval_ticks: 50

  chat:
    enabled: true     # AI-driven chat responses
    temperature: 0.7
```

### Champion Personalities

Edit [config/base/units.yml](config/base/units.yml):

```yaml
champions:
  aria:
    personality:
      bravery: 0.8
      empathy: 0.7
      greed: 0.2
      discipline: 0.9
      loyalty_to_town: 0.95
    profile_summary: "Aria is a brave and disciplined warrior..."
```

### Gameplay Tuning

All configurable via YAML:
- Unit stats and growth curves
- Combat formulas
- Economy rewards and costs
- Time cycle durations
- Spawn schedules
- Structure stats and upgrades

See [config/base/](config/base/) for all options.

## 🧪 Testing

### Run Test Client

```bash
npm run test-client
```

Connects to server, sends messages, displays world snapshots.

### Test Champion Chat

Via WebSocket client, send:

```json
{
  "type": "chat_to_champion",
  "payload": {
    "championUnitId": "champion-id",
    "message": "How are you doing, Aria?"
  }
}
```

Receive AI-generated response:

```json
{
  "type": "chat_from_champion",
  "payload": {
    "championUnitId": "champion-id",
    "championName": "Aria",
    "message": "Standing strong! The walls hold, and so do we."
  }
}
```

## 🌟 Key Features Highlight

### Phase 1-5: Core Game
✅ Config system (YAML)
✅ Tick-based simulation
✅ Unit management (Soldiers, Champions, Enemies)
✅ Combat system
✅ World state (Town, Castle, Structures)
✅ Day/Night cycle
✅ Boss enemies
✅ Gold economy
✅ Building & upgrades
✅ Champion promotion
✅ Networking (WebSocket)
✅ Real-time multiplayer

### Phase 6: LLM Integration
✅ Phi-3 Mini open-source model support
✅ Local AI server integration (Ollama/LM Studio)
✅ Champion personality system
✅ LLM-driven tactical planning
✅ Natural language chat
✅ Relationship dynamics
✅ Memory system
✅ Graceful AI fallback
✅ No API costs (local models)

## 📊 Performance

**With Phi-3 Mini (local):**
- Response time: 0.5-2s (depending on hardware)
- Memory: 2-4GB additional (Ollama)
- No network latency
- Unlimited requests

**Hardware tested:**
- M1 Mac 16GB: ~0.5-1s
- RTX 3060 12GB: ~0.3-0.7s
- CPU i7 16GB: ~2-4s

## 🛠️ Development

### Build
```bash
npm run build
```

### Run Server
```bash
npm run server              # Production mode
npm run server -- --test    # Test mode (faster cycles)
```

### Scripts
- `npm run build` - Compile TypeScript
- `npm run server` - Start networked server
- `npm run test-client` - Run test WebSocket client
- `npm run dev` - Run Phase 1 offline simulation

## 🤝 Contributing

This is a proof-of-concept implementation showcasing:
- Config-driven game design
- Authoritative multiplayer architecture
- LLM integration for NPCs
- Event-based systems
- TypeScript best practices

## 📝 License

ISC

## 🔗 Resources

**LLM Setup:**
- Ollama: [https://ollama.com](https://ollama.com)
- LM Studio: [https://lmstudio.ai](https://lmstudio.ai)
- Phi-3 Model Card: [HuggingFace](https://huggingface.co/microsoft/Phi-3-mini-128k-instruct)

**Project Docs:**
- [Phase Completion Details](PHASE_COMPLETION.md)
- [AI Setup Guide](AI_SETUP_GUIDE.md)

---

**Built with ❤️ using Node.js, TypeScript, and Phi-3 Mini**

*Intelligent NPCs powered by open-source AI 🤖*
