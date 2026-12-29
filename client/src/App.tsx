import { useCallback, useEffect, useState } from 'react';
import { SoundEngine } from './audio/SoundEngine';
import { AchievementsModal } from './components/AchievementsModal';
import { CharacterSheetModal } from './components/CharacterSheetModal';
import { CinematicIntroModal } from './components/CinematicIntroModal';
import { CompanionModal } from './components/CompanionModal';
import { DialogueBox } from './components/DialogueBox';
import { GameOverModal } from './components/GameOverModal';
import { HUD, type AdventureLogEntry } from './components/HUD';
import { InventoryModal } from './components/InventoryModal';
import { LoadingScreen } from './components/LoadingScreen';
import { MainMenu } from './components/MainMenu';
import { PauseModal } from './components/PauseModal';
import { QuestJournal } from './components/QuestJournal';
import { RealmTransitionOverlay } from './components/RealmTransitionOverlay';
import { RelationshipsModal } from './components/RelationshipsModal';
import { SarvamShowcaseModal } from './components/SarvamShowcaseModal';
import { SaveSlotsModal, type SaveSlotSummary } from './components/SaveSlotsModal';
import { SettingsModal } from './components/SettingsModal';
import { TacticalHud } from './components/TacticalHud';
import { TouchControlsOverlay } from './components/TouchControlsOverlay';
import { TutorialOverlay, type TutorialProgress } from './components/TutorialOverlay';
import { VictoryModal } from './components/VictoryModal';
import {
  CRAFTING_RECIPES,
  enrichInventoryItem,
  EQUIPMENT_CATALOG,
} from './game/data/equipment';
import { EventBus, GameEvents, type TacticalHudSnapshot } from './game/EventBus';
import { PhaserGame, type InitialSceneKey } from './game/PhaserGame';
import {
  apiUrl,
  applyRelationshipAction,
  evaluateEnding,
  fetchEncounterNarration,
  triggerWorldEvent,
  type BranchChoiceResponse,
  type DiscoveredQuestPayload,
  type QuestBranchResponse,
  type RiddleAnswerResponse,
} from './services/api';
import {
  HERO_CLASSES,
  REGIONS,
  type AbilityKey,
  type ChallengeModeId,
  type CompanionId,
  type CompanionProgress,
  type ControlSettings,
  type DialogueContext,
  type DialogueMessage,
  type EndlessHudSnapshot,
  type EquippedGear,
  type HeroAttributes,
  type HeroClassId,
  type InteractionPromptPayload,
  type InventoryItem,
  type LanguageCode,
  type MinimapSnapshot,
  type NpcMemoryRecord,
  type NpcProfile,
  type NpcRelationshipRecord,
  type PlayerHudSnapshot,
  type QuestEntry,
  type RegionId,
  type RelationshipActionType,
  type SkillType,
  type StoryEnding,
  type StoryFlags,
  type TacticalEncounterId,
  type WorldState,
} from './types/game';

const INITIAL_WORLD_STATE: WorldState = {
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

const CONTROLS_STORAGE_KEY = 'maya_controls_v1';
const DEFAULT_CONTROL_SETTINGS: ControlSettings = {
  touchMode: 'auto',
  touchLayout: 'classic',
  buttonScale: 1,
  swapAttackJump: false,
  gamepadEnabled: true,
};

function loadControlSettings(): ControlSettings {
  try {
    const raw = localStorage.getItem(CONTROLS_STORAGE_KEY);
    if (!raw) return DEFAULT_CONTROL_SETTINGS;
    return { ...DEFAULT_CONTROL_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CONTROL_SETTINGS;
  }
}

const SAVE_STORAGE_KEY = 'maya_save_v1';
const SLOTS_STORAGE_KEY = 'maya_saves_v2';
const CLOUD_ACCOUNT_KEY = 'maya_cloud_account_v1';

interface SavedSlotRecord {
  id: string;
  name: string;
  updatedAt: number;
  data: SavedProgress;
}

function loadMultiSlots(): Record<string, SavedSlotRecord> {
  try {
    const rawV2 = localStorage.getItem(SLOTS_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Record<string, SavedSlotRecord>;
      if (parsed && Object.keys(parsed).length > 0) return parsed;
    }
    const rawV1 = localStorage.getItem(SAVE_STORAGE_KEY);
    if (rawV1) {
      const v1Data = JSON.parse(rawV1) as SavedProgress;
      const migrated: Record<string, SavedSlotRecord> = {
        slot_1: {
          id: 'slot_1',
          name: 'Slot 1 (Migrated)',
          updatedAt: Date.now(),
          data: v1Data,
        },
      };
      localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch {
    // ignore
  }
  return {};
}

interface SavedProgress {
  coins: number;
  inventory: InventoryItem[];
  equipped?: EquippedGear;
  bonusAttributes?: Partial<HeroAttributes>;
  quests: QuestEntry[];
  gateUnlocked: boolean;
  language: LanguageCode;
  heroClass?: HeroClassId;
  storyFlags?: StoryFlags;
  npcMemories?: Record<string, NpcMemoryRecord>;
  npcHistories?: Record<string, DialogueMessage[]>;
  npcRelationships?: Record<string, NpcRelationshipRecord>;
  worldState?: WorldState;
  discoveredLandmarks?: string[];
  openedDoors?: string[];
  solvedPuzzles?: string[];
  playerProgress?: {
    regionId: RegionId;
    tileX: number;
    tileY: number;
    level: number;
    xp: number;
    xpToNext: number;
    health: number;
  };
  companions?: Record<CompanionId, CompanionProgress>;
  activeCompanionId?: CompanionId | null;
  itemUpgrades?: Record<string, number>;
  achievements?: string[];
  bestEndlessScore?: number;
}

const INITIAL_COMPANIONS: Record<CompanionId, CompanionProgress> = {
  agni_cub: { id: 'agni_cub', unlocked: true, level: 1, xp: 0, xpToNext: 50 },
  vayu_bird: { id: 'vayu_bird', unlocked: false, level: 1, xp: 0, xpToNext: 50 },
  naga_spirit: { id: 'naga_spirit', unlocked: false, level: 1, xp: 0, xpToNext: 50 },
  lotus_fairy: { id: 'lotus_fairy', unlocked: false, level: 1, xp: 0, xpToNext: 50 },
};

const INITIAL_HUD: PlayerHudSnapshot = {
  regionId: 'forgotten_village',
  regionName: REGIONS.forgotten_village.name,
  health: 116,
  maxHealth: 116,
  ac: 14,
  coins: 0,
  tileX: 17,
  tileY: 19,
  heroClass: 'yodha',
  level: 1,
  xp: 0,
  xpToNext: 60,
};

const INITIAL_QUESTS: QuestEntry[] = [
  {
    id: 'quest_gate_of_echoes',
    npcId: 'elder_aranya',
    title: 'Unseal the Ancient North Gate',
    description:
      'Speak with Elder Aranya in the central plaza and solve his trial riddle to earn the Ancient Gate Key.',
    rewardCoins: 30,
    rewardItemName: 'Ancient Gate Key',
    completed: false,
  },
  {
    id: 'quest_lotus_riddle',
    npcId: 'kavi_mira',
    title: 'Riddle of the Lotus Pond',
    description:
      'Visit Kavi Mira near the Sacred Lotus Pond and solve her folklore riddle.',
    rewardCoins: 20,
    rewardItemName: 'Lotus Charm',
    completed: false,
  },
  {
    id: 'quest_forge_trial',
    npcId: 'lohar_vikram',
    title: "The Blacksmith's Trial",
    description:
      'Speak with Lohar Vikram near the eastern cottages and answer his craft riddle.',
    rewardCoins: 25,
    rewardItemName: 'Ember Crest',
    completed: false,
  },
];

function loadSavedProgress(): SavedProgress | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedProgress;
  } catch {
    return null;
  }
}

export function App() {
  const [screen, setScreen] = useState<'menu' | 'playing' | 'tactical' | 'endless'>('menu');
  const [startScene, setStartScene] = useState<InitialSceneKey>('ForgottenVillageScene');
  const [tacticalEncounter, setTacticalEncounter] =
    useState<TacticalEncounterId>('agni_wyrm');
  const [tacticalReturnScreen, setTacticalReturnScreen] = useState<'menu' | 'playing'>('menu');
  const [tacticalState, setTacticalState] = useState<TacticalHudSnapshot>({
    turn: 'player',
    actionOrbs: 2,
    maxOrbs: 2,
    enemiesRemaining: 3,
    selectedUnitName: 'Yodha',
    selectedUnitHp: 116,
    selectedUnitMaxHp: 116,
    selectedUnitAc: 14,
    specialLabel: 'Shield Bash',
    actionMode: 'move',
    outcome: 'ongoing',
    initiativeOrder: [],
  });
  const [hasSavedGame, setHasSavedGame] = useState<boolean>(() =>
    Boolean(loadSavedProgress()),
  );
  const [gameKey, setGameKey] = useState(0);

  const [hud, setHud] = useState<PlayerHudSnapshot>(INITIAL_HUD);
  const [heroClass, setHeroClass] = useState<HeroClassId>('yodha');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [coins, setCoins] = useState(0);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [equipped, setEquipped] = useState<EquippedGear>({});
  const [bonusAttributes, setBonusAttributes] = useState<Partial<HeroAttributes>>({});
  const [quests, setQuests] = useState<QuestEntry[]>(INITIAL_QUESTS);
  const [gateUnlocked, setGateUnlocked] = useState(false);
  const [storyFlags, setStoryFlags] = useState<StoryFlags>({
    bossesDefeated: [],
    skillChecksPassed: [],
    discoveredRegions: ['forgotten_village'],
    failedQuests: [],
    questOutcomes: {},
  });
  const [npcMemories, setNpcMemories] = useState<Record<string, NpcMemoryRecord>>({});
  const [npcRelationships, setNpcRelationships] = useState<
    Record<string, NpcRelationshipRecord>
  >({});
  const [worldState, setWorldState] = useState<WorldState>(INITIAL_WORLD_STATE);
  const [storyEnding, setStoryEnding] = useState<StoryEnding | null>(null);
  const [minimap, setMinimap] = useState<MinimapSnapshot | null>(null);
  const [discoveredLandmarks, setDiscoveredLandmarks] = useState<string[]>([]);
  const [openedDoors, setOpenedDoors] = useState<string[]>([]);
  const [solvedPuzzles, setSolvedPuzzles] = useState<string[]>([]);
  const [savedPlayerState, setSavedPlayerState] = useState<SavedProgress['playerProgress']>();
  const [isSceneLoading, setIsSceneLoading] = useState(false);
  const [showCinematicIntro, setShowCinematicIntro] = useState(false);
  const [showTutorial, setShowTutorial] = useState(true);
  const [tutorialProgress, setTutorialProgress] = useState<TutorialProgress>({
    moved: false,
    talked: false,
    attacked: false,
    specialUsed: false,
  });
  const [transitionRegion, setTransitionRegion] = useState<RegionId | null>(null);
  const [bossHud, setBossHud] = useState<{
    name: string;
    hp: number;
    maxHp: number;
    enraged: boolean;
  } | null>(null);
  const [showcaseOpen, setShowcaseOpen] = useState(false);
  const [companionsOpen, setCompanionsOpen] = useState(false);
  const [companions, setCompanions] =
    useState<Record<CompanionId, CompanionProgress>>(INITIAL_COMPANIONS);
  const [activeCompanionId, setActiveCompanionId] = useState<CompanionId | null>('agni_cub');
  const [itemUpgrades, setItemUpgrades] = useState<Record<string, number>>({});
  const [achievements, setAchievements] = useState<string[]>([]);
  const [bestEndlessScore, setBestEndlessScore] = useState(0);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [saveSlotsOpen, setSaveSlotsOpen] = useState(false);
  const [saveSlots, setSaveSlots] = useState<Record<string, SavedSlotRecord>>(() =>
    loadMultiSlots(),
  );
  const [activeSlotId, setActiveSlotId] = useState<string>(() => {
    const keys = Object.keys(loadMultiSlots());
    return keys[0] || 'slot_1';
  });
  const [cloudAccountId, setCloudAccountId] = useState<string>(
    () => localStorage.getItem(CLOUD_ACCOUNT_KEY) || 'hero_1',
  );
  const [cloudStatus, setCloudStatus] = useState<string | null>(null);
  const [challengeMode, setChallengeMode] = useState<ChallengeModeId>('endless');
  const [endlessHud, setEndlessHud] = useState<EndlessHudSnapshot | null>(null);
  const [controlSettings, setControlSettings] = useState<ControlSettings>(() =>
    loadControlSettings(),
  );

  const handleControlSettingsChange = useCallback((next: ControlSettings) => {
    setControlSettings(next);
    try {
      localStorage.setItem(CONTROLS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    EventBus.emitTyped(GameEvents.CONTROL_SETTINGS_CHANGED, next);
  }, []);

  useEffect(() => {
    if (!isSceneLoading) return;
    const timer = window.setTimeout(() => setIsSceneLoading(false), 6000);
    return () => window.clearTimeout(timer);
  }, [isSceneLoading]);

  const [musicEnabled, setMusicEnabled] = useState(true);
  const [musicVolume, setMusicVolume] = useState(0.65);
  const [sfxEnabled, setSfxEnabled] = useState(true);

  const [proximityPrompt, setProximityPrompt] =
    useState<InteractionPromptPayload | null>(null);
  const [activeNpc, setActiveNpc] = useState<NpcProfile | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [relationshipsOpen, setRelationshipsOpen] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [victoryOpen, setVictoryOpen] = useState(false);
  const [adventureLog, setAdventureLog] = useState<AdventureLogEntry[]>([
    { text: 'Your D&D adventure begins in the Forgotten Village!', tone: 'info' },
  ]);

  const [npcHistories, setNpcHistories] = useState<
    Record<string, DialogueMessage[]>
  >({});
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const showBanner = useCallback((text: string) => {
    setBannerMessage(text);
    window.setTimeout(() => {
      setBannerMessage((curr) => (curr === text ? null : curr));
    }, 3500);
  }, []);

  const unlockAchievement = useCallback(
    (id: string) => {
      setAchievements((prev) => {
        if (prev.includes(id)) return prev;
        showBanner(`Achievement Unlocked: ${id.replace(/_/g, ' ').toUpperCase()}!`);
        SoundEngine.playQuestComplete();
        return [...prev, id];
      });
    },
    [showBanner],
  );

  const handleStartChallengeMode = useCallback(
    (mode: ChallengeModeId) => {
      setChallengeMode(mode);
      setEndlessHud({
        mode,
        wave: 1,
        kills: 0,
        elapsedSec: 0,
        enemiesRemaining: 0,
        status: 'active',
      });
      setGameKey((k) => k + 1);
      setScreen('endless');
      SoundEngine.switchTrack('tactical');
    },
    [],
  );

  // Persist progress when playing
  useEffect(() => {
    if (screen !== 'playing') return;
    const payload: SavedProgress = {
      coins,
      inventory,
      equipped,
      bonusAttributes,
      quests,
      gateUnlocked,
      language,
      heroClass,
      storyFlags,
      npcMemories,
      npcHistories,
      npcRelationships,
      worldState,
      discoveredLandmarks,
      openedDoors,
      solvedPuzzles,
      playerProgress: {
        regionId: hud.regionId,
        tileX: hud.tileX,
        tileY: hud.tileY,
        level: hud.level,
        xp: hud.xp,
        xpToNext: hud.xpToNext,
        health: hud.health,
      },
      companions,
      activeCompanionId,
      itemUpgrades,
      achievements,
      bestEndlessScore,
    };
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
      const existing = loadMultiSlots();
      const curName =
        existing[activeSlotId]?.name ||
        `Slot ${Object.keys(existing).length + 1}`;
      const next: Record<string, SavedSlotRecord> = {
        ...existing,
        [activeSlotId]: {
          id: activeSlotId,
          name: curName,
          updatedAt: Date.now(),
          data: payload,
        },
      };
      localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    activeSlotId,
    screen,
    coins,
    inventory,
    equipped,
    bonusAttributes,
    quests,
    gateUnlocked,
    language,
    heroClass,
    storyFlags,
    npcMemories,
    npcHistories,
    npcRelationships,
    worldState,
    discoveredLandmarks,
    openedDoors,
    solvedPuzzles,
    hud.regionId,
    hud.tileX,
    hud.tileY,
    hud.level,
    hud.xp,
    hud.xpToNext,
    hud.health,
    companions,
    activeCompanionId,
    itemUpgrades,
    achievements,
    bestEndlessScore,
  ]);

  const handleToggleMusic = useCallback(() => {
    setMusicEnabled((prev) => {
      const next = !prev;
      SoundEngine.setMusicEnabled(next);
      return next;
    });
  }, []);

  const handleMusicVolumeChange = useCallback((volume: number) => {
    setMusicVolume(volume);
    SoundEngine.setMusicVolume(volume);
  }, []);

  const handleToggleSfx = useCallback(() => {
    setSfxEnabled((prev) => {
      const next = !prev;
      SoundEngine.setSfxEnabled(next);
      return next;
    });
  }, []);

  const handleNewGame = useCallback((sceneKey: InitialSceneKey = 'ForgottenVillageScene') => {
    localStorage.removeItem(SAVE_STORAGE_KEY);
    setHasSavedGame(false);
    setCoins(0);
    setInventory([]);
    setEquipped({});
    setBonusAttributes({});
    setQuests(INITIAL_QUESTS);
    setGateUnlocked(false);
    setStoryFlags({
      bossesDefeated: [],
      skillChecksPassed: [],
      discoveredRegions: ['forgotten_village'],
      failedQuests: [],
      questOutcomes: {},
    });
    setNpcMemories({});
    setNpcRelationships({});
    setWorldState(INITIAL_WORLD_STATE);
    setStoryEnding(null);
    setDiscoveredLandmarks([]);
    setOpenedDoors([]);
    setSolvedPuzzles([]);
    setSavedPlayerState(undefined);
    setCompanions(INITIAL_COMPANIONS);
    setActiveCompanionId('agni_cub');
    setItemUpgrades({});
    setMinimap(null);
    setNpcHistories({});
    setAdventureLog([
      { text: 'Your D&D adventure begins in the Forgotten Village!', tone: 'info' },
    ]);
    setHud(INITIAL_HUD);
    setGameOver(false);
    setVictoryOpen(false);
    setPauseOpen(false);
    setSettingsOpen(false);
    setStartScene(sceneKey);
    setIsSceneLoading(true);
    setShowCinematicIntro(sceneKey === 'ForgottenVillageScene');
    setShowTutorial(true);
    setTutorialProgress({ moved: false, talked: false, attacked: false, specialUsed: false });
    setBossHud(null);
    setGameKey((k) => k + 1);
    setScreen('playing');
    if (musicEnabled) SoundEngine.startMusic();
  }, [musicEnabled]);

  const handleContinueGame = useCallback(
    (overrideData?: SavedProgress) => {
      const slots = loadMultiSlots();
      const saved = overrideData || slots[activeSlotId]?.data || loadSavedProgress();
      if (saved) {
      setCoins(saved.coins || 0);
      setInventory((saved.inventory || []).map((i) => ({ ...enrichInventoryItem(i), quantity: i.quantity })));
      setEquipped(saved.equipped || {});
      setBonusAttributes(saved.bonusAttributes || {});
      setQuests(saved.quests?.length ? saved.quests : INITIAL_QUESTS);
      setGateUnlocked(Boolean(saved.gateUnlocked));
      setLanguage(saved.language || 'en');
      if (saved.heroClass) setHeroClass(saved.heroClass);
      if (saved.storyFlags) {
        setStoryFlags({
          bossesDefeated: saved.storyFlags.bossesDefeated || [],
          skillChecksPassed: saved.storyFlags.skillChecksPassed || [],
          discoveredRegions: saved.storyFlags.discoveredRegions || ['forgotten_village'],
          failedQuests: saved.storyFlags.failedQuests || [],
          questOutcomes: saved.storyFlags.questOutcomes || {},
          oathChoice: saved.storyFlags.oathChoice,
        });
      }
      if (saved.npcMemories) setNpcMemories(saved.npcMemories);
      if (saved.npcRelationships) setNpcRelationships(saved.npcRelationships);
      if (saved.worldState) setWorldState(saved.worldState);
      if (saved.npcHistories) setNpcHistories(saved.npcHistories);
      if (saved.discoveredLandmarks) setDiscoveredLandmarks(saved.discoveredLandmarks);
      if (saved.openedDoors) setOpenedDoors(saved.openedDoors);
      if (saved.solvedPuzzles) setSolvedPuzzles(saved.solvedPuzzles);
      if (saved.companions) setCompanions(saved.companions);
      if (saved.activeCompanionId !== undefined) setActiveCompanionId(saved.activeCompanionId);
      if (saved.itemUpgrades) setItemUpgrades(saved.itemUpgrades);
      if (saved.achievements) setAchievements(saved.achievements);
      if (typeof saved.bestEndlessScore === 'number') setBestEndlessScore(saved.bestEndlessScore);
      if (saved.playerProgress) {
        setSavedPlayerState(saved.playerProgress);
        const sceneKey = REGIONS[saved.playerProgress.regionId]?.sceneKey as InitialSceneKey | undefined;
        if (sceneKey) setStartScene(sceneKey);
        setHud((prev) => ({
          ...prev,
          regionId: saved.playerProgress!.regionId,
          regionName: REGIONS[saved.playerProgress!.regionId]?.name || prev.regionName,
          tileX: saved.playerProgress!.tileX,
          tileY: saved.playerProgress!.tileY,
          level: saved.playerProgress!.level,
          xp: saved.playerProgress!.xp,
          xpToNext: saved.playerProgress!.xpToNext,
          health: saved.playerProgress!.health,
        }));
        setGameKey((k) => k + 1);
      }
    }
    setGameOver(false);
    setVictoryOpen(false);
    setPauseOpen(false);
    setSettingsOpen(false);
    setIsSceneLoading(true);
    setScreen('playing');
    if (musicEnabled) SoundEngine.startMusic();
  }, [activeSlotId, musicEnabled]);

  const handleStartTacticalArena = useCallback(
    (
      returnTo: 'menu' | 'playing' = 'menu',
      encounterId: TacticalEncounterId = 'agni_wyrm',
    ) => {
      setTacticalEncounter(encounterId);
      setTacticalReturnScreen(returnTo);
      setActiveNpc(null);
      setJournalOpen(false);
      setInventoryOpen(false);
      setSheetOpen(false);
      setPauseOpen(false);
      setGameKey((k) => k + 1);
      setScreen('tactical');
      if (musicEnabled) SoundEngine.startMusic();
    },
    [musicEnabled],
  );

  const handleTriggerWorldEvent = useCallback(
    async (eventId: string) => {
      try {
        const res = await triggerWorldEvent({
          eventId,
          currentWorldState: worldState,
        });
        setWorldState(res.worldState);
        EventBus.emitTyped(GameEvents.WORLD_STATE_CHANGED, {
          flags: res.worldState.flags,
        });
        if (res.applied && res.banner) {
          showBanner(res.banner);
          setAdventureLog((prev) => [
            ...prev.slice(-3),
            { text: res.banner!, tone: 'crit' },
          ]);
        }
      } catch {
        // Ignore if offline
      }
    },
    [showBanner, worldState],
  );

  const handleExitTacticalArena = useCallback(
    (victory: boolean) => {
      if (victory) {
        setCoins((c) => c + 50);
        setStoryFlags((prev) => ({
          ...prev,
          bossesDefeated: prev.bossesDefeated.includes('Agni Wyrm')
            ? prev.bossesDefeated
            : [...prev.bossesDefeated, 'Agni Wyrm'],
        }));
        void handleTriggerWorldEvent('agni_wyrm_defeated');
        showBanner('Agni Wyrm Defeated! +50 Coins & +60 XP!');
        void fetchEncounterNarration({
          event: 'arena_victory',
          heroClass,
          language,
        }).then((res) => {
          setAdventureLog((prev) => [
            ...prev.slice(-3),
            { text: `DM: ${res.narration}`, tone: 'crit' },
          ]);
        });
      }
      setGameKey((k) => k + 1);
      setScreen(tacticalReturnScreen);
    },
    [tacticalReturnScreen, showBanner, heroClass, language, handleTriggerWorldEvent],
  );

  const addInventoryItem = useCallback((rawItem: Omit<InventoryItem, 'quantity'>) => {
    const item = enrichInventoryItem(rawItem);
    setInventory((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) =>
          i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  }, []);

  const handleSpendAttributePoint = useCallback((key: AbilityKey) => {
    setBonusAttributes((prev) => {
      const next = { ...prev, [key]: (prev[key] || 0) + 1 };
      EventBus.emitTyped(GameEvents.ATTRIBUTES_CHANGED, {
        bonusAttributes: next,
      });
      return next;
    });
    SoundEngine.playQuestComplete();
  }, []);

  const handleToggleEquip = useCallback(
    (item: InventoryItem) => {
      if (!item.slot) return;
      const def = EQUIPMENT_CATALOG[item.id];
      const allowed = item.allowedClasses || def?.allowedClasses;
      if (allowed && !allowed.includes(heroClass)) {
        showBanner(`${item.name} requires ${allowed.join(' or ')}!`);
        return;
      }
      const slot = item.slot;
      setEquipped((prev) => {
        const next: EquippedGear = {
          ...prev,
          [slot]: prev[slot] === item.id ? undefined : item.id,
        };
        EventBus.emitTyped(GameEvents.EQUIPMENT_CHANGED, { equipped: next });
        return next;
      });
    },
    [heroClass, showBanner],
  );

  const handleBuyGear = useCallback(
    (
      gearId: 'iron_talwar' | 'agni_staff' | 'bronze_kavach' | 'surya_blade' | 'echo_amulet',
      costCoins?: number,
    ) => {
      const def = EQUIPMENT_CATALOG[gearId];
      const cost = costCoins ?? def?.costCoins ?? 30;
      if (!def || coins < cost) return false;
      setCoins((c) => c - cost);
      addInventoryItem({
        id: def.id,
        name: def.name,
        type: def.type,
        slot: def.slot,
        bonuses: def.bonuses,
        description: def.description,
      });
      SoundEngine.playCoin();
      return true;
    },
    [coins, addInventoryItem],
  );

  const handleCloseDialogue = useCallback(() => {
    setActiveNpc(null);
    EventBus.emitTyped(GameEvents.WORLD_LOCK_INPUT, { locked: false });
  }, []);

  const handleOpenJournal = useCallback(() => {
    if (activeNpc || gameOver || victoryOpen) return;
    setInventoryOpen(false);
    setPauseOpen(false);
    setJournalOpen(true);
    EventBus.emitTyped(GameEvents.WORLD_LOCK_INPUT, { locked: true });
  }, [activeNpc, gameOver, victoryOpen]);

  const handleOpenInventory = useCallback(() => {
    if (activeNpc || gameOver || victoryOpen) return;
    setJournalOpen(false);
    setPauseOpen(false);
    setInventoryOpen(true);
    EventBus.emitTyped(GameEvents.WORLD_LOCK_INPUT, { locked: true });
  }, [activeNpc, gameOver, victoryOpen]);

  const handleOpenPause = useCallback(() => {
    if (activeNpc || gameOver || victoryOpen) return;
    setJournalOpen(false);
    setInventoryOpen(false);
    setSheetOpen(false);
    setPauseOpen(true);
    EventBus.emitTyped(GameEvents.WORLD_LOCK_INPUT, { locked: true });
  }, [activeNpc, gameOver, victoryOpen]);

  const handleOpenSheet = useCallback(() => {
    if (activeNpc || gameOver || victoryOpen) return;
    setJournalOpen(false);
    setInventoryOpen(false);
    setRelationshipsOpen(false);
    setPauseOpen(false);
    setSheetOpen(true);
    EventBus.emitTyped(GameEvents.WORLD_LOCK_INPUT, { locked: true });
  }, [activeNpc, gameOver, victoryOpen]);

  const handleOpenRelationships = useCallback(() => {
    if (activeNpc || gameOver || victoryOpen) return;
    setJournalOpen(false);
    setInventoryOpen(false);
    setSheetOpen(false);
    setPauseOpen(false);
    setRelationshipsOpen(true);
    EventBus.emitTyped(GameEvents.WORLD_LOCK_INPUT, { locked: true });
  }, [activeNpc, gameOver, victoryOpen]);

  const handleOpenCompanions = useCallback(() => {
    if (activeNpc || gameOver || victoryOpen) return;
    setJournalOpen(false);
    setInventoryOpen(false);
    setSheetOpen(false);
    setRelationshipsOpen(false);
    setPauseOpen(false);
    setCompanionsOpen(true);
    EventBus.emitTyped(GameEvents.WORLD_LOCK_INPUT, { locked: true });
  }, [activeNpc, gameOver, victoryOpen]);

  const handleCloseModals = useCallback(() => {
    setJournalOpen(false);
    setInventoryOpen(false);
    setSheetOpen(false);
    setRelationshipsOpen(false);
    setCompanionsOpen(false);
    setPauseOpen(false);
    setSettingsOpen(false);
    EventBus.emitTyped(GameEvents.WORLD_LOCK_INPUT, { locked: false });
  }, []);

  const handleSelectCompanion = useCallback(
    (id: CompanionId | null) => {
      setActiveCompanionId(id);
      const level = id ? companions[id]?.level || 1 : 1;
      EventBus.emitTyped(GameEvents.COMPANION_CHANGED, {
        companionId: id,
        level,
      });
      showBanner(id ? `Summoned ${id.replace('_', ' ')}!` : 'Companion dismissed.');
    },
    [companions, showBanner],
  );

  const handleUnlockCompanion = useCallback(
    (id: CompanionId, cost: number) => {
      if (coins < cost) return;
      setCoins((c) => c - cost);
      setCompanions((prev) => ({
        ...prev,
        [id]: { ...prev[id], unlocked: true },
      }));
      setActiveCompanionId(id);
      EventBus.emitTyped(GameEvents.COMPANION_CHANGED, {
        companionId: id,
        level: 1,
      });
      SoundEngine.playQuestComplete();
      showBanner(`Unlocked Companion!`);
    },
    [coins, showBanner],
  );

  const handleUpgradeItem = useCallback(
    async (itemId: string) => {
      const curLvl = itemUpgrades[itemId] || 0;
      if (curLvl >= 3) return;
      const costCoins = (curLvl + 1) * 20;
      const needOre = curLvl + 1;
      const oreQty = inventory.find((i) => i.id === 'iron_ore')?.quantity || 0;
      if (coins < costCoins || oreQty < needOre) return;

      try {
        const res = await fetch(apiUrl('/api/economy/upgrade'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            itemId,
            currentLevel: curLvl,
            coins,
            inventory,
          }),
        });
        if (!res.ok) return;
      } catch {
        // Offline fallback allowed
      }

      setCoins((c) => c - costCoins);
      setInventory((prev) =>
        prev
          .map((i) =>
            i.id === 'iron_ore' ? { ...i, quantity: i.quantity - needOre } : i,
          )
          .filter((i) => i.quantity > 0),
      );
      setItemUpgrades((prev) => ({ ...prev, [itemId]: curLvl + 1 }));
      SoundEngine.playQuestComplete();
      showBanner(`Upgraded ${EQUIPMENT_CATALOG[itemId]?.name || itemId} to +${curLvl + 1}!`);
    },
    [coins, inventory, itemUpgrades, showBanner],
  );

  const handleCraftRecipe = useCallback(
    async (recipeId: string) => {
      const rec = CRAFTING_RECIPES.find((r) => r.id === recipeId);
      if (!rec) return;
      const out = EQUIPMENT_CATALOG[rec.outputItemId];
      if (!out || coins < rec.costCoins) return;
      const hasMats = Object.entries(rec.materials).every(
        ([id, n]) => (inventory.find((i) => i.id === id)?.quantity || 0) >= n,
      );
      if (!hasMats) return;

      try {
        const res = await fetch(apiUrl('/api/economy/craft'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ recipeId, coins, inventory }),
        });
        if (!res.ok) return;
      } catch {
        // Offline fallback allowed
      }

      setCoins((c) => c - rec.costCoins);
      setInventory((prev) =>
        prev
          .map((i) => {
            const used = rec.materials[i.id] || 0;
            return used > 0 ? { ...i, quantity: i.quantity - used } : i;
          })
          .filter((i) => i.quantity > 0),
      );
      addInventoryItem({
        id: out.id,
        name: out.name,
        type: out.type,
        slot: out.slot,
        rarity: out.rarity,
        weaponStyle: out.weaponStyle,
        allowedClasses: out.allowedClasses,
        bonuses: out.bonuses,
        description: out.description,
      });
      SoundEngine.playQuestComplete();
      showBanner(`Crafted ${out.name}!`);
    },
    [addInventoryItem, coins, inventory, showBanner],
  );

  const handleUseItem = useCallback((itemId: string) => {
    if (itemId !== 'healing_herb') return;
    setInventory((prev) =>
      prev
        .map((i) =>
          i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i,
        )
        .filter((i) => i.quantity > 0),
    );
    EventBus.emitTyped(GameEvents.PLAYER_HEAL, { amount: 30 });
  }, []);

  const handleRespawn = useCallback(() => {
    setGameOver(false);
    setHud((h) => ({ ...h, health: h.maxHealth }));
    EventBus.emitTyped(GameEvents.PLAYER_RESPAWN);
  }, []);

  const handleContinueAfterVictory = useCallback(() => {
    setVictoryOpen(false);
    EventBus.emitTyped(GameEvents.WORLD_LOCK_INPUT, { locked: false });
  }, []);

  const handleReturnToMenu = useCallback(() => {
    SoundEngine.stopMusic();
    setPauseOpen(false);
    setVictoryOpen(false);
    setGameOver(false);
    setActiveNpc(null);
    setJournalOpen(false);
    setInventoryOpen(false);
    setHasSavedGame(Boolean(loadSavedProgress()));
    setScreen('menu');
  }, []);

  const handleAppendMessages = useCallback(
    (npcId: string, newMessages: DialogueMessage[], memorySummary?: string) => {
      setNpcHistories((prev) => ({
        ...prev,
        [npcId]: [...(prev[npcId] || []), ...newMessages].slice(-20),
      }));
      if (memorySummary) {
        setNpcMemories((prev) => {
          const existing = prev[npcId];
          return {
            ...prev,
            [npcId]: {
              summary: memorySummary,
              interactions: (existing?.interactions || 0) + 1,
              topics: existing?.topics || [],
              lastUpdated: Date.now(),
            },
          };
        });
      }
    },
    [],
  );

  const handleHiddenQuestDiscovered = useCallback(
    (q: DiscoveredQuestPayload) => {
      setQuests((prev) => {
        if (prev.some((existing) => existing.id === q.questId)) return prev;
        return [
          ...prev,
          {
            id: q.questId,
            npcId: q.npcId,
            title: q.title,
            description: q.description,
            objective: q.objective,
            rewardCoins: q.rewardCoins,
            completed: false,
            status: 'active',
            isHidden: true,
          },
        ];
      });
      SoundEngine.playQuestComplete();
      showBanner(`Hidden Quest Discovered: ${q.title}!`);
      setAdventureLog((prev) => [
        ...prev.slice(-3),
        { text: `Hidden Quest Unlocked: ${q.title}`, tone: 'crit' },
      ]);
    },
    [showBanner],
  );

  const handleRelationshipAction = useCallback(
    async (
      npcId: string,
      actionType: RelationshipActionType,
      actionKey?: string,
    ): Promise<boolean> => {
      if (actionType === 'gift_herb') {
        const hasHerb = inventory.some(
          (i) => i.id === 'healing_herb' && i.quantity > 0,
        );
        if (!hasHerb) return false;
      }

      try {
        const res = await applyRelationshipAction({
          npcId,
          actionType,
          actionKey,
          currentRecord: npcRelationships[npcId],
        });

        setNpcRelationships((prev) => ({
          ...prev,
          [npcId]: res.record,
        }));

        if (!res.applied) {
          if (res.reason) showBanner(res.reason);
          return false;
        }

        if (actionType === 'gift_herb') {
          setInventory((prev) =>
            prev
              .map((i) =>
                i.id === 'healing_herb'
                  ? { ...i, quantity: i.quantity - 1 }
                  : i,
              )
              .filter((i) => i.quantity > 0),
          );
        }

        const sign = res.delta >= 0 ? `+${res.delta}` : `${res.delta}`;
        const verb = res.delta >= 0 ? 'improved' : 'worsened';
        showBanner(
          `Your relationship with ${res.npcName} ${verb}: ${res.record.level} (${sign}).`,
        );
        setAdventureLog((prev) => [
          ...prev.slice(-3),
          {
            text: `${res.npcName}: ${res.record.level} (${sign} Trust)`,
            tone: res.delta >= 0 ? 'info' : 'warn',
          },
        ]);

        if (res.newlyUnlockedQuests.length > 0) {
          setQuests((prev) => {
            const additions: QuestEntry[] = res.newlyUnlockedQuests
              .filter((uq) => !prev.some((p) => p.id === uq.questId))
              .map((uq) => ({
                id: uq.questId,
                npcId: uq.npcId,
                title: uq.title,
                description: uq.description,
                objective: uq.objective,
                rewardCoins: uq.rewardCoins,
                completed: false,
                status: 'active',
                isHidden: true,
              }));
            return [...prev, ...additions];
          });
          SoundEngine.playQuestComplete();
          const first = res.newlyUnlockedQuests[0];
          setAdventureLog((prev) => [
            ...prev.slice(-3),
            {
              text: `Trust Secret Unlocked: ${first.title}!`,
              tone: 'crit',
            },
          ]);
        }

        return true;
      } catch {
        return false;
      }
    },
    [inventory, npcRelationships, showBanner],
  );

  const handleQuestBranchResolved = useCallback(
    (res: QuestBranchResponse) => {
      if (res.reward.coins > 0) {
        setCoins((c) => c + res.reward.coins);
      }
      if (res.reward.xp > 0) {
        EventBus.emitTyped(GameEvents.XP_GAINED, {
          amount: res.reward.xp,
          source: res.title,
        });
      }
      if (res.reward.item) {
        addInventoryItem(res.reward.item);
      }

      setQuests((prev) => {
        const exists = prev.some((q) => q.id === res.questId);
        const updatedFields = {
          completed: res.status === 'completed',
          status: res.status,
          outcomeText: res.outcomeLabel,
        };
        if (exists) {
          return prev.map((q) =>
            q.id === res.questId ? { ...q, ...updatedFields } : q,
          );
        }
        return [
          ...prev,
          {
            id: res.questId,
            npcId: res.npcId,
            title: res.title,
            description: res.narration,
            rewardCoins: res.reward.coins,
            ...updatedFields,
          },
        ];
      });

      setStoryFlags((prev) => ({
        ...prev,
        failedQuests:
          res.status === 'failed' && !prev.failedQuests.includes(res.questId)
            ? [...prev.failedQuests, res.questId]
            : prev.failedQuests,
        questOutcomes: {
          ...prev.questOutcomes,
          [res.questId]: res.outcomeLabel,
        },
      }));

      SoundEngine.playQuestComplete();
      showBanner(`${res.title}: ${res.outcomeLabel}`);

      const relAction: RelationshipActionType =
        res.status === 'failed'
          ? res.questId === 'quest_temple_echoes_branch'
            ? 'quest_betrayal'
            : 'quest_failed'
          : 'quest_completed';
      void handleRelationshipAction(res.npcId, relAction, res.questId);

      if (res.questId === 'quest_temple_echoes_branch') {
        void handleTriggerWorldEvent(
          res.status === 'completed' ? 'temple_purified' : 'temple_corrupted',
        );
      } else if (res.questId === 'quest_desert_pact') {
        void handleTriggerWorldEvent(
          res.status === 'completed' && res.outcomeLabel.includes('Protected')
            ? 'oasis_defended'
            : 'relic_cache_looted',
        );
      }
    },
    [addInventoryItem, handleRelationshipAction, handleTriggerWorldEvent, showBanner],
  );

  const handleRiddleSolved = useCallback(
    (res: RiddleAnswerResponse) => {
      if (!res.reward) return;

      SoundEngine.playQuestComplete();
      EventBus.emitTyped(GameEvents.XP_GAINED, {
        amount: 35,
        source: 'Riddle Solved',
      });
      const rewardCoins = res.reward.coins || 0;
      if (rewardCoins > 0) {
        setCoins((c) => c + rewardCoins);
      }

      const rewardItem = res.reward.item;
      if (rewardItem) {
        addInventoryItem(rewardItem);
      }

      const solvedQuest = quests.find((q) => q.id === res.questId);
      setQuests((prev) =>
        prev.map((q) =>
          q.id === res.questId ? { ...q, completed: true, status: 'completed' } : q,
        ),
      );
      if (solvedQuest) {
        void handleRelationshipAction(
          solvedQuest.npcId,
          'riddle_solved',
          res.questId,
        );
      }

      if (res.reward.unlocksGate) {
        setGateUnlocked(true);
        EventBus.emitTyped(GameEvents.GATE_UNLOCKED, {
          regionId: 'forgotten_village',
        });
        void handleTriggerWorldEvent('ancient_gate_unlocked');
        void handleTriggerWorldEvent('village_saved');
        showBanner('Ancient North Gate Unsealed! (+30 Coins & Ancient Gate Key)');
      } else {
        showBanner(
          `Trial Complete! +${rewardCoins} Coins${
            rewardItem ? ` & ${rewardItem.name}` : ''
          }`,
        );
      }
    },
    [addInventoryItem, handleRelationshipAction, handleTriggerWorldEvent, quests, showBanner],
  );

  const handleAddSideQuest = useCallback((quest: QuestEntry) => {
    setQuests((prev) => [...prev, quest]);
  }, []);

  const handleSkillCheckResult = useCallback(
    (npcId: string, skill: SkillType, success: boolean, isCritFail: boolean) => {
      if (success) {
        const tag = `${npcId}:${skill}`;
        setStoryFlags((prev) => ({
          ...prev,
          skillChecksPassed: prev.skillChecksPassed.includes(tag)
            ? prev.skillChecksPassed
            : [...prev.skillChecksPassed, tag],
        }));
        void handleRelationshipAction(npcId, 'skill_check_success', skill);
      } else if (isCritFail) {
        void handleRelationshipAction(npcId, 'skill_check_crit_fail', skill);
      }
    },
    [handleRelationshipAction],
  );

  const handleBranchChosen = useCallback(
    (res: BranchChoiceResponse) => {
      setStoryFlags((prev) => ({ ...prev, oathChoice: res.choice }));
      if (res.reward.coins > 0) {
        setCoins((c) => c + res.reward.coins);
      }
      if (res.reward.item) {
        addInventoryItem(res.reward.item);
      }
      SoundEngine.playQuestComplete();
      showBanner(`${res.title} sworn! (+${res.reward.coins} Coins)`);
      void handleRelationshipAction(
        'elder_aranya',
        res.choice === 'mercy' ? 'oath_mercy' : 'oath_valor',
        'elder_oath',
      );
      void handleTriggerWorldEvent(
        res.choice === 'mercy' ? 'oath_mercy' : 'oath_valor',
      );
    },
    [addInventoryItem, handleRelationshipAction, handleTriggerWorldEvent, showBanner],
  );

  const handleBuyHerb = useCallback((costCoins = 20) => {
    if (coins < costCoins) return false;
    setCoins((c) => c - costCoins);
    addInventoryItem({
      id: 'healing_herb',
      name: 'Healing Herb',
      type: 'consumable',
    });
    SoundEngine.playCoin();
    return true;
  }, [coins, addInventoryItem]);

  useEffect(() => {
    if (screen !== 'playing') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        activeNpc ||
        gameOver ||
        victoryOpen ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        if (journalOpen) handleCloseModals();
        else handleOpenJournal();
      } else if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        if (inventoryOpen) handleCloseModals();
        else handleOpenInventory();
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        if (sheetOpen) handleCloseModals();
        else handleOpenSheet();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        if (relationshipsOpen) handleCloseModals();
        else handleOpenRelationships();
      } else if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        if (companionsOpen) handleCloseModals();
        else handleOpenCompanions();
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        if (pauseOpen) handleCloseModals();
        else handleOpenPause();
      } else if (
        e.key === 'Escape' &&
        (journalOpen ||
          inventoryOpen ||
          sheetOpen ||
          relationshipsOpen ||
          companionsOpen ||
          pauseOpen ||
          settingsOpen)
      ) {
        e.preventDefault();
        handleCloseModals();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    activeNpc,
    gameOver,
    victoryOpen,
    journalOpen,
    inventoryOpen,
    sheetOpen,
    relationshipsOpen,
    companionsOpen,
    pauseOpen,
    settingsOpen,
    handleCloseModals,
    handleOpenJournal,
    handleOpenInventory,
    handleOpenCompanions,
    handleOpenSheet,
    handleOpenRelationships,
    handleOpenPause,
  ]);

  useEffect(() => {
    const onSceneReady = ({ regionId }: { regionId: RegionId }) => {
      setIsSceneLoading(false);
      SoundEngine.switchTrack(regionId);
      setStoryFlags((prev) =>
        prev.discoveredRegions.includes(regionId)
          ? prev
          : {
              ...prev,
              discoveredRegions: [...prev.discoveredRegions, regionId],
            },
      );
      if (gateUnlocked) {
        EventBus.emitTyped(GameEvents.GATE_UNLOCKED, {
          regionId: 'forgotten_village',
        });
      }
    };

    const onHudUpdate = (snapshot: PlayerHudSnapshot) => {
      setHud(snapshot);
    };

    const onProximityEnter = (payload: InteractionPromptPayload) => {
      setProximityPrompt(payload);
    };

    const onProximityExit = () => {
      setProximityPrompt(null);
    };

    const onNpcInteract = (profile: NpcProfile) => {
      setProximityPrompt(null);
      setJournalOpen(false);
      setInventoryOpen(false);
      setPauseOpen(false);
      setNpcHistories((prev) => {
        if (prev[profile.id]?.length) return prev;
        return {
          ...prev,
          [profile.id]: [{ role: 'assistant', content: profile.greeting }],
        };
      });
      setActiveNpc(profile);
    };

    const onRegionLocked = ({
      targetRegion,
      reason,
    }: {
      targetRegion: string;
      reason: string;
    }) => {
      showBanner(`${targetRegion}: ${reason}`);
    };

    const onCollectible = ({
      kind,
      amount,
    }: {
      kind: 'coin' | 'herb';
      amount: number;
    }) => {
      if (kind === 'coin') {
        setCoins((c) => c + amount);
      } else {
        addInventoryItem({
          id: 'healing_herb',
          name: 'Healing Herb',
          type: 'consumable',
        });
      }
    };

    const onGameOver = () => {
      setActiveNpc(null);
      setJournalOpen(false);
      setInventoryOpen(false);
      setPauseOpen(false);
      setGameOver(true);
    };

    const onRealmCompleted = () => {
      SoundEngine.playQuestComplete();
      setActiveNpc(null);
      void handleTriggerWorldEvent('sky_guardian_defeated').then(() => {
        void evaluateEnding({
          worldState,
          relationships: npcRelationships,
          completedQuests: quests.filter((q) => q.completed).length,
        }).then((ending) => {
          setStoryEnding(ending);
          setVictoryOpen(true);
        });
      });
    };

    const onAdventureLog = (entry: AdventureLogEntry) => {
      setAdventureLog((prev) => [...prev.slice(-3), entry]);
    };

    const onTacticalUpdate = (snapshot: TacticalHudSnapshot) => {
      setTacticalState(snapshot);
    };

    const onEnterTactical = (payload?: { encounterId?: TacticalEncounterId }) => {
      handleStartTacticalArena('playing', payload?.encounterId || 'agni_wyrm');
    };

    const onTacticalHerbConsumed = () => {
      setInventory((prev) =>
        prev
          .map((i) =>
            i.id === 'healing_herb' ? { ...i, quantity: i.quantity - 1 } : i,
          )
          .filter((i) => i.quantity > 0),
      );
    };

    const onMinimapUpdate = (snapshot: MinimapSnapshot) => {
      setMinimap(snapshot);
    };

    const onLandmarkDiscovered = (payload: {
      id: string;
      name: string;
      description: string;
      xpReward: number;
    }) => {
      setDiscoveredLandmarks((prev) =>
        prev.includes(payload.id) ? prev : [...prev, payload.id],
      );
      showBanner(`Discovered: ${payload.name} (+${payload.xpReward} XP)`);
    };

    const onDoorOpened = (payload: { doorId: string; name: string }) => {
      setOpenedDoors((prev) =>
        prev.includes(payload.doorId) ? prev : [...prev, payload.doorId],
      );
      showBanner(`Opened: ${payload.name}`);
    };

    const onPuzzleSolved = (payload: {
      puzzleId: string;
      name: string;
      rewardCoins: number;
      rewardXp: number;
    }) => {
      setSolvedPuzzles((prev) =>
        prev.includes(payload.puzzleId) ? prev : [...prev, payload.puzzleId],
      );
      showBanner(`Solved: ${payload.name} (+${payload.rewardCoins} Coins)`);
    };

    const onRealmTransitioning = ({
      targetRegionId,
    }: {
      targetRegionId: RegionId | null;
    }) => {
      setTransitionRegion(targetRegionId);
    };

    const onBossHudUpdate = (
      snapshot: { name: string; hp: number; maxHp: number; enraged: boolean } | null,
    ) => {
      setBossHud(snapshot);
    };

    const onTutorialAction = ({
      action,
    }: {
      action: keyof TutorialProgress;
    }) => {
      setTutorialProgress((prev) =>
        prev[action] ? prev : { ...prev, [action]: true },
      );
    };

    const onCompanionXp = ({ amount }: { amount: number }) => {
      if (!activeCompanionId) return;
      setCompanions((prev) => {
        const cur = prev[activeCompanionId];
        if (!cur || !cur.unlocked) return prev;
        let xp = cur.xp + amount;
        let level = cur.level;
        let xpToNext = cur.xpToNext;
        while (xp >= xpToNext) {
          xp -= xpToNext;
          level += 1;
          xpToNext = Math.round(xpToNext * 1.6);
        }
        return {
          ...prev,
          [activeCompanionId]: { ...cur, xp, level, xpToNext },
        };
      });
    };

    const onItemLooted = ({ itemId, source }: { itemId: string; source: string }) => {
      const def = EQUIPMENT_CATALOG[itemId];
      if (!def) return;
      addInventoryItem({
        id: def.id,
        name: def.name,
        type: def.type,
        slot: def.slot,
        rarity: def.rarity,
        weaponStyle: def.weaponStyle,
        allowedClasses: def.allowedClasses,
        bonuses: def.bonuses,
        description: def.description,
      });
      SoundEngine.playQuestComplete();
      showBanner(`Looted ${def.name} from ${source}!`);
      if (source.includes('Chest')) unlockAchievement('treasure_hunter');
    };

    const onEndlessState = (snapshot: EndlessHudSnapshot) => {
      setEndlessHud(snapshot);
    };

    const onEndlessEnded = (payload: {
      mode: ChallengeModeId;
      wavesCleared: number;
      kills: number;
      durationSec: number;
      victory: boolean;
    }) => {
      const score = payload.wavesCleared * 120 + payload.kills * 25 + achievements.length * 40;
      if (payload.mode === 'endless' && score > bestEndlessScore) {
        setBestEndlessScore(score);
      }
      if (payload.kills > 0) unlockAchievement('first_blood');
      void fetch(apiUrl('/api/progression/leaderboard'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: payload.mode === 'endless' ? 'endless' : 'challenge',
          challengeId: payload.mode,
          playerName: HERO_CLASSES[heroClass].name,
          heroClass,
          wavesCleared: payload.wavesCleared,
          kills: payload.kills,
          durationSec: payload.durationSec,
          achievementsCount: achievements.length,
        }),
      }).catch(() => {
        // Offline
      });
      showBanner(
        payload.victory
          ? `Challenge Complete in ${payload.durationSec}s!`
          : `Run Ended — Wave ${payload.wavesCleared + 1} · Score ${score}`,
      );
    };

    const onUnlockAch = ({ id }: { id: string }) => unlockAchievement(id);

    const onNpcTalkTutorial = () => {
      setTutorialProgress((prev) =>
        prev.talked ? prev : { ...prev, talked: true },
      );
    };

    EventBus.onTyped(GameEvents.SCENE_READY, onSceneReady);
    EventBus.onTyped(GameEvents.PLAYER_HUD_UPDATE, onHudUpdate);
    EventBus.onTyped(GameEvents.NPC_PROXIMITY_ENTER, onProximityEnter);
    EventBus.onTyped(GameEvents.NPC_PROXIMITY_EXIT, onProximityExit);
    EventBus.onTyped(GameEvents.NPC_INTERACT, onNpcInteract);
    EventBus.onTyped(GameEvents.NPC_INTERACT, onNpcTalkTutorial);
    EventBus.onTyped(GameEvents.REGION_TRANSITION_LOCKED, onRegionLocked);
    EventBus.onTyped(GameEvents.COLLECTIBLE_PICKED, onCollectible);
    EventBus.onTyped(GameEvents.PLAYER_GAME_OVER, onGameOver);
    EventBus.onTyped(GameEvents.REALM_COMPLETED, onRealmCompleted);
    EventBus.onTyped(GameEvents.ADVENTURE_LOG, onAdventureLog);
    EventBus.onTyped(GameEvents.TACTICAL_STATE_UPDATE, onTacticalUpdate);
    EventBus.onTyped(GameEvents.ENTER_TACTICAL_ARENA, onEnterTactical);
    EventBus.onTyped(GameEvents.TACTICAL_HERB_CONSUMED, onTacticalHerbConsumed);
    EventBus.onTyped(GameEvents.MINIMAP_UPDATE, onMinimapUpdate);
    EventBus.onTyped(GameEvents.LANDMARK_DISCOVERED, onLandmarkDiscovered);
    EventBus.onTyped(GameEvents.EXPLORATION_DOOR_OPENED, onDoorOpened);
    EventBus.onTyped(GameEvents.EXPLORATION_PUZZLE_SOLVED, onPuzzleSolved);
    EventBus.onTyped(GameEvents.REALM_TRANSITIONING, onRealmTransitioning);
    EventBus.onTyped(GameEvents.BOSS_HUD_UPDATE, onBossHudUpdate);
    EventBus.onTyped(GameEvents.TUTORIAL_ACTION, onTutorialAction);
    EventBus.onTyped(GameEvents.COMPANION_XP_GAINED, onCompanionXp);
    EventBus.onTyped(GameEvents.ITEM_LOOTED, onItemLooted);
    EventBus.onTyped(GameEvents.ENDLESS_STATE_UPDATE, onEndlessState);
    EventBus.onTyped(GameEvents.ENDLESS_RUN_ENDED, onEndlessEnded);
    EventBus.onTyped(GameEvents.ACHIEVEMENT_UNLOCKED, onUnlockAch);

    return () => {
      EventBus.offTyped(GameEvents.SCENE_READY, onSceneReady);
      EventBus.offTyped(GameEvents.PLAYER_HUD_UPDATE, onHudUpdate);
      EventBus.offTyped(GameEvents.NPC_PROXIMITY_ENTER, onProximityEnter);
      EventBus.offTyped(GameEvents.NPC_PROXIMITY_EXIT, onProximityExit);
      EventBus.offTyped(GameEvents.NPC_INTERACT, onNpcInteract);
      EventBus.offTyped(GameEvents.NPC_INTERACT, onNpcTalkTutorial);
      EventBus.offTyped(GameEvents.REGION_TRANSITION_LOCKED, onRegionLocked);
      EventBus.offTyped(GameEvents.COLLECTIBLE_PICKED, onCollectible);
      EventBus.offTyped(GameEvents.PLAYER_GAME_OVER, onGameOver);
      EventBus.offTyped(GameEvents.REALM_COMPLETED, onRealmCompleted);
      EventBus.offTyped(GameEvents.ADVENTURE_LOG, onAdventureLog);
      EventBus.offTyped(GameEvents.TACTICAL_STATE_UPDATE, onTacticalUpdate);
      EventBus.offTyped(GameEvents.ENTER_TACTICAL_ARENA, onEnterTactical);
      EventBus.offTyped(GameEvents.TACTICAL_HERB_CONSUMED, onTacticalHerbConsumed);
      EventBus.offTyped(GameEvents.MINIMAP_UPDATE, onMinimapUpdate);
      EventBus.offTyped(GameEvents.LANDMARK_DISCOVERED, onLandmarkDiscovered);
      EventBus.offTyped(GameEvents.EXPLORATION_DOOR_OPENED, onDoorOpened);
      EventBus.offTyped(GameEvents.EXPLORATION_PUZZLE_SOLVED, onPuzzleSolved);
      EventBus.offTyped(GameEvents.REALM_TRANSITIONING, onRealmTransitioning);
      EventBus.offTyped(GameEvents.BOSS_HUD_UPDATE, onBossHudUpdate);
      EventBus.offTyped(GameEvents.TUTORIAL_ACTION, onTutorialAction);
      EventBus.offTyped(GameEvents.COMPANION_XP_GAINED, onCompanionXp);
      EventBus.offTyped(GameEvents.ITEM_LOOTED, onItemLooted);
      EventBus.offTyped(GameEvents.ENDLESS_STATE_UPDATE, onEndlessState);
      EventBus.offTyped(GameEvents.ENDLESS_RUN_ENDED, onEndlessEnded);
      EventBus.offTyped(GameEvents.ACHIEVEMENT_UNLOCKED, onUnlockAch);
    };
  }, [
    achievements.length,
    activeCompanionId,
    addInventoryItem,
    bestEndlessScore,
    gateUnlocked,
    handleStartTacticalArena,
    handleTriggerWorldEvent,
    heroClass,
    npcRelationships,
    quests,
    showBanner,
    unlockAchievement,
    worldState,
  ]);

  const activeQuestTitle =
    quests.find((q) => !q.completed)?.title || 'All Forgotten Village trials complete';

  const dialogueContext: DialogueContext = {
    regionName: hud.regionName,
    language,
    coins,
    gateUnlocked,
    activeQuest: activeQuestTitle,
    heroClass,
    level: hud.level,
    storyFlags,
    npcMemory: activeNpc ? npcMemories[activeNpc.id] : undefined,
    relationship: activeNpc ? npcRelationships[activeNpc.id] : undefined,
    worldState,
    completedQuests: quests.filter((q) => q.completed).map((q) => q.title),
    equippedWeapon: equipped.weapon
      ? EQUIPMENT_CATALOG[equipped.weapon]?.name || equipped.weapon
      : undefined,
    activeCompanion: activeCompanionId || undefined,
    achievements,
  };

  const spentPoints = Object.values(bonusAttributes).reduce(
    (sum, v) => sum + (v || 0),
    0,
  );
  const unspentPoints = Math.max(0, hud.level - 1 - spentPoints);
  const herbCount =
    inventory.find((i) => i.id === 'healing_herb')?.quantity || 0;

  return (
    <main className="game-shell">
      <div className="game-stage">
        {screen === 'menu' ? (
          <MainMenu
            hasSavedGame={hasSavedGame}
            language={language}
            heroClass={heroClass}
            onSelectLanguage={setLanguage}
            onSelectClass={setHeroClass}
            onNewGame={handleNewGame}
            onContinueGame={() => handleContinueGame()}
            onStartTacticalArena={() => handleStartTacticalArena('menu', 'agni_wyrm')}
            onStartChallengeMode={handleStartChallengeMode}
            onOpenAchievements={() => setAchievementsOpen(true)}
            onOpenSaveSlots={() => {
              setSaveSlots(loadMultiSlots());
              setSaveSlotsOpen(true);
            }}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenShowcase={() => setShowcaseOpen(true)}
          />
        ) : screen === 'endless' ? (
          <>
            <PhaserGame
              key={`endless-${gameKey}`}
              heroClass={heroClass}
              equippedGear={equipped}
              bonusAttributes={bonusAttributes}
              challengeMode={challengeMode}
              initialScene="EndlessArenaScene"
            />
            <div className="hud-layer">
              <div className="hud-top">
                <div className="hud-card hud-stats">
                  <div className="hud-title-row">
                    <span className="hud-badge">{challengeMode.toUpperCase()}</span>
                    <span className="hud-region">Wave {endlessHud?.wave || 1}</span>
                  </div>
                  <div className="hud-meta-row">
                    <span>Kills: {endlessHud?.kills || 0}</span>
                    <span>Time: {endlessHud?.elapsedSec || 0}s</span>
                    <span>Foes: {endlessHud?.enemiesRemaining || 0}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="hud-action-btn"
                  onClick={handleReturnToMenu}
                >
                  Exit Arena
                </button>
              </div>
              {bannerMessage && (
                <div className="hud-banner" role="status">
                  {bannerMessage}
                </div>
              )}
            </div>
          </>
        ) : screen === 'tactical' ? (
          <>
            <PhaserGame
              key={`iso-${gameKey}`}
              heroClass={heroClass}
              equippedGear={equipped}
              bonusAttributes={bonusAttributes}
              tacticalEncounter={tacticalEncounter}
              initialScene="TacticalArenaScene"
            />
            <TacticalHud
              state={tacticalState}
              herbCount={herbCount}
              adventureLog={adventureLog}
              onExitArena={handleExitTacticalArena}
            />
          </>
        ) : (
          <>
            <PhaserGame
              key={gameKey}
              heroClass={heroClass}
              equippedGear={equipped}
              bonusAttributes={bonusAttributes}
              worldFlags={worldState.flags}
              discoveredLandmarks={discoveredLandmarks}
              openedDoors={openedDoors}
              solvedPuzzles={solvedPuzzles}
              activeCompanion={
                activeCompanionId
                  ? {
                      id: activeCompanionId,
                      level: companions[activeCompanionId]?.level || 1,
                    }
                  : null
              }
              savedPlayerState={savedPlayerState}
              initialScene={startScene}
            />
            {isSceneLoading && (
              <LoadingScreen
                realmTitle={
                  Object.values(REGIONS).find((r) => r.sceneKey === startScene)?.name ||
                  'The Lost Realms of Bharat'
                }
              />
            )}
            <HUD
              hud={hud}
              coins={coins}
              completedQuests={quests.filter((q) => q.completed).length}
              totalQuests={quests.length}
              unspentPoints={unspentPoints}
              language={language}
              adventureLog={adventureLog}
              minimap={minimap}
              bossHud={bossHud}
              onToggleTutorial={() => setShowTutorial((v) => !v)}
              proximityPrompt={
                activeNpc ||
                journalOpen ||
                inventoryOpen ||
                companionsOpen ||
                sheetOpen ||
                relationshipsOpen ||
                pauseOpen ||
                settingsOpen ||
                gameOver ||
                victoryOpen
                  ? null
                  : proximityPrompt
              }
              bannerMessage={bannerMessage}
              onLanguageChange={setLanguage}
              onOpenQuests={handleOpenJournal}
              onOpenInventory={handleOpenInventory}
              onOpenCompanions={handleOpenCompanions}
              onOpenAchievements={() => setAchievementsOpen(true)}
              onOpenSheet={handleOpenSheet}
              onOpenRelationships={handleOpenRelationships}
              onOpenPause={handleOpenPause}
            />
            {!activeNpc && !pauseOpen && !settingsOpen && (
              <TouchControlsOverlay settings={controlSettings} />
            )}
          </>
        )}

        {screen === 'playing' && relationshipsOpen && !activeNpc && (
          <RelationshipsModal
            relationships={npcRelationships}
            npcMemories={npcMemories}
            quests={quests}
            onClose={handleCloseModals}
          />
        )}

        {screen === 'playing' && sheetOpen && !activeNpc && (
          <CharacterSheetModal
            heroClass={hud.heroClass}
            equipped={equipped}
            bonusAttributes={bonusAttributes}
            unspentPoints={unspentPoints}
            worldState={worldState}
            level={hud.level}
            xp={hud.xp}
            xpToNext={hud.xpToNext}
            health={hud.health}
            maxHealth={hud.maxHealth}
            coins={coins}
            onSpendPoint={handleSpendAttributePoint}
            onClose={handleCloseModals}
          />
        )}

        {screen === 'playing' && activeNpc && (
          <DialogueBox
            npc={activeNpc}
            messages={npcHistories[activeNpc.id] || []}
            quests={quests}
            herbCount={herbCount}
            context={dialogueContext}
            onAppendMessages={handleAppendMessages}
            onRiddleSolved={handleRiddleSolved}
            onHiddenQuestDiscovered={handleHiddenQuestDiscovered}
            onQuestBranchResolved={handleQuestBranchResolved}
            onSkillCheckResult={handleSkillCheckResult}
            onRelationshipAction={handleRelationshipAction}
            onBranchChosen={handleBranchChosen}
            onBuyHerb={handleBuyHerb}
            onBuyGear={handleBuyGear}
            onClose={handleCloseDialogue}
          />
        )}

        {screen === 'playing' && journalOpen && !activeNpc && (
          <QuestJournal
            quests={quests}
            inventory={inventory}
            gateUnlocked={gateUnlocked}
            language={language}
            npcMemories={npcMemories}
            storyFlags={storyFlags}
            worldState={worldState}
            onAddSideQuest={handleAddSideQuest}
            onClose={handleCloseModals}
          />
        )}

        {screen === 'playing' && inventoryOpen && !activeNpc && (
          <InventoryModal
            heroClass={heroClass}
            coins={coins}
            health={hud.health}
            maxHealth={hud.maxHealth}
            inventory={inventory}
            equipped={equipped}
            itemUpgrades={itemUpgrades}
            onUseItem={handleUseItem}
            onToggleEquip={handleToggleEquip}
            onUpgradeItem={handleUpgradeItem}
            onCraftRecipe={handleCraftRecipe}
            onClose={handleCloseModals}
          />
        )}

        {screen === 'playing' && companionsOpen && !activeNpc && (
          <CompanionModal
            coins={coins}
            companions={companions}
            activeCompanionId={activeCompanionId}
            onSelectCompanion={handleSelectCompanion}
            onUnlockCompanion={handleUnlockCompanion}
            onClose={handleCloseModals}
          />
        )}

        {screen === 'playing' && pauseOpen && !settingsOpen && (
          <PauseModal
            onResume={handleCloseModals}
            onOpenSettings={() => setSettingsOpen(true)}
            onReturnToMenu={handleReturnToMenu}
          />
        )}

        {settingsOpen && (
          <SettingsModal
            musicEnabled={musicEnabled}
            musicVolume={musicVolume}
            sfxEnabled={sfxEnabled}
            language={language}
            controlSettings={controlSettings}
            onToggleMusic={handleToggleMusic}
            onMusicVolumeChange={handleMusicVolumeChange}
            onToggleSfx={handleToggleSfx}
            onSelectLanguage={setLanguage}
            onControlSettingsChange={handleControlSettingsChange}
            onClose={() => {
              if (screen === 'menu') setSettingsOpen(false);
              else handleCloseModals();
            }}
          />
        )}

        {screen === 'playing' && gameOver && (
          <GameOverModal coins={coins} onRespawn={handleRespawn} />
        )}

        {screen === 'playing' && victoryOpen && (
            <VictoryModal
            ending={storyEnding}
            reputationTitle={worldState.title}
            coins={coins}
            completedQuests={quests.filter((q) => q.completed).length}
            totalQuests={quests.length}
            landmarksDiscovered={discoveredLandmarks.length}
            onContinueExploring={handleContinueAfterVictory}
            onMainMenu={handleReturnToMenu}
          />
        )}

        {screen === 'playing' && showTutorial && !showCinematicIntro && !activeNpc && (
          <TutorialOverlay
            progress={tutorialProgress}
            onDismiss={() => setShowTutorial(false)}
          />
        )}

        {screen === 'playing' && showCinematicIntro && !isSceneLoading && (
          <CinematicIntroModal
            heroClass={heroClass}
            onComplete={() => setShowCinematicIntro(false)}
          />
        )}

        {screen === 'playing' && transitionRegion && (
          <RealmTransitionOverlay targetRegionId={transitionRegion} />
        )}

        {achievementsOpen && (
          <AchievementsModal
            unlockedIds={achievements}
            bestEndlessScore={bestEndlessScore}
            onClose={() => setAchievementsOpen(false)}
          />
        )}

        {saveSlotsOpen && (
          <SaveSlotsModal
            slots={Object.values(saveSlots).map(
              (s): SaveSlotSummary => ({
                id: s.id,
                name: s.name,
                updatedAt: s.updatedAt,
                heroClass: s.data.heroClass,
                regionId: s.data.playerProgress?.regionId,
                level: s.data.playerProgress?.level,
                coins: s.data.coins,
              }),
            )}
            activeSlotId={activeSlotId}
            cloudAccountId={cloudAccountId}
            cloudStatus={cloudStatus}
            onSelectSlot={(slotId) => {
              setActiveSlotId(slotId);
              const target = saveSlots[slotId]?.data;
              setSaveSlotsOpen(false);
              if (target) handleContinueGame(target);
            }}
            onCreateSlot={(name) => {
              const id = `slot_${Date.now()}`;
              setActiveSlotId(id);
              setSaveSlotsOpen(false);
              handleNewGame('ForgottenVillageScene');
              setSaveSlots((prev) => ({
                ...prev,
                [id]: {
                  id,
                  name,
                  updatedAt: Date.now(),
                  data: {
                    coins: 0,
                    inventory: [],
                    quests: INITIAL_QUESTS,
                    gateUnlocked: false,
                    language,
                    heroClass,
                  },
                },
              }));
            }}
            onRenameSlot={(slotId, newName) => {
              setSaveSlots((prev) => {
                const cur = prev[slotId];
                if (!cur) return prev;
                const next = { ...prev, [slotId]: { ...cur, name: newName } };
                localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(next));
                return next;
              });
            }}
            onDeleteSlot={(slotId) => {
              setSaveSlots((prev) => {
                const next = { ...prev };
                delete next[slotId];
                localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(next));
                return next;
              });
            }}
            onCloudAccountChange={(id) => {
              setCloudAccountId(id);
              localStorage.setItem(CLOUD_ACCOUNT_KEY, id);
            }}
            onPushCloud={async (slotId) => {
              const slot = saveSlots[slotId];
              if (!slot) return;
              setCloudStatus('Uploading to cloud...');
              try {
                const res = await fetch(apiUrl(`/api/saves/${encodeURIComponent(cloudAccountId)}/${encodeURIComponent(slotId)}`), {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ slot }),
                });
                setCloudStatus(res.ok ? `Synced "${slot.name}" to cloud!` : 'Cloud sync failed.');
              } catch {
                setCloudStatus('Cloud server unreachable.');
              }
            }}
            onPullCloud={async () => {
              setCloudStatus('Fetching cloud saves...');
              try {
                const res = await fetch(apiUrl(`/api/saves/${encodeURIComponent(cloudAccountId)}`));
                if (!res.ok) {
                  setCloudStatus('Failed to pull cloud saves.');
                  return;
                }
                const data = (await res.json()) as { slots?: Record<string, SavedSlotRecord> };
                if (data.slots && Object.keys(data.slots).length > 0) {
                  setSaveSlots((prev) => {
                    const merged = { ...prev, ...data.slots };
                    localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(merged));
                    return merged;
                  });
                  setCloudStatus(`Pulled ${Object.keys(data.slots).length} cloud slot(s)!`);
                } else {
                  setCloudStatus('No cloud saves found for this profile.');
                }
              } catch {
                setCloudStatus('Cloud server unreachable.');
              }
            }}
            onClose={() => setSaveSlotsOpen(false)}
          />
        )}

        {showcaseOpen && (
          <SarvamShowcaseModal
            initialLanguage={language}
            heroClass={heroClass}
            onClose={() => setShowcaseOpen(false)}
          />
        )}
      </div>
    </main>
  );
}

export default App;
