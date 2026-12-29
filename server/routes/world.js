const express = require('express');
const { rateLimit } = require('../middleware/rateLimit');
const {
  applyWorldEvent,
  evaluateStoryEnding,
} = require('../services/worldStateService');

const router = express.Router();

router.post('/world/event', rateLimit, (req, res, next) => {
  try {
    const { eventId, currentWorldState } = req.body || {};
    if (typeof eventId !== 'string' || !eventId.trim()) {
      return res.status(400).json({ error: 'eventId is required.' });
    }
    const result = applyWorldEvent({
      eventId: eventId.trim(),
      currentWorldState,
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.post('/world/ending', rateLimit, (req, res) => {
  const { worldState, relationships, completedQuests } = req.body || {};
  const ending = evaluateStoryEnding({
    worldState,
    relationships,
    completedQuests: Number(completedQuests) || 0,
  });
  return res.json(ending);
});

module.exports = router;
