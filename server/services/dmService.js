const { SarvamAIClient } = require('sarvamai');
const { NPCS } = require('../data/npcs');

const MODEL_NAME = 'sarvam-105b';
const REQUEST_TIMEOUT_MS = 12000;

const LANGUAGE_LABELS = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
  ta: 'Tamil',
  bn: 'Bengali',
};

// Derived from 6-attribute modifiers:
// yodha: CHA 12 (+1), WIS 10 (+0), INT 10 (+0)
// rishi: CHA 13 (+1), WIS 16 (+3), INT 15 (+2)
// vanara_scout: CHA 12 (+1), WIS 12 (+1), INT 11 (+0)
const CLASS_MODIFIERS = {
  yodha: {
    persuasion: 1,
    insight: 0,
    lore: 0,
    investigation: 0,
    perception: 1,
    stealth: 0,
    survival: 2,
  },
  rishi: {
    persuasion: 1,
    insight: 3,
    lore: 2,
    investigation: 2,
    perception: 3,
    stealth: 0,
    survival: 1,
  },
  vanara_scout: {
    persuasion: 1,
    insight: 1,
    lore: 0,
    investigation: 1,
    perception: 2,
    stealth: 4,
    survival: 3,
  },
};

const SKILL_DCS = {
  persuasion: 12,
  insight: 11,
  lore: 13,
  investigation: 12,
  perception: 11,
  stealth: 12,
  survival: 12,
};

const ALL_SKILLS = Object.keys(SKILL_DCS);

function getClient() {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey || apiKey === 'your_sarvam_api_key_here') {
    return null;
  }
  return new SarvamAIClient({ apiSubscriptionKey: apiKey });
}

function withTimeout(promise, ms) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Sarvam DM request timed out')), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

async function performSkillCheck({
  npcId,
  skill = 'persuasion',
  heroClass = 'yodha',
  language = 'en',
}) {
  const npc = NPCS[npcId];
  if (!npc) {
    const err = new Error(`Unknown NPC: ${npcId}`);
    err.statusCode = 404;
    throw err;
  }

  const validSkill = ALL_SKILLS.includes(skill) ? skill : 'persuasion';
  const mods = CLASS_MODIFIERS[heroClass] || CLASS_MODIFIERS.yodha;
  const modifier = mods[validSkill] ?? 0;
  const dc = SKILL_DCS[validSkill];

  const d20 = Math.floor(Math.random() * 20) + 1;
  const total = d20 + modifier;
  const isCritSuccess = d20 === 20;
  const isCritFail = d20 === 1;
  const success = isCritSuccess || (!isCritFail && total >= dc);

  const fallbackSuccess = `${npc.name} is impressed by your ${validSkill} check! They lean in and share a helpful truth: "${npc.knowledge[0]}"`;
  const fallbackFail = `${npc.name} narrows their eyes and remains guarded. Your ${validSkill} attempt falls short—perhaps a different approach or another villager can help.`;

  const client = getClient();
  if (!client) {
    return {
      skill: validSkill,
      d20,
      modifier,
      total,
      dc,
      success,
      isCritSuccess,
      isCritFail,
      narration: success ? fallbackSuccess : fallbackFail,
      source: 'fallback',
    };
  }

  const langName = LANGUAGE_LABELS[language] || 'English';
  const prompt = [
    `You are the Dungeon Master for the D&D-inspired Indian fantasy RPG "MĀYĀ – The Lost Realms of Bharat".`,
    `The player (${heroClass}) just rolled a ${validSkill.toUpperCase()} check while speaking with ${npc.name} (${npc.title}).`,
    `Roll details: d20=${d20}, modifier=+${modifier}, total=${total} vs DC ${dc}. Outcome: ${
      isCritSuccess
        ? 'CRITICAL SUCCESS (Natural 20!)'
        : isCritFail
          ? 'CRITICAL FAILURE (Natural 1!)'
          : success
            ? 'SUCCESS'
            : 'FAILURE'
    }.`,
    `NPC Knowledge: ${npc.knowledge.join(' | ')}`,
    `Write a vivid 2-3 sentence D&D Dungeon Master narration in ${langName}.`,
    success
      ? `On success, reveal a subtle useful clue from the NPC's knowledge without giving away any riddle answer directly.`
      : `On failure, describe how the NPC politely deflects or teases the player without blocking main progression.`,
    `Do NOT mention JSON, APIs, or grant coins/items.`,
  ].join('\n');

  try {
    const response = await withTimeout(
      client.chat.completionsV2({
        model: MODEL_NAME,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 750,
        reasoning_effort: 'low',
        temperature: 0.75,
      }),
      REQUEST_TIMEOUT_MS,
    );

    const text = response?.choices?.[0]?.message?.content?.trim();
    return {
      skill: validSkill,
      d20,
      modifier,
      total,
      dc,
      success,
      isCritSuccess,
      isCritFail,
      narration: text || (success ? fallbackSuccess : fallbackFail),
      source: text ? 'sarvam' : 'fallback',
    };
  } catch (err) {
    console.error('[Sarvam DM Error]', err.message || err);
    return {
      skill: validSkill,
      d20,
      modifier,
      total,
      dc,
      success,
      isCritSuccess,
      isCritFail,
      narration: success ? fallbackSuccess : fallbackFail,
      source: 'fallback',
    };
  }
}

const BRANCH_OUTCOMES = {
  mercy: {
    id: 'mercy',
    title: 'Oath of Compassion',
    rewardCoins: 15,
    rewardItem: { id: 'healing_herb', name: 'Healing Herb', type: 'consumable' },
    fallback:
      'You swear the Oath of Compassion—vowing to free the corrupted Sky Guardian rather than destroy his spirit. Elder Aranya bows deeply and hands you a blessed Healing Herb (+15 Coins).',
  },
  valor: {
    id: 'valor',
    title: 'Oath of Valor',
    rewardCoins: 25,
    rewardItem: null,
    fallback:
      'You swear the Oath of Valor—vowing to strike down any darkness threatening Bharat. Elder Aranya nods with fierce pride and awards you 25 Gold Mudras for your campaign.',
  },
};

async function resolveBranchChoice({ choice = 'mercy', heroClass = 'yodha', language = 'en' }) {
  const outcome = BRANCH_OUTCOMES[choice] || BRANCH_OUTCOMES.mercy;
  const client = getClient();
  let narration = outcome.fallback;
  let source = 'fallback';

  if (client) {
    const langName = LANGUAGE_LABELS[language] || 'English';
    const prompt = [
      `You are the Dungeon Master for "MĀYĀ – The Lost Realms of Bharat".`,
      `The player (${heroClass}) has just chosen the "${outcome.title}" (${outcome.id}) regarding the Sky Guardian's curse.`,
      `Write a 2-sentence dramatic D&D narration in ${langName} acknowledging this oath and its moral weight.`,
      `Do NOT grant extra coins, items, or stats.`,
    ].join('\n');

    try {
      const response = await withTimeout(
        client.chat.completionsV2({
          model: MODEL_NAME,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 600,
          reasoning_effort: 'low',
          temperature: 0.7,
        }),
        REQUEST_TIMEOUT_MS,
      );
      const text = response?.choices?.[0]?.message?.content?.trim();
      if (text) {
        narration = text;
        source = 'sarvam';
      }
    } catch (err) {
      console.error('[Sarvam Branch Error]', err.message || err);
    }
  }

  return {
    choice: outcome.id,
    title: outcome.title,
    narration,
    source,
    reward: {
      coins: outcome.rewardCoins,
      item: outcome.rewardItem,
    },
  };
}

async function generateEncounterNarration({
  event = 'arena_victory',
  heroClass = 'yodha',
  language = 'en',
}) {
  const fallbacks = {
    arena_victory:
      'The Agni Wyrm crashes onto the emerald stones as the last embers fade. Your tactical mastery echoes across the Lost Realms!',
    arena_defeat:
      'The Wyrm’s searing breath forces your party to retreat. Yet every scar teaches a wiser strategy for the next clash.',
  };

  const fallback = fallbacks[event] || fallbacks.arena_victory;
  const client = getClient();
  if (!client) {
    return { narration: fallback, source: 'fallback' };
  }

  const langName = LANGUAGE_LABELS[language] || 'English';
  const prompt = [
    `You are the Dungeon Master for "MĀYĀ – The Lost Realms of Bharat".`,
    `Narrate the outcome of a 2.5D tactical battle (${event}) for a ${heroClass} hero in 2 short, simple sentences in ${langName} using easy everyday words.`,
  ].join('\n');

  try {
    const response = await withTimeout(
      client.chat.completionsV2({
        model: MODEL_NAME,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 550,
        reasoning_effort: 'low',
        temperature: 0.75,
      }),
      REQUEST_TIMEOUT_MS,
    );
    const text = response?.choices?.[0]?.message?.content?.trim();
    return {
      narration: text || fallback,
      source: text ? 'sarvam' : 'fallback',
    };
  } catch {
    return { narration: fallback, source: 'fallback' };
  }
}

async function performExplorationCheck({
  targetName = 'Ancient Mechanism',
  skill = 'investigation',
  dc,
  heroClass = 'yodha',
  language = 'en',
}) {
  const validSkill = ALL_SKILLS.includes(skill) ? skill : 'investigation';
  const mods = CLASS_MODIFIERS[heroClass] || CLASS_MODIFIERS.yodha;
  const modifier = mods[validSkill] ?? 0;
  const resolvedDc =
    typeof dc === 'number' && dc >= 5 && dc <= 25
      ? Math.round(dc)
      : SKILL_DCS[validSkill];

  const d20 = Math.floor(Math.random() * 20) + 1;
  const total = d20 + modifier;
  const isCritSuccess = d20 === 20;
  const isCritFail = d20 === 1;
  const success = isCritSuccess || (!isCritFail && total >= resolvedDc);

  const fallbackSuccess = `Your ${validSkill} check (${total} vs DC ${resolvedDc}) succeeds at ${targetName}, revealing its hidden secret!`;
  const fallbackFail = `Your ${validSkill} check (${total} vs DC ${resolvedDc}) falls short at ${targetName}. Study the surroundings and try again.`;

  const client = getClient();
  if (!client) {
    return {
      skill: validSkill,
      d20,
      modifier,
      total,
      dc: resolvedDc,
      success,
      isCritSuccess,
      isCritFail,
      narration: success ? fallbackSuccess : fallbackFail,
      source: 'fallback',
    };
  }

  const langName = LANGUAGE_LABELS[language] || 'English';
  const prompt = [
    `You are the Dungeon Master for "MĀYĀ – The Lost Realms of Bharat".`,
    `The player (${heroClass}) rolled a ${validSkill.toUpperCase()} check on "${targetName}".`,
    `Roll: d20=${d20}, modifier=+${modifier}, total=${total} vs DC ${resolvedDc}. Outcome: ${
      isCritSuccess ? 'CRITICAL SUCCESS' : isCritFail ? 'CRITICAL FAILURE' : success ? 'SUCCESS' : 'FAILURE'
    }.`,
    `Write a vivid 1-2 sentence D&D narration in ${langName} describing what happens.`,
  ].join('\n');

  try {
    const response = await withTimeout(
      client.chat.completionsV2({
        model: MODEL_NAME,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 350,
        reasoning_effort: 'low',
        temperature: 0.7,
      }),
      REQUEST_TIMEOUT_MS,
    );
    const text = response?.choices?.[0]?.message?.content?.trim();
    return {
      skill: validSkill,
      d20,
      modifier,
      total,
      dc: resolvedDc,
      success,
      isCritSuccess,
      isCritFail,
      narration: text || (success ? fallbackSuccess : fallbackFail),
      source: text ? 'sarvam' : 'fallback',
    };
  } catch {
    return {
      skill: validSkill,
      d20,
      modifier,
      total,
      dc: resolvedDc,
      success,
      isCritSuccess,
      isCritFail,
      narration: success ? fallbackSuccess : fallbackFail,
      source: 'fallback',
    };
  }
}

module.exports = {
  performSkillCheck,
  performExplorationCheck,
  resolveBranchChoice,
  generateEncounterNarration,
};
