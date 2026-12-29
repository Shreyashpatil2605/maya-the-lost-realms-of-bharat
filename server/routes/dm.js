const express = require('express');
const { rateLimit } = require('../middleware/rateLimit');
const {
  generateEncounterNarration,
  performExplorationCheck,
  performSkillCheck,
  resolveBranchChoice,
} = require('../services/dmService');

const router = express.Router();

router.post('/dm/skill-check', rateLimit, async (req, res, next) => {
  try {
    const { npcId, skill, heroClass, language } = req.body || {};
    if (typeof npcId !== 'string' || !/^[a-z0-9_]{2,40}$/.test(npcId)) {
      return res.status(400).json({ error: 'Invalid npcId.' });
    }
    const result = await performSkillCheck({
      npcId,
      skill: typeof skill === 'string' ? skill : 'persuasion',
      heroClass: typeof heroClass === 'string' ? heroClass : 'yodha',
      language: typeof language === 'string' ? language : 'en',
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.post('/dm/explore-check', rateLimit, async (req, res, next) => {
  try {
    const { targetName, skill, dc, heroClass, language } = req.body || {};
    const result = await performExplorationCheck({
      targetName: typeof targetName === 'string' ? targetName.slice(0, 80) : 'Hidden Secret',
      skill: typeof skill === 'string' ? skill : 'investigation',
      dc: typeof dc === 'number' ? dc : undefined,
      heroClass: typeof heroClass === 'string' ? heroClass : 'yodha',
      language: typeof language === 'string' ? language : 'en',
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.post('/dm/branch-choice', rateLimit, async (req, res, next) => {
  try {
    const { choice, heroClass, language } = req.body || {};
    if (choice !== 'mercy' && choice !== 'valor') {
      return res.status(400).json({ error: 'Choice must be mercy or valor.' });
    }
    const result = await resolveBranchChoice({
      choice,
      heroClass: typeof heroClass === 'string' ? heroClass : 'yodha',
      language: typeof language === 'string' ? language : 'en',
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.post('/dm/encounter-narration', rateLimit, async (req, res, next) => {
  try {
    const { event, heroClass, language } = req.body || {};
    const result = await generateEncounterNarration({
      event: typeof event === 'string' ? event : 'arena_victory',
      heroClass: typeof heroClass === 'string' ? heroClass : 'yodha',
      language: typeof language === 'string' ? language : 'en',
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
