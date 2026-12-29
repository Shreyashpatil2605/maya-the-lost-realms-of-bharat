const crypto = require('crypto');
const { SarvamAIClient } = require('sarvamai');
const { NPCS } = require('../data/npcs');
const { BRANCHING_QUESTS, FALLBACK_RIDDLES, QUEST_TEMPLATES } = require('../data/quests');

const MODEL_NAME = 'sarvam-105b';
const REQUEST_TIMEOUT_MS = 12000;

const LANGUAGE_LABELS = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
  ta: 'Tamil',
  bn: 'Bengali',
};

// Server-authoritative store of issued riddles (never sent with answers to client)
const activeRiddles = new Map();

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
    timer = setTimeout(() => reject(new Error('Sarvam API request timed out')), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

function extractJsonObject(raw) {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

function normalizeAnswer(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findQuestForNpc(npcId) {
  return (
    Object.values(QUEST_TEMPLATES).find((q) => q.npcId === npcId) ||
    QUEST_TEMPLATES.quest_gate_of_echoes
  );
}

function pickFallbackRiddle(npcId) {
  const list = FALLBACK_RIDDLES[npcId] || FALLBACK_RIDDLES.elder_aranya;
  return list[Math.floor(Math.random() * list.length)];
}

async function generateRiddleForNpc({ npcId, language = 'en' }) {
  const npc = NPCS[npcId];
  if (!npc) {
    const err = new Error(`Unknown NPC: ${npcId}`);
    err.statusCode = 404;
    throw err;
  }

  const quest = findQuestForNpc(npcId);
  const langName = LANGUAGE_LABELS[language] || 'English';
  const client = getClient();

  let riddleData = null;
  let source = 'fallback';

  if (client) {
    const prompt = [
      `Create one short, clever, family-friendly riddle in ${langName} for the game "MĀYĀ – The Lost Realms of Bharat".`,
      `The riddle is asked by ${npc.name} (${npc.title}) in the Forgotten Village.`,
      `Theme: Indian folklore, nature, temple echoes, lamps, lotus, or blacksmith craft.`,
      `Return ONLY valid JSON with this exact shape:`,
      `{"question":"...","hint":"...","acceptableAnswers":["single word or short phrase"],"explanation":"..."}`,
      `Keep acceptableAnswers to 2-4 simple lowercase answers.`,
    ].join('\n');

    try {
      const response = await withTimeout(
        client.chat.completionsV2({
          model: MODEL_NAME,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 800,
          reasoning_effort: 'low',
          temperature: 0.7,
        }),
        REQUEST_TIMEOUT_MS,
      );

      const parsed = extractJsonObject(response?.choices?.[0]?.message?.content);
      if (
        parsed &&
        typeof parsed.question === 'string' &&
        parsed.question.trim().length > 10 &&
        Array.isArray(parsed.acceptableAnswers) &&
        parsed.acceptableAnswers.length > 0
      ) {
        riddleData = {
          question: parsed.question.trim(),
          hint:
            typeof parsed.hint === 'string' && parsed.hint.trim()
              ? parsed.hint.trim()
              : 'Look around the Forgotten Village for inspiration.',
          acceptableAnswers: parsed.acceptableAnswers
            .map((a) => normalizeAnswer(a))
            .filter(Boolean)
            .slice(0, 6),
          explanation:
            typeof parsed.explanation === 'string' && parsed.explanation.trim()
              ? parsed.explanation.trim()
              : 'Well reasoned, traveler!',
        };
        if (riddleData.acceptableAnswers.length > 0) {
          source = 'sarvam';
        } else {
          riddleData = null;
        }
      }
    } catch (err) {
      console.error('[Sarvam Riddle Error]', err.message || err);
    }
  }

  if (!riddleData) {
    riddleData = pickFallbackRiddle(npcId);
    source = 'fallback';
  }

  const riddleId = crypto.randomUUID();
  activeRiddles.set(riddleId, {
    riddleId,
    npcId,
    questId: quest.id,
    question: riddleData.question,
    hint: riddleData.hint,
    acceptableAnswers: riddleData.acceptableAnswers.map(normalizeAnswer),
    explanation: riddleData.explanation,
    rewardCoins: quest.rewardCoins,
    rewardItem: quest.rewardItem,
    unlocksGate: Boolean(quest.unlocksGate),
    solved: false,
    createdAt: Date.now(),
  });

  // Cap stored riddles to prevent unbounded memory growth
  if (activeRiddles.size > 500) {
    const oldestKey = activeRiddles.keys().next().value;
    if (oldestKey) activeRiddles.delete(oldestKey);
  }

  return {
    riddleId,
    npcId,
    questId: quest.id,
    question: riddleData.question,
    hint: riddleData.hint,
    source,
  };
}

async function validateRiddleAnswer({ riddleId, answer }) {
  const entry = activeRiddles.get(riddleId);
  if (!entry) {
    const err = new Error('Riddle session expired or not found. Ask for a new riddle.');
    err.statusCode = 404;
    throw err;
  }

  if (entry.solved) {
    return {
      correct: true,
      alreadySolved: true,
      feedback: 'You have already solved this trial, traveler.',
      questId: entry.questId,
      reward: null,
    };
  }

  const normalized = normalizeAnswer(answer);
  const isMatch = entry.acceptableAnswers.some(
    (expected) =>
      normalized === expected ||
      (expected.length >= 4 && normalized.includes(expected)),
  );

  if (!isMatch) {
    return {
      correct: false,
      alreadySolved: false,
      feedback: 'Not quite! Reflect on the hint and try again.',
      questId: entry.questId,
      reward: null,
    };
  }

  entry.solved = true;

  // Server-enforced fixed rewards (never AI-chosen)
  return {
    correct: true,
    alreadySolved: false,
    feedback: `Correct! ${entry.explanation}`,
    questId: entry.questId,
    reward: {
      coins: entry.rewardCoins,
      item: entry.rewardItem,
      unlocksGate: entry.unlocksGate,
    },
  };
}

async function generateSideQuest({ regionId = 'forgotten_village', language = 'en' }) {
  const langName = LANGUAGE_LABELS[language] || 'English';
  const client = getClient();

  const fallback = {
    title: 'Whispers by the Sacred Pond',
    description:
      'Walk across the wooden bridge over the Sacred Lotus Pond, visit the Village Shrine, and speak with Kavi Mira about the ancient marigolds.',
    objective: 'Visit the Sacred Lotus Pond and talk to Kavi Mira',
    rewardCoins: 15,
    source: 'fallback',
  };

  if (!client) {
    return fallback;
  }

  const prompt = [
    `Generate one short optional side quest in ${langName} for the "${regionId}" region of "MĀYĀ – The Lost Realms of Bharat".`,
    `Return ONLY valid JSON: {"title":"...","description":"...","objective":"..."}`,
    `Do NOT include coin amounts or items in the JSON; the game server assigns rewards.`,
  ].join('\n');

  try {
    const response = await withTimeout(
      client.chat.completionsV2({
        model: MODEL_NAME,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 700,
        reasoning_effort: 'low',
        temperature: 0.75,
      }),
      REQUEST_TIMEOUT_MS,
    );

    const parsed = extractJsonObject(response?.choices?.[0]?.message?.content);
    if (
      parsed &&
      typeof parsed.title === 'string' &&
      typeof parsed.description === 'string' &&
      typeof parsed.objective === 'string'
    ) {
      return {
        title: parsed.title.trim().slice(0, 80),
        description: parsed.description.trim().slice(0, 240),
        objective: parsed.objective.trim().slice(0, 120),
        rewardCoins: 15,
        source: 'sarvam',
      };
    }
  } catch (err) {
    console.error('[Sarvam Side Quest Error]', err.message || err);
  }

  return fallback;
}

async function resolveQuestBranch({ questId, optionId, language = 'en' }) {
  const quest = BRANCHING_QUESTS[questId];
  if (!quest) {
    const err = new Error(`Unknown branching quest: ${questId}`);
    err.statusCode = 404;
    throw err;
  }
  const option = quest.options[optionId];
  if (!option) {
    const err = new Error(`Invalid option "${optionId}" for quest "${questId}".`);
    err.statusCode = 400;
    throw err;
  }

  let narration = option.fallbackNarration;
  let source = 'fallback';
  const client = getClient();

  if (client) {
    const langName = LANGUAGE_LABELS[language] || 'English';
    const prompt = [
      `You are the Dungeon Master for "MĀYĀ – The Lost Realms of Bharat".`,
      `Quest: "${quest.title}". The player chose: "${option.label}".`,
      `Outcome: ${option.status.toUpperCase()} (${option.outcomeLabel}).`,
      `Write 2 vivid sentences in ${langName} narrating the immediate consequence of this choice.`,
      `Do NOT grant extra items, coins, or stats.`,
    ].join('\n');

    try {
      const response = await withTimeout(
        client.chat.completionsV2({
          model: MODEL_NAME,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 550,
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
      console.error('[Sarvam Branch Quest Error]', err.message || err);
    }
  }

  return {
    questId: quest.id,
    npcId: quest.npcId,
    title: quest.title,
    status: option.status,
    outcomeLabel: option.outcomeLabel,
    narration,
    source,
    reward: {
      coins: option.rewardCoins,
      xp: option.rewardXp,
      item: option.rewardItem,
    },
  };
}

module.exports = {
  generateRiddleForNpc,
  validateRiddleAnswer,
  generateSideQuest,
  resolveQuestBranch,
  QUEST_TEMPLATES,
  BRANCHING_QUESTS,
};
