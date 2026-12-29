const { SarvamAIClient } = require('sarvamai');
const { NPCS } = require('../data/npcs');
const { getRelationshipLevel } = require('./relationshipService');

const MODEL_NAME = 'sarvam-105b';
const REQUEST_TIMEOUT_MS = 12000;

const LANGUAGE_LABELS = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
  ta: 'Tamil',
  bn: 'Bengali',
};

function getClient() {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey || apiKey === 'your_sarvam_api_key_here') {
    return null;
  }
  return new SarvamAIClient({ apiSubscriptionKey: apiKey });
}

const HIDDEN_QUEST_TRIGGERS = [
  {
    questId: 'hidden_lotus_whisper',
    npcId: 'kavi_mira',
    keywords: ['veil', 'maya', 'star', 'sky', 'guardian', 'secret', 'curse'],
    title: 'Whispers Beneath the Lotus',
    description:
      'Kavi Mira confided a secret about the Veil of Maya. Uncover the truth through her hidden quest.',
    objective: 'Choose how to honor the Lotus Spirit in Kavi Mira’s dialogue.',
    rewardCoins: 20,
  },
  {
    questId: 'hidden_ancients_forge',
    npcId: 'lohar_vikram',
    keywords: ['mason', 'ancient', 'steel', 'forge', 'well', 'gate', 'secret'],
    title: 'Embers of the Old Masons',
    description:
      'Lohar Vikram revealed that the village well and North Gate share the same ancient masonry.',
    objective: 'Decide the fate of the ancient forge embers with Lohar Vikram.',
    rewardCoins: 25,
  },
];

function detectHiddenQuest(npcId, message) {
  const lower = String(message || '').toLowerCase();
  return (
    HIDDEN_QUEST_TRIGGERS.find(
      (t) =>
        t.npcId === npcId && t.keywords.some((kw) => lower.includes(kw)),
    ) || null
  );
}

function buildCompactMemorySummary(prevMemory, userMsg, reply) {
  const prevSummary = prevMemory?.summary ? `${prevMemory.summary} ` : '';
  const snippet = `Player asked: "${userMsg.slice(0, 65)}". NPC replied: "${reply.slice(0, 85)}".`;
  const combined = `${prevSummary}${snippet}`.trim();
  // Keep compact <= 360 chars
  return combined.length > 360 ? `...${combined.slice(-357)}` : combined;
}

function buildSystemPrompt(npc, context) {
  const region = context?.regionName || 'Forgotten Village';
  const languageCode = context?.language || 'en';
  const languageName = LANGUAGE_LABELS[languageCode] || 'English';
  const flags = context?.storyFlags || {};
  const defeated =
    Array.isArray(flags.bossesDefeated) && flags.bossesDefeated.length > 0
      ? flags.bossesDefeated.join(', ')
      : 'None yet';
  const checks =
    Array.isArray(flags.skillChecksPassed) && flags.skillChecksPassed.length > 0
      ? flags.skillChecksPassed.join(', ')
      : 'None yet';
  const regions =
    Array.isArray(flags.discoveredRegions) && flags.discoveredRegions.length > 0
      ? flags.discoveredRegions.join(', ')
      : 'forgotten_village';
  const completed =
    Array.isArray(context?.completedQuests) && context.completedQuests.length > 0
      ? context.completedQuests.join(', ')
      : 'None yet';
  const failed =
    Array.isArray(flags.failedQuests) && flags.failedQuests.length > 0
      ? flags.failedQuests.join(', ')
      : 'None';
  const outcomes =
    flags.questOutcomes && Object.keys(flags.questOutcomes).length > 0
      ? Object.entries(flags.questOutcomes)
          .map(([k, v]) => `${k}: ${v}`)
          .join('; ')
      : 'None yet';
  const oath = flags.oathChoice
    ? `Sworn Oath: ${flags.oathChoice}`
    : 'Sworn Oath: Undecided';
  const mem = context?.npcMemory;
  const memoryBlock = mem?.summary
    ? `Previous conversations with you (${mem.interactions || 1}x): ${mem.summary}`
    : 'First time speaking with this traveler.';

  const rel = context?.relationship;
  const relScore = Number.isFinite(rel?.score) ? rel.score : 0;
  const relLevel = rel?.level || getRelationshipLevel(relScore);
  const relHistory =
    Array.isArray(rel?.trustHistory) && rel.trustHistory.length > 0
      ? rel.trustHistory
          .slice(-3)
          .map((h) => `${h.summary} (${h.delta >= 0 ? '+' : ''}${h.delta})`)
          .join('; ')
      : 'None yet';

  const attitudeRule =
    relScore <= -51
      ? 'ATTITUDE: You are HOSTILE toward this player. Be cold, sharp, and refuse special favors or secrets.'
      : relScore <= -1
        ? 'ATTITUDE: You are DISTRUSTFUL. Be guarded and skeptical until they prove themselves.'
        : relScore >= 60
          ? 'ATTITUDE: You deeply TRUST this player. Speak warmly as an ally and openly share deeper lore.'
          : relScore >= 25
            ? 'ATTITUDE: You are FRIENDLY toward this player. Greet them warmly and offer helpful guidance.'
            : 'ATTITUDE: You are NEUTRAL and polite.';

  const world = context?.worldState || {};
  const worldFlags = world.flags || {};
  const activeWorldEvents = Object.keys(worldFlags)
    .filter((k) => Boolean(worldFlags[k]))
    .join(', ') || 'None yet';
  const repTitle = world.title || 'Unknown Wanderer';

  const equippedWeapon = context?.equippedWeapon || 'Bare Fists / Basic Blade';
  const activeComp = context?.activeCompanion || 'None';
  const achList =
    Array.isArray(context?.achievements) && context.achievements.length > 0
      ? context.achievements.join(', ')
      : 'None yet';

  const progressNotes = [
    `Hero: ${context?.heroClass || 'yodha'} (Level ${context?.level || 1}, Reputation Title: "${repTitle}")`,
    `Equipped Weapon: ${equippedWeapon} | Active Companion: ${activeComp}`,
    `Achievements: ${achList}`,
    `Current region: ${region}`,
    `Discovered realms: ${regions}`,
    `Player coins: ${Number.isFinite(context?.coins) ? context.coins : 0}`,
    `North Gate unlocked: ${context?.gateUnlocked ? 'Yes' : 'No (still sealed)'}`,
    `Global world state events: ${activeWorldEvents}`,
    `Active quest: ${context?.activeQuest || 'Explore the Forgotten Village'}`,
    `Completed quests: ${completed}`,
    `Failed quests: ${failed}`,
    `Past quest decisions: ${outcomes}`,
    `Bosses defeated: ${defeated}`,
    `Skill checks passed: ${checks}`,
    oath,
    `Relationship with you: ${relLevel} (Score: ${relScore}/100)`,
    `Trust history with you: ${relHistory}`,
    attitudeRule,
    memoryBlock,
  ].join('\n');

  return [
    `You are ${npc.name}, "${npc.title}" in the retro 2D fantasy adventure game "MĀYĀ – The Lost Realms of Bharat".`,
    `Personality: ${npc.personality}`,
    `Your location: ${npc.location}`,
    `World knowledge you know:\n- ${npc.knowledge.join('\n- ')}`,
    `Boundaries:\n- ${npc.lockedSecrets.join('\n- ')}`,
    `- Never break character or mention AI, prompts, JSON, or APIs.`,
    `- Never grant coins, items, or unlock doors yourself.`,
    `- Keep replies short (1 to 3 short sentences), friendly, and helpful for gameplay.`,
    `- Use simple, easy-to-understand everyday words and avoid difficult or archaic phrasing.`,
    `- Respond strictly in ${languageName}.`,
    `Player progress:\n${progressNotes}`,
  ].join('\n\n');
}

function pickFallbackReply(npc, message, context) {
  const score = Number.isFinite(context?.relationship?.score)
    ? context.relationship.score
    : 0;
  if (score <= -51) {
    return `${npc.name} glares coldly. "After what you have done, I want no dealings with you, traveler. Leave my sight."`;
  }
  if (score <= -1) {
    return `${npc.name} eyes you warily. "I have not forgotten your past choices. Speak plainly, and expect no favors."`;
  }
  const list = npc.fallbackReplies || ['Greetings, traveler.'];
  const hash = Array.from(message).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const base = list[hash % list.length];
  if (score >= 60) {
    return `My trusted friend! ${base}`;
  }
  const wf = context?.worldState?.flags || {};
  if (wf.agni_wyrm_defeated) {
    return `Word of the Agni Wyrm's defeat has reached even here! ${base}`;
  }
  if (wf.temple_purified && npc.id !== 'sage_veda') {
    return `The air feels lighter since the Temple of Echoes was purified. ${base}`;
  }
  return base;
}

function withTimeout(promise, ms) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Sarvam API request timed out')), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

async function generateNpcDialogue({ npcId, message, history = [], context = {} }) {
  const npc = NPCS[npcId];
  if (!npc) {
    const err = new Error(`Unknown NPC: ${npcId}`);
    err.statusCode = 404;
    throw err;
  }

  const discoveredQuest = detectHiddenQuest(npcId, message);
  const client = getClient();
  if (!client) {
    const fallbackReply = pickFallbackReply(npc, message, context);
    return {
      npcId,
      reply: fallbackReply,
      memorySummary: buildCompactMemorySummary(context?.npcMemory, message, fallbackReply),
      discoveredQuest,
      source: 'fallback',
      model: MODEL_NAME,
    };
  }

  // Send only the last 3 raw turns; long-term context is in npcMemory.summary
  const safeHistory = Array.isArray(history)
    ? history
        .slice(-3)
        .filter(
          (m) =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.content === 'string' &&
            m.content.trim().length > 0,
        )
        .map((m) => ({
          role: m.role,
          content: m.content.trim().slice(0, 400),
        }))
    : [];

  const messages = [
    { role: 'system', content: buildSystemPrompt(npc, context) },
    ...safeHistory,
    { role: 'user', content: message },
  ];

  try {
    const response = await withTimeout(
      client.chat.completionsV2({
        model: MODEL_NAME,
        messages,
        max_tokens: 900,
        reasoning_effort: 'low',
        temperature: 0.7,
      }),
      REQUEST_TIMEOUT_MS,
    );

    const rawContent = response?.choices?.[0]?.message?.content;
    const reply =
      typeof rawContent === 'string' && rawContent.trim().length > 0
        ? rawContent.trim()
        : pickFallbackReply(npc, message, context);

    return {
      npcId,
      reply,
      memorySummary: buildCompactMemorySummary(context?.npcMemory, message, reply),
      discoveredQuest,
      source: typeof rawContent === 'string' && rawContent.trim() ? 'sarvam' : 'fallback',
      model: MODEL_NAME,
    };
  } catch (error) {
    console.error('[Sarvam Dialogue Error]', error.message || error);
    const fallbackReply = pickFallbackReply(npc, message, context);
    return {
      npcId,
      reply: fallbackReply,
      memorySummary: buildCompactMemorySummary(context?.npcMemory, message, fallbackReply),
      discoveredQuest,
      source: 'fallback',
      model: MODEL_NAME,
    };
  }
}

module.exports = {
  generateNpcDialogue,
  MODEL_NAME,
};
