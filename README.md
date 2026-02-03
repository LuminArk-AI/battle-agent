# ⚔️ Pokemon Battle Agent

AI-powered turn-based Pokemon battles built with [Daemo](https://daemo.ai) and TypeScript. Start battles, execute moves with damage calculation, and watch the fight unfold in a simple web UI.

## Features

- **Start battles** — Choose your Pokemon and opponent with custom stats (HP, ATK, DEF, SPD)
- **Execute moves** — Turn-based combat with damage calculation, speed order, accuracy, and type effectiveness
- **Battle UI** — Web interface to configure Pokemon, start battles, and pick moves
- **Battle log** — Real-time log of turn results and HP changes
- **Daemo integration** — Backend runs as a Daemo agent with `startBattle`, `executeMove`, and `getBattleState` functions

## Project structure

```
battle-agent/
├── src/
│   ├── index.ts              # Daemo agent entry point
│   └── services/
│       └── BattleFunctions.ts # Battle logic (startBattle, executeMove, getBattleState)
├── battle-agent-ui/
│   ├── index.html            # Battle UI (setup + battle view)
│   └── server.js              # Simple HTTP server for the UI
├── package.json
├── tsconfig.json
└── README.md
```

## Prerequisites

- Node.js 18+
- A [Daemo](https://daemo.ai) account and API key
- (Optional) Anthropic API key for the agent

## Setup

1. **Clone the repo**

   ```bash
   git clone https://github.com/LuminArk-AI/battle-agent.git
   cd battle-agent
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment**

   Copy `.env.example` to `.env` and fill in your keys:

   ```bash
   cp .env.example .env
   ```

   Required in `.env`:

   - `DAEMO_AGENT_API_KEY` — Your Daemo agent API key

   Optional:

   - `ANTHROPIC_API_KEY` — For the agent’s LLM
   - `DAEMO_GATEWAY_URL` — Defaults to `grpc.daemo.com:443` if not set

4. **Configure the UI** (if using the web UI)

   In `battle-agent-ui/index.html`, set your Daemo agent ID and API key (or ensure the UI reads them from your backend/config):

   - `DAEMO_AGENT_ID` — Your Daemo agent ID
   - `DAEMO_API_KEY` — API key used by the UI to call the Daemo backend

## Running the app

### Backend (Daemo agent)

Starts the battle agent so it can handle `startBattle`, `executeMove`, and `getBattleState`:

```bash
npm run dev
```

Keep this running while you use the UI.

### Web UI

Serves the battle UI at `http://localhost:3000`:

```bash
npm run ui
```

Then open [http://localhost:3000](http://localhost:3000) in your browser. Start a battle, then choose moves; the UI parses Daemo responses and updates HP, battle log, and move buttons.

### Build (optional)

```bash
npm run build
npm start
```

## Scripts

| Script   | Description                    |
|----------|--------------------------------|
| `npm run dev`  | Run the Daemo agent (TypeScript) |
| `npm run build`| Compile TypeScript to `dist/`   |
| `npm start`    | Run compiled agent             |
| `npm run ui`   | Serve battle UI on port 3000   |

## How it works

1. **Backend** — Registers a Daemo service with `BattleFunctions` and connects to the Daemo gateway. The agent exposes `startBattle`, `executeMove`, and `getBattleState`.
2. **UI** — Sends natural-language-style requests to the Daemo backend (e.g. “Call startBattle function with …”) and reads battle state from `toolInteractions` in the response.
3. **Battle flow** — User picks Pokemon and stats in the UI → `startBattle` is called → user selects moves → `executeMove` runs damage/speed/accuracy logic and returns updated state → UI updates HP, log, and buttons.

## License

ISC
