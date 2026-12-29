const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();
const STORE_PATH = path.join(__dirname, '../data/cloud_saves.json');

function loadStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
    }
  } catch {
    // ignore
  }
  return {};
}

function saveStore(store) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));
  } catch {
    // ignore
  }
}

function cleanAccountId(raw) {
  return String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
}

router.get('/saves/:accountId', (req, res) => {
  const accountId = cleanAccountId(req.params.accountId);
  if (!accountId) return res.status(400).json({ error: 'Invalid accountId.' });
  const store = loadStore();
  res.json({ accountId, slots: store[accountId] || {} });
});

router.post('/saves/:accountId/:slotId', (req, res) => {
  const accountId = cleanAccountId(req.params.accountId);
  const slotId = cleanAccountId(req.params.slotId);
  if (!accountId || !slotId) {
    return res.status(400).json({ error: 'Invalid accountId or slotId.' });
  }
  const { slot } = req.body || {};
  if (!slot || typeof slot !== 'object') {
    return res.status(400).json({ error: 'Invalid save slot payload.' });
  }
  const store = loadStore();
  if (!store[accountId]) store[accountId] = {};
  store[accountId][slotId] = {
    ...slot,
    id: slotId,
    updatedAt: Date.now(),
  };
  saveStore(store);
  res.json({ ok: true, slot: store[accountId][slotId] });
});

router.delete('/saves/:accountId/:slotId', (req, res) => {
  const accountId = cleanAccountId(req.params.accountId);
  const slotId = cleanAccountId(req.params.slotId);
  if (!accountId || !slotId) {
    return res.status(400).json({ error: 'Invalid accountId or slotId.' });
  }
  const store = loadStore();
  if (store[accountId]) {
    delete store[accountId][slotId];
    saveStore(store);
  }
  res.json({ ok: true });
});

module.exports = router;
