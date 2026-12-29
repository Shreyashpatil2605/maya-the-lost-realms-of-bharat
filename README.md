# MĀYĀ – The Lost Realms of Bharat

A retro top-down 2D pixel-art adventure game built with **Phaser 3**, **React**, **TypeScript**, **Node.js/Express**, and **Sarvam AI** (`sarvam-105b`, `saaras:v4`, `bulbul:v3`).

## Project Structure

- `client/` — React + TypeScript + Vite + Phaser 3 frontend
- `server/` — Express backend securing Sarvam AI API calls, rate limiting, and server-authoritative quest/riddle validation

## Environment Setup

Create `server/.env` (see `server/.env.example`):

```env
PORT=3001
SARVAM_API_KEY=your_sarvam_api_key_here
```

> If `SARVAM_API_KEY` is omitted, the game remains playable using curated offline fallback dialogue and riddles.

## Local Development

Start the backend in Terminal 1:
```bash
cd maya-game/server
npm install
npm run dev
```

Start the frontend in Terminal 2:
```bash
cd maya-game/client
npm install
npm run dev
```

Open `http://localhost:5173`.

## Production Build & Single-Server Deployment

1. Build the frontend:
   ```bash
   cd maya-game/client
   npm run build
   ```
2. Start the Express server (automatically serves `client/dist` alongside `/api/*`):
   ```bash
   cd maya-game/server
   npm start
   ```

## Controls

- `WASD` / `Arrow Keys` — Move
- `E` — Talk to nearby NPC
- `Space` — Melee Strike
- `Q` — Chakra Wave (AoE special)
- `J` — Quest Journal & AI Side Quests
- `I` — Inventory / Satchel
- `P` — Pause Menu
