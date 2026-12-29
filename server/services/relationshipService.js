const { NPCS } = require('../data/npcs');

const RELATIONSHIP_LEVELS = [
  { min: -100, max: -51, label: 'Hostile' },
  { min: -50, max: -1, label: 'Distrustful' },
  { min: 0, max: 24, label: 'Neutral' },
  { min: 25, max: 59, label: 'Friendly' },
  { min: 60, max: 84, label: 'Trusted' },
  { min: 85, max: 100, label: 'Loyal' },
];

// Server-authoritative trust deltas & repeatability rules
const ACTION_RULES = {
  riddle_solved: { delta: 15, uniquePerKey: true, summary: 'Solved trial riddle' },
  quest_completed: { delta: 15, uniquePerKey: true, summary: 'Completed quest' },
  quest_compassion: { delta: 20, uniquePerKey: true, summary: 'Chose compassionate quest path' },
  quest_betrayal: { delta: -25, uniquePerKey: true, summary: 'Betrayed trust or dishonored pact' },
  quest_failed: { delta: -15, uniquePerKey: true, summary: 'Failed an important promise' },
  oath_mercy: { delta: 10, uniquePerKey: true, summary: 'Swore the Oath of Compassion' },
  oath_valor: { delta: 5, uniquePerKey: true, summary: 'Swore the Oath of Valor' },
  skill_check_success: { delta: 5, uniquePerKey: true, summary: 'Impressed in a D20 skill check' },
  skill_check_crit_fail: { delta: -5, uniquePerKey: true, summary: 'Fumbled a D20 skill check' },
  gift_herb: { delta: 10, uniquePerKey: false, maxPerNpc: 3, summary: 'Gifted a Healing Herb' },
  steal_attempt: { delta: -20, uniquePerKey: false, maxPerNpc: 3, summary: 'Caught attempting to steal' },
};

// Trust-gated exclusive hidden quests across all 4 realms
const TRUST_UNLOCK_QUESTS = [
  {
    questId: 'trust_elder_mystery',
    npcId: 'elder_aranya',
    minScore: 25,
    title: 'Mystery of the First Pillar',
    description:
      'Elder Aranya trusts you enough to reveal that an ancient pillar beneath the plaza predates the Forgotten Village itself.',
    objective: 'Visit the Temple of Echoes and speak with Sage Veda about the First Pillar.',
    rewardCoins: 35,
  },
  {
    questId: 'trust_mira_veil',
    npcId: 'kavi_mira',
    minScore: 25,
    title: 'Secret of the Lotus Veil',
    description:
      'Kavi Mira shared a whispered verse revealing how the Veil of Maya was woven from starlight and sorrow.',
    objective: 'Carry Mira’s blessing into the Temple of Echoes.',
    rewardCoins: 30,
  },
  {
    questId: 'trust_vikram_legend',
    npcId: 'lohar_vikram',
    minScore: 50,
    title: 'Forge of the Surya Blade',
    description:
      'Lohar Vikram considers you a true comrade and shared the blueprint of the Surya Blade.',
    objective: 'Defeat Stone Rakshasas in the realms to prove worthy of ancient steel.',
    rewardCoins: 45,
  },
  {
    questId: 'trust_veda_chamber',
    npcId: 'sage_veda',
    minScore: 25,
    title: 'The Hidden Chamber of Echoes',
    description:
      'Sage Veda revealed a sealed resonance chamber behind the temple’s northern pillars.',
    objective: 'Find the hidden Treasure Chest in the northwest corner of the Temple.',
    rewardCoins: 35,
  },
  {
    questId: 'trust_tariq_vault',
    npcId: 'nomad_tariq',
    minScore: 25,
    title: 'The Sunken Oasis Vault',
    description:
      'Nomad Tariq marked a forgotten caravan vault hidden beneath the Desert Kingdom’s northwest palms.',
    objective: 'Recover the Desert Treasure Chest and survive the spike traps.',
    rewardCoins: 40,
  },
  {
    questId: 'trust_zoya_illusion',
    npcId: 'mirage_zoya',
    minScore: 25,
    title: 'Trial of the Golden Mirage',
    description:
      'Mirage Weaver Zoya revealed that the Sky Guardian’s fury can be anticipated through mirage discipline.',
    objective: 'Ascend to the Sky Citadel and dodge the Guardian’s telegraphed blasts.',
    rewardCoins: 40,
  },
  {
    questId: 'trust_indra_history',
    npcId: 'herald_indra',
    minScore: 25,
    title: 'Chronicle of the Fallen Guardian',
    description:
      'Fallen Herald Indra entrusted you with the Sky Citadel’s true history before the final clash.',
    objective: 'Defeat the Sky Guardian to shatter the curse of Maya.',
    rewardCoins: 50,
  },
];

function clampScore(score) {
  return Math.max(-100, Math.min(100, Math.round(Number(score) || 0)));
}

function getRelationshipLevel(score) {
  const s = clampScore(score);
  const found = RELATIONSHIP_LEVELS.find((lvl) => s >= lvl.min && s <= lvl.max);
  return found ? found.label : 'Neutral';
}

function applyRelationshipAction({
  npcId,
  actionType,
  actionKey,
  currentRecord,
}) {
  const npc = NPCS[npcId];
  if (!npc) {
    const err = new Error(`Unknown NPC: ${npcId}`);
    err.statusCode = 404;
    throw err;
  }

  const rule = ACTION_RULES[actionType];
  if (!rule) {
    const err = new Error(`Invalid relationship action: ${actionType}`);
    err.statusCode = 400;
    throw err;
  }

  const prevScore = clampScore(currentRecord?.score ?? 0);
  const prevLevel = getRelationshipLevel(prevScore);
  const appliedKeys = Array.isArray(currentRecord?.appliedActionKeys)
    ? [...currentRecord.appliedActionKeys]
    : [];
  const history = Array.isArray(currentRecord?.trustHistory)
    ? [...currentRecord.trustHistory]
    : [];
  const decisions = Array.isArray(currentRecord?.decisions)
    ? [...currentRecord.decisions]
    : [];
  const unlockedQuests = Array.isArray(currentRecord?.unlockedQuests)
    ? [...currentRecord.unlockedQuests]
    : [];

  const dedupeKey = actionKey ? `${actionType}:${actionKey}` : actionType;

  if (rule.uniquePerKey && appliedKeys.includes(dedupeKey)) {
    return {
      npcId,
      npcName: npc.name,
      applied: false,
      reason: 'Action already recorded.',
      delta: 0,
      record: {
        score: prevScore,
        level: prevLevel,
        trustHistory: history,
        decisions,
        appliedActionKeys: appliedKeys,
        unlockedQuests,
        lastInteraction: currentRecord?.lastInteraction || Date.now(),
      },
      newlyUnlockedQuests: [],
    };
  }

  if (rule.maxPerNpc) {
    const count = appliedKeys.filter((k) => k.startsWith(`${actionType}:`) || k === actionType).length;
    if (count >= rule.maxPerNpc) {
      return {
        npcId,
        npcName: npc.name,
        applied: false,
        reason: `Maximum (${rule.maxPerNpc}) reached for this action with ${npc.name}.`,
        delta: 0,
        record: {
          score: prevScore,
          level: prevLevel,
          trustHistory: history,
          decisions,
          appliedActionKeys: appliedKeys,
          unlockedQuests,
          lastInteraction: currentRecord?.lastInteraction || Date.now(),
        },
        newlyUnlockedQuests: [],
      };
    }
  }

  const newScore = clampScore(prevScore + rule.delta);
  const newLevel = getRelationshipLevel(newScore);
  const now = Date.now();

  appliedKeys.push(rule.maxPerNpc ? `${dedupeKey}:${now}` : dedupeKey);
  history.push({
    action: actionType,
    delta: rule.delta,
    summary: rule.summary,
    timestamp: now,
  });
  if (!decisions.includes(rule.summary)) {
    decisions.push(rule.summary);
  }

  const newlyUnlockedQuests = TRUST_UNLOCK_QUESTS.filter(
    (q) =>
      q.npcId === npcId &&
      newScore >= q.minScore &&
      !unlockedQuests.includes(q.questId),
  );

  for (const q of newlyUnlockedQuests) {
    unlockedQuests.push(q.questId);
  }

  return {
    npcId,
    npcName: npc.name,
    applied: true,
    delta: rule.delta,
    previousLevel: prevLevel,
    record: {
      score: newScore,
      level: newLevel,
      trustHistory: history.slice(-10),
      decisions: decisions.slice(-8),
      appliedActionKeys: appliedKeys.slice(-30),
      unlockedQuests,
      lastInteraction: now,
    },
    newlyUnlockedQuests,
  };
}

module.exports = {
  RELATIONSHIP_LEVELS,
  ACTION_RULES,
  TRUST_UNLOCK_QUESTS,
  clampScore,
  getRelationshipLevel,
  applyRelationshipAction,
};
