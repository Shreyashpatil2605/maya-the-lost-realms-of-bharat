const express = require('express');
const { rateLimit } = require('../middleware/rateLimit');
const {
  applyRelationshipAction,
  RELATIONSHIP_LEVELS,
  TRUST_UNLOCK_QUESTS,
} = require('../services/relationshipService');

const router = express.Router();

router.get('/relationships/config', (_req, res) => {
  res.json({
    levels: RELATIONSHIP_LEVELS,
    trustQuests: TRUST_UNLOCK_QUESTS,
  });
});

router.post('/relationships/action', rateLimit, (req, res, next) => {
  try {
    const { npcId, actionType, actionKey, currentRecord } = req.body || {};
    if (typeof npcId !== 'string' || !/^[a-z0-9_]{2,40}$/.test(npcId)) {
      return res.status(400).json({ error: 'Invalid npcId.' });
    }
    if (typeof actionType !== 'string' || !actionType.trim()) {
      return res.status(400).json({ error: 'actionType is required.' });
    }

    const result = applyRelationshipAction({
      npcId,
      actionType: actionType.trim(),
      actionKey: typeof actionKey === 'string' ? actionKey.trim().slice(0, 60) : undefined,
      currentRecord: currentRecord && typeof currentRecord === 'object' ? currentRecord : undefined,
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
