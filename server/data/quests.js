const QUEST_TEMPLATES = {
  quest_lotus_riddle: {
    id: 'quest_lotus_riddle',
    npcId: 'kavi_mira',
    title: 'Riddle of the Lotus Pond',
    description:
      'Speak with Kavi Mira by the Sacred Lotus Pond and solve her folklore riddle.',
    region: 'forgotten_village',
    rewardCoins: 20,
    rewardItem: { id: 'lotus_charm', name: 'Lotus Charm', type: 'relic' },
    unlocksGate: false,
  },
  quest_forge_trial: {
    id: 'quest_forge_trial',
    npcId: 'lohar_vikram',
    title: "The Blacksmith's Trial",
    description:
      'Visit Lohar Vikram near the eastern cottages and prove your wit in his craft riddle.',
    region: 'forgotten_village',
    rewardCoins: 25,
    rewardItem: { id: 'ember_crest', name: 'Ember Crest', type: 'relic' },
    unlocksGate: false,
  },
  quest_gate_of_echoes: {
    id: 'quest_gate_of_echoes',
    npcId: 'elder_aranya',
    title: 'Unseal the Ancient North Gate',
    description:
      'Answer Elder Aranya’s riddle of the valley to earn the Ancient Gate Key and unseal the path north.',
    region: 'forgotten_village',
    rewardCoins: 30,
    rewardItem: { id: 'north_gate_key', name: 'Ancient Gate Key', type: 'key' },
    unlocksGate: true,
  },
};

const BRANCHING_QUESTS = {
  quest_temple_echoes_branch: {
    id: 'quest_temple_echoes_branch',
    npcId: 'sage_veda',
    title: 'Echoes of the Reverse Seal',
    description: 'Sage Veda asks how you will handle the corrupted temple pillars.',
    options: {
      purify: {
        label: 'Purify the Pillars with Mantra',
        status: 'completed',
        outcomeLabel: 'Purified the Temple Echoes',
        rewardCoins: 25,
        rewardXp: 40,
        rewardItem: null,
        fallbackNarration:
          'Your mantra resonates through the indigo pillars, banishing the corruption. Sage Veda bows in gratitude (+25 Coins, +40 XP).',
      },
      siphon: {
        label: 'Siphon the Dark Echoes for Gold',
        status: 'failed',
        outcomeLabel: 'Siphoned Dark Echoes (Temple Dishonored)',
        rewardCoins: 40,
        rewardXp: 15,
        rewardItem: null,
        fallbackNarration:
          'You drain the dark resonance into your pouch. Sage Veda turns away in sorrow—the temple remembers your greed (+40 Coins, Quest Failed).',
      },
    },
  },
  quest_desert_pact: {
    id: 'quest_desert_pact',
    npcId: 'nomad_tariq',
    title: 'Sands of the Forgotten Pact',
    description: 'Nomad Tariq spotted raiders near the oasis and an unguarded relic cache.',
    options: {
      protect_oasis: {
        label: 'Defend the Oasis Travelers',
        status: 'completed',
        outcomeLabel: 'Protected the Desert Oasis',
        rewardCoins: 30,
        rewardXp: 45,
        rewardItem: { id: 'healing_herb', name: 'Healing Herb', type: 'consumable' },
        fallbackNarration:
          'You drive the raiders back from the water! Nomad Tariq gifts you a Healing Herb and 30 Coins (+45 XP).',
      },
      raid_cache: {
        label: 'Loot the Unguarded Relic Cache',
        status: 'completed',
        outcomeLabel: 'Plundered the Desert Cache',
        rewardCoins: 45,
        rewardXp: 20,
        rewardItem: null,
        fallbackNarration:
          'You claim the buried coins while the raiders scatter. Tariq shakes his head at your ruthless pragmatism (+45 Coins).',
      },
    },
  },
  hidden_lotus_whisper: {
    id: 'hidden_lotus_whisper',
    npcId: 'kavi_mira',
    title: 'Whispers Beneath the Lotus',
    description: 'Hidden Quest: Kavi Mira revealed a secret omen beneath the lotus pond.',
    isHidden: true,
    options: {
      offer_marigold: {
        label: 'Offer Marigolds to the Lotus Spirit',
        status: 'completed',
        outcomeLabel: 'Honored the Lotus Spirit',
        rewardCoins: 20,
        rewardXp: 35,
        rewardItem: { id: 'healing_herb', name: 'Healing Herb', type: 'consumable' },
        fallbackNarration:
          'Golden petals drift across the water as a warm blessing fills your satchel (+20 Coins & Healing Herb).',
      },
      dismiss_omen: {
        label: 'Dismiss the Omen as Superstition',
        status: 'failed',
        outcomeLabel: 'Dismissed the Lotus Spirit',
        rewardCoins: 0,
        rewardXp: 10,
        rewardItem: null,
        fallbackNarration:
          'The pond ripples grow cold and still. Kavi Mira sighs softly as the hidden blessing fades.',
      },
    },
  },
  hidden_ancients_forge: {
    id: 'hidden_ancients_forge',
    npcId: 'lohar_vikram',
    title: 'Embers of the Old Masons',
    description: 'Hidden Quest: Lohar Vikram spoke of the ancient masonry linking the well and gate.',
    isHidden: true,
    options: {
      rekindle: {
        label: 'Rekindle the Ancient Forge Embers',
        status: 'completed',
        outcomeLabel: 'Rekindled the Ancient Forge',
        rewardCoins: 25,
        rewardXp: 40,
        rewardItem: null,
        fallbackNarration:
          'Blue-gold sparks roar to life in Vikram’s forge! The blacksmith grins proudly (+25 Coins, +40 XP).',
      },
      quench: {
        label: 'Quench the Dangerous Embers',
        status: 'failed',
        outcomeLabel: 'Quenched the Ancient Forge',
        rewardCoins: 10,
        rewardXp: 15,
        rewardItem: null,
        fallbackNarration:
          'You douse the ancient coals with well water. Vikram grumbles that old magic shouldn’t be smothered so easily.',
      },
    },
  },
};

const FALLBACK_RIDDLES = {
  elder_aranya: [
    {
      question:
        'I have no voice, yet I repeat your words in empty halls; I vanish when the silence falls. What am I?',
      hint: 'Think of the name of the temple beyond the North Gate.',
      acceptableAnswers: ['echo', 'echoes', 'an echo'],
      explanation: 'An echo answers every call in the Temple of Echoes.',
    },
    {
      question:
        'I can be cracked, made, told, and played, yet I weigh nothing at all. What am I?',
      hint: 'Kavi Mira loves sharing these by the pond.',
      acceptableAnswers: ['joke', 'a joke', 'riddle', 'story'],
      explanation: 'Wisdom often arrives disguised as a riddle or story.',
    },
  ],
  kavi_mira: [
    {
      question:
        'Born in muddy water, I rise untouched by mire, opening my petals to the morning fire. What flower am I?',
      hint: 'Look at the sacred pond beside me.',
      acceptableAnswers: ['lotus', 'kamal', 'padma', 'water lily'],
      explanation: 'The sacred lotus blooms pure above the pond.',
    },
    {
      question:
        'I have a golden flame that dances without feet, banishing shadows when village elders meet. What am I?',
      hint: 'You can see several glowing along the village plaza.',
      acceptableAnswers: ['diya', 'lamp', 'oil lamp', 'flame', 'candle'],
      explanation: 'A clay diya lights the Forgotten Village at dusk.',
    },
  ],
  lohar_vikram: [
    {
      question:
        'Feed me wood and air and I grow tall and bright; give me water to drink and I vanish from sight. What am I?',
      hint: 'Every blacksmith needs me to shape iron.',
      acceptableAnswers: ['fire', 'flame', 'blaze'],
      explanation: 'Fire tempers the blade in the blacksmith’s forge.',
    },
    {
      question:
        'I have a head and a heavy face, yet I never speak—only ring when steel I meet. What am I?',
      hint: 'A tool swung in my workshop.',
      acceptableAnswers: ['hammer', 'a hammer'],
      explanation: 'The smith’s hammer rings true on the anvil.',
    },
  ],
};

module.exports = {
  QUEST_TEMPLATES,
  BRANCHING_QUESTS,
  FALLBACK_RIDDLES,
};
