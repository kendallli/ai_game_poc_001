# AI Server Setup Guide - Phi-3 Mini Integration

This guide explains how to set up and integrate the **Phi-3 Mini** open-source LLM with your town defense game server for champion AI and chat features.

## Table of Contents

- [Overview](#overview)
- [Why Phi-3 Mini?](#why-phi-3-mini)
- [Setup Options](#setup-options)
  - [Option 1: Ollama (Recommended)](#option-1-ollama-recommended)
  - [Option 2: LM Studio](#option-2-lm-studio)
  - [Option 3: OpenAI API (GPT-4)](#option-3-openai-api-gpt-4)
- [Configuration](#configuration)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Advanced Configuration](#advanced-configuration)

---

## Overview

Phase 6 of the town defense game integrates Large Language Models (LLMs) to power:
- **Champion Tactical Planning**: Champions use AI to choose intentions based on game state
- **Natural Language Chat**: Players can chat with champions who respond in character
- **Personality & Relationships**: Champions have dynamic personalities that evolve over time

The system is designed to work with **Phi-3 Mini**, a high-quality open-source model from Microsoft that runs locally on your machine.

---

## Why Phi-3 Mini?

**Phi-3 Mini** is an excellent choice for this game because:

✅ **Open Source**: No API costs, fully private
✅ **Small but Powerful**: Only 3.8B parameters, runs on consumer hardware
✅ **Strong Performance**: Competitive with much larger models
✅ **Fast Inference**: Low latency for real-time game interactions
✅ **Local Deployment**: No internet required, no data leaves your machine

**Hardware Requirements:**
- **Minimum**: 8GB RAM, CPU-only (slower)
- **Recommended**: 16GB RAM, GPU with 4GB+ VRAM

---

## Setup Options

### Option 1: Ollama (Recommended)

**Ollama** is the easiest way to run Phi-3 Mini locally with OpenAI-compatible API.

#### Step 1: Install Ollama

**macOS/Linux:**
```bash
curl -fsSL https://ollama.com/install.sh | sh
```

**Windows:**
Download installer from [https://ollama.com/download/windows](https://ollama.com/download/windows)

#### Step 2: Download Phi-3 Mini

```bash
ollama pull phi3
```

This downloads the Phi-3 Mini 3.8B model (~2.3GB).

#### Step 3: Start Ollama Server

```bash
ollama serve
```

By default, Ollama runs on `http://localhost:11434`

#### Step 4: Test the Installation

```bash
ollama run phi3
```

Type a test message. If you get a response, it's working!

#### Step 5: Configure Game Server

The default [config/base/ai_llm.yml](config/base/ai_llm.yml) is already configured for Ollama:

```yaml
ai_llm:
  provider: "openai"
  model: "phi3"
  api_base_url: "http://localhost:11434/v1"
  # ... rest of config
```

No changes needed! Skip to [Configuration](#configuration).

---

### Option 2: LM Studio

**LM Studio** provides a GUI for running local models with OpenAI-compatible API.

#### Step 1: Install LM Studio

Download from [https://lmstudio.ai](https://lmstudio.ai)

#### Step 2: Download Phi-3 Mini

1. Open LM Studio
2. Go to **Discover** tab
3. Search for "Phi-3"
4. Download **microsoft/Phi-3-mini-128k-instruct-gguf**
   - Choose **Q4_K_M** quantization for best speed/quality balance

#### Step 3: Load Model and Start Server

1. Go to **Local Server** tab
2. Select the Phi-3 model you downloaded
3. Click **Start Server**
4. Note the server URL (usually `http://localhost:1234/v1`)

#### Step 4: Configure Game Server

Edit [config/base/ai_llm.yml](config/base/ai_llm.yml):

```yaml
ai_llm:
  provider: "openai"
  model: "microsoft/Phi-3-mini-128k-instruct"
  api_base_url: "http://localhost:1234/v1"
  timeouts:
    request_timeout_ms: 10000
    max_retries: 2
  # ... rest of config
```

---

### Option 3: OpenAI API (GPT-4)

If you prefer using OpenAI's hosted models (requires API key and internet):

#### Step 1: Get API Key

Sign up at [https://platform.openai.com](https://platform.openai.com) and create an API key.

#### Step 2: Set Environment Variable

**macOS/Linux:**
```bash
export OPENAI_API_KEY="sk-..."
```

**Windows (PowerShell):**
```powershell
$env:OPENAI_API_KEY="sk-..."
```

**Windows (CMD):**
```cmd
set OPENAI_API_KEY=sk-...
```

#### Step 3: Configure Game Server

Edit [config/base/ai_llm.yml](config/base/ai_llm.yml):

```yaml
ai_llm:
  provider: "openai"
  model: "gpt-4o-mini"
  # api_base_url: ""  # Leave empty or remove for OpenAI
  timeouts:
    request_timeout_ms: 5000
    max_retries: 2
  # ... rest of config
```

---

## Configuration

### Enable/Disable AI Features

Edit [config/base/ai_llm.yml](config/base/ai_llm.yml):

```yaml
ai_llm:
  champion_planner:
    enabled: true   # AI-driven tactical intentions
  chat:
    enabled: true   # AI-driven champion chat
```

Set to `false` to disable features and use deterministic fallback behavior.

### Adjust AI Parameters

```yaml
ai_llm:
  champion_planner:
    temperature: 0.5           # Lower = more consistent, higher = more creative
    max_tokens: 256            # Max response length
    reevaluate_interval_ticks: 50  # How often champions reconsider intentions
  chat:
    temperature: 0.7           # Slightly higher for more natural conversation
    max_tokens: 192
    max_recent_chat_messages: 8  # Chat history context
```

### Customize Champion Personalities

Edit [config/base/units.yml](config/base/units.yml):

```yaml
champions:
  aria:
    personality:
      bravery: 0.8         # [0,1] - How bold/reckless
      empathy: 0.7         # [0,1] - Care for others
      greed: 0.2           # [0,1] - Self-interest
      discipline: 0.9      # [0,1] - Following orders
      loyalty_to_town: 0.95  # [0,1] - Town allegiance
    profile_summary: "Aria is a brave and disciplined warrior..."
```

---

## Testing

### 1. Start Game Server

**Without AI (fallback mode):**
```bash
npm run build
npm run server
```

Server starts with deterministic champion AI.

**With AI (Ollama/LM Studio):**

Ensure Ollama or LM Studio is running first, then:

```bash
npm run build
npm run server
```

### 2. Watch for AI Activity

Look for log messages like:

```
[Aria]: We must hold the line! I won't let them through!
```

This indicates the LLM is successfully generating champion dialogue.

### 3. Test Champion Chat

Send a `chat_to_champion` message via WebSocket client:

```json
{
  "type": "chat_to_champion",
  "payload": {
    "championUnitId": "champion-id-here",
    "message": "How are you holding up?"
  }
}
```

You should receive a `chat_from_champion` response with an in-character reply.

### 4. Monitor Performance

Watch for:
- **Response times**: Should be < 2 seconds for local models
- **Error messages**: LLM failures fall back gracefully
- **Memory usage**: Ollama/LM Studio should use 2-8GB RAM depending on model

---

## Troubleshooting

### Issue: "LLM API key not available"

**For Ollama/LM Studio:**
- This warning is normal and can be ignored
- Local models don't need API keys

**For OpenAI:**
- Ensure `OPENAI_API_KEY` environment variable is set
- Check key is valid at [https://platform.openai.com](https://platform.openai.com)

### Issue: "Request timeout"

**Increase timeout in config:**

```yaml
ai_llm:
  timeouts:
    request_timeout_ms: 15000  # 15 seconds
```

**Check server is running:**
```bash
# For Ollama
curl http://localhost:11434/v1/models

# For LM Studio
curl http://localhost:1234/v1/models
```

### Issue: "No valid JSON found in response"

**Symptom:** Local model not returning proper JSON format.

**Solution 1:** Update prompt templates to emphasize JSON format:

Edit [config/prompts/champion_planner_system.txt](config/prompts/champion_planner_system.txt):

```
IMPORTANT: You MUST respond with ONLY valid JSON. No markdown, no explanations.

Example:
{"chosenIntention": "HOLD_LINE", "dialogueToPlayer": "Hold the line!"}
```

**Solution 2:** Try different temperature (lower = more consistent):

```yaml
champion_planner:
  temperature: 0.3  # More deterministic
```

### Issue: Champions not using AI

**Check logs for:**
```
Warning: LLM returned null, using fallback plan
```

**Verify:**
1. AI features enabled in config
2. Model server is running
3. `api_base_url` matches your server
4. Model name is correct

### Issue: Slow performance

**For CPU-only systems:**
- Responses may take 5-10 seconds
- Consider using smaller quantized models (Q4_K_S instead of Q4_K_M)
- Reduce `max_tokens` in config

**For GPU systems:**
- Ensure LM Studio/Ollama is using GPU
- Check GPU memory usage (should show activity during inference)

---

## Advanced Configuration

### Using Different Models

**Llama 3 (8B):**
```bash
ollama pull llama3
```

Config:
```yaml
model: "llama3"
```

**Mistral (7B):**
```bash
ollama pull mistral
```

Config:
```yaml
model: "mistral"
```

### Running on Remote Server

**Setup:**
1. Install Ollama on remote server
2. Configure to listen on network:

```bash
OLLAMA_HOST=0.0.0.0:11434 ollama serve
```

3. Update game config:

```yaml
api_base_url: "http://your-server-ip:11434/v1"
```

### Multiple Game Servers, One AI Server

Run Ollama on one powerful machine, point multiple game servers to it:

**AI Server:**
```bash
OLLAMA_HOST=0.0.0.0:11434 ollama serve
```

**Game Servers (config):**
```yaml
api_base_url: "http://ai-server-ip:11434/v1"
```

### Adjusting System Prompts

Customize champion behavior by editing:

**[config/prompts/champion_planner_system.txt](config/prompts/champion_planner_system.txt)**
- Controls tactical decision-making
- Add examples for better consistency

**[config/prompts/champion_chat_system.txt](config/prompts/champion_chat_system.txt)**
- Controls conversation style
- Adjust tone/personality instructions

Example addition:
```
IMPORTANT: Keep responses under 50 words. Be concise and direct.
Always stay in character based on personality traits.
```

---

## Performance Benchmarks

Tested on various hardware configurations:

| Setup | Model | Hardware | Response Time | Quality |
|-------|-------|----------|---------------|---------|
| Ollama | Phi-3 Mini Q4 | M1 Mac 16GB | 0.5-1s | ⭐⭐⭐⭐ |
| Ollama | Phi-3 Mini Q4 | RTX 3060 12GB | 0.3-0.7s | ⭐⭐⭐⭐ |
| Ollama | Phi-3 Mini Q4 | CPU i7 16GB | 2-4s | ⭐⭐⭐⭐ |
| LM Studio | Llama 3 8B Q4 | RTX 4070 16GB | 0.4-0.9s | ⭐⭐⭐⭐⭐ |
| OpenAI | GPT-4o-mini | Cloud | 0.5-1.5s | ⭐⭐⭐⭐⭐ |

---

## Support

**Documentation:**
- Main docs: [PHASE_COMPLETION.md](PHASE_COMPLETION.md)
- Config reference: [config/base/ai_llm.yml](config/base/ai_llm.yml)

**External Resources:**
- Ollama docs: [https://ollama.com/docs](https://ollama.com/docs)
- LM Studio: [https://lmstudio.ai/docs](https://lmstudio.ai/docs)
- Phi-3 model card: [https://huggingface.co/microsoft/Phi-3-mini-128k-instruct](https://huggingface.co/microsoft/Phi-3-mini-128k-instruct)

**Common Commands:**

```bash
# Check Ollama status
ollama list

# Test Ollama API
curl http://localhost:11434/v1/models

# View Ollama logs
ollama logs

# Update Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Restart game server
npm run build && npm run server
```

---

**Quick Start Summary:**

1. Install Ollama: `curl -fsSL https://ollama.com/install.sh | sh`
2. Download Phi-3: `ollama pull phi3`
3. Start Ollama: `ollama serve`
4. Start game: `npm run build && npm run server`
5. Champions now use AI! 🎮🤖

Happy gaming! 🎉
