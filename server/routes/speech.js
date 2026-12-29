const express = require('express');
const { rateLimit } = require('../middleware/rateLimit');
const { synthesizeSpeech, transcribeSpeech } = require('../services/speechService');

const router = express.Router();

router.post('/speech/tts', rateLimit, async (req, res, next) => {
  try {
    const { text, language, npcId } = req.body || {};
    if (typeof text !== 'string' || text.trim().length < 1 || text.length > 1200) {
      return res.status(400).json({ error: 'Text must be 1-1200 characters.' });
    }
    const result = await synthesizeSpeech({
      text,
      language: typeof language === 'string' ? language : 'en',
      npcId: typeof npcId === 'string' ? npcId : 'elder_aranya',
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/speech/stt',
  express.json({ limit: '4mb' }),
  rateLimit,
  async (req, res, next) => {
    try {
      const { audioBase64, mimeType, language } = req.body || {};
      if (typeof audioBase64 !== 'string' || audioBase64.length < 16) {
        return res.status(400).json({ error: 'Valid audioBase64 is required.' });
      }
      const result = await transcribeSpeech({
        audioBase64,
        mimeType: typeof mimeType === 'string' ? mimeType : 'audio/webm',
        language: typeof language === 'string' ? language : 'en',
      });
      return res.json(result);
    } catch (err) {
      return next(err);
    }
  },
);

module.exports = router;
