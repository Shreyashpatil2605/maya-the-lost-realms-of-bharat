# MĀYĀ – The Lost Realms of Bharat

**MĀYĀ – The Lost Realms of Bharat** is a 2D pixel-art side-scrolling action RPG and D&D-inspired tactical adventure built with **Phaser 3**, **React**, **TypeScript**, **Node.js / Express**, and **Sarvam AI** (`sarvam-105b` + Sarvam Speech APIs).

Explore four Indian-folklore realms, battle mythical enemies and bosses with D20 combat mechanics, solve riddles, build relationships with living NPCs powered by Sarvam AI, and command allies in a 2.5D isometric Tactical Arena.

---

## Screenshots

### Forgotten Village & Companions
![Forgotten Village Gameplay](docs/screenshots/forgotten-village.png)

### Temple of Echoes
![Temple of Echoes](docs/screenshots/temple-of-echoes.png)

### Underground Vaults, Lava Traps & Crowned Warlord Boss
![Underground Cave and Boss](docs/screenshots/underground-cave-boss.png)

### Desert Kingdom — Agni Wyrm Dragon Boss
![Agni Wyrm Dragon Boss](docs/screenshots/desert-dragon-boss.png)

### 2.5D Isometric Tactical Arena
![2.5D Tactical Arena](docs/screenshots/tactical-arena.png)

---

## Key Features

- **4 Side-Scrolling Realms + Hidden Vaults:** Forgotten Village, Temple of Echoes, Desert Kingdom, and Sky Citadel, with ladders, floating platforms, secret doors, puzzles, lava pools, swinging pendulums, and underground boss rooms.
- **D&D-Inspired RPG Progression:** Choose between **Yodha**, **Rishi**, and **Vanara Scout** with 6 attributes (`STR`, `DEX`, `CON`, `INT`, `WIS`, `CHA`), D20 attack rolls, Armor Class (`AC`), saving throws, skill checks, equipment slots, crafting, and weapon upgrades (`+1` to `+3`).
- **Sarvam AI (`sarvam-105b`) Living NPCs & DM:** Contextual conversations in **5 languages** (**English**, **Hindi**, **Marathi**, **Tamil**, **Bengali**) with persistent NPC memory, trust/relationship scores (`-100` to `+100`), hidden quests, branching choices, and dynamic world consequences.
- **Voice Interaction:** Optional Speech-to-Text player input and Text-to-Speech NPC voices (`bulbul:v3` with speakers `shubh`, `kavya`, and `aditya`).
- **Companions, Endless Mode & Challenges:** Unlock and level up 4 companions (*Agni Cub*, *Vayu Bird*, *Naga Spirit*, *Lotus Fairy*), play Endless Adventure, Boss Rush, Time Trial, and No-Damage Trial, and sync multiple save slots.
- **2.5D Tactical Arena:** Turn-based isometric grid combat with initiative order, movement range, special abilities, and AI narration.

---

## Tech Stack

- **Frontend (`client/`):** React, TypeScript, Vite, Phaser 3
- **Backend (`server/`):** Node.js, Express, `sarvamai` SDK
- **AI & Speech:** Sarvam AI `sarvam-105b` (NPC dialogue & Dungeon Master), Sarvam TTS (`bulbul:v3`), Sarvam STT

---

## Environment Setup

### 1. Backend (`server/.env`)
Create `server/.env` from `server/.env.example`:

```env
PORT=3001
SARVAM_API_KEY=your_sarvam_api_key_here
```

> If `SARVAM_API_KEY` is omitted, the game remains playable using curated offline fallback dialogue and riddles.

### 2. Frontend (`client/.env.production`)
For production deployments, set `VITE_API_BASE_URL` (leave unset in local dev to use the Vite `/api` proxy):

```env
VITE_API_BASE_URL=https://maya-the-lost-realms-of-bharat.vercel.app
```

---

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

---

## Production Build

```bash
cd maya-game/client
npm run build
```

---

## Controls

| Key | Action |
| --- | --- |
| `A` / `D` or `←` / `→` | Move Left / Right |
| `W` / `K` / `↑` | Jump & Double Jump (or Climb Ladders) |
| `F` / `Space` | Weapon Attack (D20 roll) |
| `Q` | Chakra Wave (AoE special) |
| `E` | Talk to NPC / Open Chests, Doors, Portals & Levers |
| `C` | Hero Character Sheet |
| `J` | Quest Journal & World Status |
| `I` | Inventory, Equipment, Crafting & Upgrades |
| `B` | Companions |
| `R` | NPC Trust & Relationships |
| `P` | Pause Menu |
