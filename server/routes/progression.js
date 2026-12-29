const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();
const STORE_PATH = path.join(__dirname, '../data/leaderboards.json');

const ACHIEVEMENTS_CATALOG = [
  { id: 'first_blood', title: 'First Blood', description: 'Defeat your first enemy in combat.', xp: 20 },
  { id: 'treasure_hunter', title: 'Treasure Hunter', description: 'Open 3 or more treasure chests.', xp: 30 },
  { id: 'realm_explorer', title: 'Realm Explorer', description: 'Discover 3 or more landmarks across Bharat.', xp: 35 },
  { id: 'dragon_slayer', title: 'Dragon Slayer', description: 'Conquer the Agni Wyrm in the 2.5D Tactical Arena.', xp: 60 },
  { id: 'legendary_guardian', title: 'Legendary Guardian', description: 'Defeat the Sky Guardian and complete the campaign.', xp: 100 },
  { id: 'master_of_secrets', title: 'Master of Secrets', description: 'Unlock a secret door or hidden dungeon puzzle.', xp: 45 },
  { id: 'companion_keeper', title: 'Companion Keeper', description: 'Unlock or level up a magical companion.', xp: 30 },
];

function loadBoard() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
    }
  } catch {
    // fallback below
  }
  return { endless: [], challenge: [] };
}

function saveBoard(board) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(board, null, 2));
  } catch {
    // ignore disk errors
  }
}

router.get('/progression/achievements', (_req, res) => {
  res.json({ achievements: ACHIEVEMENTS_CATALOG });
});

router.get('/progression/leaderboards', (_req, res) => {
  const board = loadBoard();
  res.json(board);
});

router.post('/progression/leaderboard', (req, res) => {
  const {
    mode = 'endless',
    playerName = 'Hero',
    heroClass = 'yodha',
    wavesCleared = 0,
    kills = 0,
    durationSec = 10,
    achievementsCount = 0,
    challengeId = 'time_trial',
  } = req.body || {};

  const safeName = String(playerName).replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 20) || 'Hero';
  const safeWaves = Math.max(0, Math.min(100, Math.floor(Number(wavesCleared) || 0)));
  const safeKills = Math.max(0, Math.min(500, Math.floor(Number(kills) || 0)));
  const safeDuration = Math.max(3, Math.min(7200, Math.floor(Number(durationSec) || 10)));
  const safeAch = Math.max(0, Math.min(ACHIEVEMENTS_CATALOG.length, Math.floor(Number(achievementsCount) || 0)));

  // Server-authoritative score calculation (client cannot submit raw arbitrary score)
  const computedScore = safeWaves * 120 + safeKills * 25 + safeAch * 40;

  const board = loadBoard();
  if (mode === 'endless') {
    board.endless.push({
      playerName: safeName,
      heroClass,
      wavesCleared: safeWaves,
      kills: safeKills,
      score: computedScore,
      achievementsCount: safeAch,
      recordedAt: new Date().toISOString(),
    });
    board.endless.sort((a, b) => b.score - a.score);
    board.endless = board.endless.slice(0, 15);
  } else {
    board.challenge.push({
      playerName: safeName,
      heroClass,
      challengeId: String(challengeId).slice(0, 24),
      durationSec: safeDuration,
      score: computedScore,
      recordedAt: new Date().toISOString(),
    });
    board.challenge.sort((a, b) => a.durationSec - b.durationSec);
    board.challenge = board.challenge.slice(0, 15);
  }

  saveBoard(board);
  res.json({ ok: true, computedScore, board });
});

module.exports = router;
