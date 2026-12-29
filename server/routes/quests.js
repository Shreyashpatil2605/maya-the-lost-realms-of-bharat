const express = require('express');
const { rateLimit } = require('../middleware/rateLimit');
const {
  BRANCHING_QUESTS,
  generateRiddleForNpc,
  generateSideQuest,
  QUEST_TEMPLATES,
  resolveQuestBranch,
  validateRiddleAnswer,
} = require('../services/questService');

const router = express.Router();

router.get('/quests', (_req, res) => {
  res.json({
    quests: Object.values(QUEST_TEMPLATES),
    branchingQuests: Object.values(BRANCHING_QUESTS),
  });
});

router.post('/quests/branch', rateLimit, async (req, res, next) => {
  try {
    const { questId, optionId, language } = req.body || {};
    if (typeof questId !== 'string' || typeof optionId !== 'string') {
      return res.status(400).json({ error: 'questId and optionId are required.' });
    }
    const result = await resolveQuestBranch({
      questId,
      optionId,
      language: typeof language === 'string' ? language : 'en',
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.post('/quests/riddle', rateLimit, async (req, res, next) => {
  try {
    const { npcId, language } = req.body || {};
    if (typeof npcId !== 'string' || !/^[a-z0-9_]{2,40}$/.test(npcId)) {
      return res.status(400).json({ error: 'Invalid npcId.' });
    }
    const lang = typeof language === 'string' ? language : 'en';
    const riddle = await generateRiddleForNpc({ npcId, language: lang });
    return res.json(riddle);
  } catch (err) {
    return next(err);
  }
});

router.post('/quests/riddle/answer', rateLimit, async (req, res, next) => {
  try {
    const { riddleId, answer } = req.body || {};
    if (typeof riddleId !== 'string' || riddleId.length < 8) {
      return res.status(400).json({ error: 'Invalid riddleId.' });
    }
    if (typeof answer !== 'string' || answer.trim().length < 1 || answer.length > 120) {
      return res.status(400).json({ error: 'Answer must be 1-120 characters.' });
    }
    const result = await validateRiddleAnswer({ riddleId, answer });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.post('/quests/side-quest', rateLimit, async (req, res, next) => {
  try {
    const { regionId, language } = req.body || {};
    const quest = await generateSideQuest({
      regionId: typeof regionId === 'string' ? regionId : 'forgotten_village',
      language: typeof language === 'string' ? language : 'en',
    });
    return res.json(quest);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
