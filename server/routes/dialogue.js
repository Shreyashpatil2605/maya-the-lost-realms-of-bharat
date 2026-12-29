const express = require('express');
const { rateLimit, validateDialogueBody } = require('../middleware/rateLimit');
const { generateNpcDialogue } = require('../services/sarvamService');

const router = express.Router();

router.post('/dialogue', rateLimit, validateDialogueBody, async (req, res, next) => {
  try {
    const { npcId, message, history, context } = req.body;
    const result = await generateNpcDialogue({
      npcId,
      message,
      history,
      context,
    });
    res.json({
      ...result,
      timestamp: Date.now(),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
