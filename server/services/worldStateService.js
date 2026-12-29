const WORLD_EVENT_RULES = {
  ancient_gate_unlocked: {
    flag: 'ancient_gate_unlocked',
    value: true,
    repField: 'heroicActions',
    delta: 1,
    banner: 'World Changed: The Ancient North Gate is unsealed!',
  },
  village_saved: {
    flag: 'village_saved',
    value: true,
    repField: 'heroicActions',
    delta: 2,
    banner: 'World Changed: The Forgotten Village celebrates your protection!',
  },
  temple_purified: {
    flag: 'temple_purified',
    value: true,
    clearFlag: 'temple_corrupted',
    repField: 'compassionateChoices',
    delta: 2,
    banner: 'World Changed: Peaceful resonance restores the Temple of Echoes!',
  },
  temple_corrupted: {
    flag: 'temple_corrupted',
    value: true,
    clearFlag: 'temple_purified',
    repField: 'betrayals',
    delta: 2,
    banner: 'World Changed: Dark echoes corrupt the Temple of Echoes!',
  },
  oasis_defended: {
    flag: 'oasis_defended',
    value: true,
    repField: 'heroicActions',
    delta: 2,
    banner: 'World Changed: The Desert Oasis flourishes under your protection!',
  },
  relic_cache_looted: {
    flag: 'relic_cache_looted',
    value: true,
    repField: 'betrayals',
    delta: 1,
    banner: 'World Changed: Desert nomads whisper of the looted relic cache.',
  },
  agni_wyrm_defeated: {
    flag: 'agni_wyrm_defeated',
    value: true,
    repField: 'bossVictories',
    delta: 1,
    banner: 'World Changed: News of the Agni Wyrm’s defeat spreads across Bharat!',
  },
  sky_guardian_defeated: {
    flag: 'sky_guardian_defeated',
    value: true,
    repField: 'bossVictories',
    delta: 1,
    banner: 'World Changed: The Sky Guardian’s curse has been broken!',
  },
  oath_mercy: {
    flag: 'oath_compassion',
    value: true,
    repField: 'compassionateChoices',
    delta: 1,
    banner: 'World Changed: You swore the Oath of Compassion.',
  },
  oath_valor: {
    flag: 'oath_valor',
    value: true,
    repField: 'heroicActions',
    delta: 1,
    banner: 'World Changed: You swore the Oath of Valor.',
  },
};

function computeReputationTitle(worldState) {
  const flags = worldState?.flags || {};
  const rep = worldState?.reputation || {};
  const bosses = Number(rep.bossVictories) || 0;
  const betrayals = Number(rep.betrayals) || 0;

  if (
    flags.sky_guardian_defeated &&
    flags.agni_wyrm_defeated &&
    flags.village_saved &&
    betrayals === 0
  ) {
    return 'Legendary Guardian';
  }
  if (flags.sky_guardian_defeated || (bosses >= 1 && flags.temple_purified)) {
    return 'Realm Champion';
  }
  if (flags.village_saved || flags.ancient_gate_unlocked || flags.oasis_defended) {
    return 'Village Protector';
  }
  if (betrayals >= 2) {
    return 'Shadowed Opportunist';
  }
  return 'Unknown Wanderer';
}

function createInitialWorldState() {
  return {
    flags: {},
    appliedEvents: [],
    reputation: {
      heroicActions: 0,
      compassionateChoices: 0,
      betrayals: 0,
      questsCompleted: 0,
      questsFailed: 0,
      bossVictories: 0,
    },
    title: 'Unknown Wanderer',
  };
}

function applyWorldEvent({ eventId, currentWorldState }) {
  const rule = WORLD_EVENT_RULES[eventId];
  if (!rule) {
    const err = new Error(`Unknown world event: ${eventId}`);
    err.statusCode = 400;
    throw err;
  }

  const base = currentWorldState || createInitialWorldState();
  const appliedEvents = Array.isArray(base.appliedEvents) ? [...base.appliedEvents] : [];
  const flags = { ...(base.flags || {}) };
  const reputation = {
    heroicActions: Number(base.reputation?.heroicActions) || 0,
    compassionateChoices: Number(base.reputation?.compassionateChoices) || 0,
    betrayals: Number(base.reputation?.betrayals) || 0,
    questsCompleted: Number(base.reputation?.questsCompleted) || 0,
    questsFailed: Number(base.reputation?.questsFailed) || 0,
    bossVictories: Number(base.reputation?.bossVictories) || 0,
  };

  if (appliedEvents.includes(eventId)) {
    return {
      applied: false,
      worldState: {
        flags,
        appliedEvents,
        reputation,
        title: computeReputationTitle({ flags, reputation }),
      },
      banner: null,
    };
  }

  appliedEvents.push(eventId);
  flags[rule.flag] = rule.value;
  if (rule.clearFlag) {
    delete flags[rule.clearFlag];
  }
  if (rule.repField && Object.prototype.hasOwnProperty.call(reputation, rule.repField)) {
    reputation[rule.repField] += rule.delta;
  }
  if (eventId === 'temple_purified' || eventId === 'oasis_defended' || eventId === 'village_saved') {
    reputation.questsCompleted += 1;
  }
  if (eventId === 'temple_corrupted') {
    reputation.questsFailed += 1;
  }

  const nextState = {
    flags,
    appliedEvents,
    reputation,
    title: computeReputationTitle({ flags, reputation }),
  };

  return {
    applied: true,
    worldState: nextState,
    banner: rule.banner,
  };
}

function evaluateStoryEnding({ worldState, relationships = {}, completedQuests = 0 }) {
  const flags = worldState?.flags || {};
  const rep = worldState?.reputation || {};
  const betrayals = Number(rep.betrayals) || 0;
  const relList = Object.values(relationships || {});
  const hostileCount = relList.filter((r) => (r?.score ?? 0) <= -51).length;
  const friendlyOrHigherCount = relList.filter((r) => (r?.score ?? 0) >= 25).length;

  // 1. Fallen Ending: corruption/betrayals or widespread hostility
  if (
    flags.temple_corrupted ||
    betrayals >= 2 ||
    hostileCount >= 2
  ) {
    return {
      endingId: 'fallen',
      title: 'Fallen Ending — Shadows Over Bharat',
      subtitle: 'Power claimed at the cost of trust',
      summary:
        'Though the Sky Guardian fell before your blade, the dark echoes you siphoned and the alliances you fractured left the realms shrouded in mistrust. Bharat survives, yet whispers warn of a new shadow rising.',
      accentColor: '#f87171',
    };
  }

  // 2. Heroic Ending: purified temple, compassionate/protective deeds, strong bonds
  if (
    flags.sky_guardian_defeated &&
    (flags.temple_purified || flags.oasis_defended) &&
    (flags.oath_compassion || friendlyOrHigherCount >= 2) &&
    completedQuests >= 2
  ) {
    return {
      endingId: 'heroic',
      title: 'Heroic Ending — Dawn of the Restored Realms',
      subtitle: 'The Veil of Maya is lifted forever',
      summary:
        'Through courage, wisdom, and hard-earned trust across the four realms, you shattered the Sky Guardian’s curse and restored harmony from the Forgotten Village to the Sky Citadel. Songs of your deeds will echo for generations.',
      accentColor: '#86efac',
    };
  }

  // 3. Balanced Ending: difficult compromise / mixed path
  return {
    endingId: 'balanced',
    title: 'Balanced Ending — The Quiet Compromise',
    subtitle: 'Peace preserved through hard choices',
    summary:
      'You defeated the Sky Guardian and stabilized the Northern Gate, though not every wound across the realms could be healed. Bharat enters a fragile, hard-won peace shaped by your pragmatic choices.',
    accentColor: '#fbbf24',
  };
}

module.exports = {
  WORLD_EVENT_RULES,
  createInitialWorldState,
  computeReputationTitle,
  applyWorldEvent,
  evaluateStoryEnding,
};
