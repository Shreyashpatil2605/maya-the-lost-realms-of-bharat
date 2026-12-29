export type Direction = 'down' | 'up' | 'left' | 'right';

export type RegionId =
  | 'forgotten_village'
  | 'temple_of_echoes'
  | 'desert_kingdom'
  | 'sky_citadel';

export type LanguageCode = 'en' | 'hi' | 'mr' | 'ta' | 'bn';

export type HeroClassId = 'yodha' | 'rishi' | 'vanara_scout';

export type SkillType =
  | 'persuasion'
  | 'insight'
  | 'lore'
  | 'investigation'
  | 'perception'
  | 'stealth'
  | 'survival';

export type TacticalEncounterId = 'agni_wyrm' | 'temple_ambush' | 'desert_raiders';

export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

export type HeroAttributes = Record<AbilityKey, number>;

export interface HeroClassDefinition {
  id: HeroClassId;
  name: string;
  archetype: string;
  description: string;
  baseHealth: number;
  baseAc: number;
  moveSpeed: number;
  meleeDamage: number;
  specialDamage: number;
  primaryAttackStat: AbilityKey;
  specialStat: AbilityKey;
  attributes: HeroAttributes;
}

export const HERO_CLASSES: Record<HeroClassId, HeroClassDefinition> = {
  yodha: {
    id: 'yodha',
    name: 'Yodha',
    archetype: 'Kshatriya Warrior',
    description:
      'Stalwart frontline fighter with high Strength, Constitution, and heavy armor training.',
    baseHealth: 100,
    baseAc: 13,
    moveSpeed: 160,
    meleeDamage: 16,
    specialDamage: 20,
    primaryAttackStat: 'str',
    specialStat: 'str',
    attributes: { str: 16, dex: 12, con: 15, int: 10, wis: 10, cha: 12 },
  },
  rishi: {
    id: 'rishi',
    name: 'Rishi',
    archetype: 'Vedic Mystic',
    description:
      'Master of ancient mantras with high Wisdom, sharp Intellect, and potent Chakra Waves.',
    baseHealth: 85,
    baseAc: 11,
    moveSpeed: 165,
    meleeDamage: 12,
    specialDamage: 28,
    primaryAttackStat: 'wis',
    specialStat: 'wis',
    attributes: { str: 8, dex: 12, con: 12, int: 15, wis: 16, cha: 13 },
  },
  vanara_scout: {
    id: 'vanara_scout',
    name: 'Vanara Scout',
    archetype: 'Agile Ranger',
    description:
      'Swift explorer with unmatched Dexterity, keen perception, and lethal precision.',
    baseHealth: 95,
    baseAc: 12,
    moveSpeed: 190,
    meleeDamage: 14,
    specialDamage: 22,
    primaryAttackStat: 'dex',
    specialStat: 'dex',
    attributes: { str: 12, dex: 16, con: 13, int: 11, wis: 12, cha: 12 },
  },
};

export interface RegionDefinition {
  id: RegionId;
  name: string;
  subtitle: string;
  unlocked: boolean;
  sceneKey: string;
}

export interface NpcProfile {
  id: string;
  name: string;
  title: string;
  personality: string;
  greeting: string;
  x: number;
  y: number;
  spriteKey: string;
}

export interface InteractionPromptPayload {
  npcId: string;
  npcName: string;
  npcTitle: string;
  promptText: string;
}

export interface PlayerHudSnapshot {
  regionId: RegionId;
  regionName: string;
  health: number;
  maxHealth: number;
  ac: number;
  coins: number;
  tileX: number;
  tileY: number;
  heroClass: HeroClassId;
  level: number;
  xp: number;
  xpToNext: number;
}

export interface DialogueMessage {
  role: 'user' | 'assistant';
  content: string;
  source?: 'sarvam' | 'fallback';
}

export interface NpcMemoryRecord {
  summary: string;
  interactions: number;
  topics: string[];
  lastUpdated: number;
}

export type RelationshipLevel =
  | 'Hostile'
  | 'Distrustful'
  | 'Neutral'
  | 'Friendly'
  | 'Trusted'
  | 'Loyal';

export type RelationshipActionType =
  | 'riddle_solved'
  | 'quest_completed'
  | 'quest_compassion'
  | 'quest_betrayal'
  | 'quest_failed'
  | 'oath_mercy'
  | 'oath_valor'
  | 'skill_check_success'
  | 'skill_check_crit_fail'
  | 'gift_herb'
  | 'steal_attempt';

export interface TrustHistoryEntry {
  action: RelationshipActionType;
  delta: number;
  summary: string;
  timestamp: number;
}

export interface NpcRelationshipRecord {
  score: number;
  level: RelationshipLevel;
  trustHistory: TrustHistoryEntry[];
  decisions: string[];
  appliedActionKeys: string[];
  unlockedQuests: string[];
  lastInteraction: number;
}

export interface StoryFlags {
  bossesDefeated: string[];
  skillChecksPassed: string[];
  discoveredRegions: RegionId[];
  failedQuests: string[];
  questOutcomes: Record<string, string>;
  oathChoice?: 'mercy' | 'valor';
}

export interface GlobalReputation {
  heroicActions: number;
  compassionateChoices: number;
  betrayals: number;
  questsCompleted: number;
  questsFailed: number;
  bossVictories: number;
}

export interface WorldState {
  flags: Record<string, boolean>;
  appliedEvents: string[];
  reputation: GlobalReputation;
  title: string;
}

export interface StoryEnding {
  endingId: 'heroic' | 'fallen' | 'balanced';
  title: string;
  subtitle: string;
  summary: string;
  accentColor: string;
}

export interface DialogueContext {
  regionName: string;
  language: LanguageCode;
  coins: number;
  gateUnlocked: boolean;
  activeQuest: string;
  heroClass?: HeroClassId;
  level?: number;
  storyFlags?: StoryFlags;
  npcMemory?: NpcMemoryRecord;
  relationship?: NpcRelationshipRecord;
  worldState?: WorldState;
  completedQuests?: string[];
  equippedWeapon?: string;
  activeCompanion?: string;
  achievements?: string[];
}

export type EquipmentSlot =
  | 'weapon'
  | 'armor'
  | 'helmet'
  | 'shield'
  | 'ring'
  | 'amulet'
  | 'relic';
export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type WeaponStyle =
  | 'sword'
  | 'dual'
  | 'heavy'
  | 'bow'
  | 'fire_staff'
  | 'thunder_staff'
  | 'relic';

export interface EquipmentBonuses {
  acBonus?: number;
  attackBonus?: number;
  damageBonus?: number;
  maxHpBonus?: number;
  critThreshold?: number;
  range?: number;
  cooldownMs?: number;
  knockback?: number;
}

export type CompanionId = 'agni_cub' | 'vayu_bird' | 'naga_spirit' | 'lotus_fairy';

export interface CompanionProgress {
  id: CompanionId;
  unlocked: boolean;
  level: number;
  xp: number;
  xpToNext: number;
}

export type ChallengeModeId =
  | 'endless'
  | 'time_trial'
  | 'no_damage'
  | 'boss_rush'
  | 'd20_gauntlet';

export interface EndlessHudSnapshot {
  mode: ChallengeModeId;
  wave: number;
  kills: number;
  elapsedSec: number;
  enemiesRemaining: number;
  status: 'active' | 'victory' | 'defeat';
}

export interface ControlSettings {
  touchMode: 'auto' | 'on' | 'off';
  touchLayout: 'classic' | 'compact' | 'mirrored';
  buttonScale: number;
  swapAttackJump: boolean;
  gamepadEnabled: boolean;
}

export interface VirtualInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
}

export type EquippedGear = Partial<Record<EquipmentSlot, string>>;

export interface InventoryItem {
  id: string;
  name: string;
  type: 'key' | 'relic' | 'consumable' | 'weapon' | 'armor' | 'material';
  quantity: number;
  slot?: EquipmentSlot;
  rarity?: ItemRarity;
  weaponStyle?: WeaponStyle;
  allowedClasses?: HeroClassId[];
  bonuses?: EquipmentBonuses;
  description?: string;
}

export interface QuestEntry {
  id: string;
  npcId: string;
  title: string;
  description: string;
  objective?: string;
  rewardCoins: number;
  rewardItemName?: string;
  completed: boolean;
  status?: 'active' | 'completed' | 'failed';
  outcomeText?: string;
  isSideQuest?: boolean;
  isHidden?: boolean;
}

export interface RiddleChallenge {
  riddleId: string;
  npcId: string;
  questId: string;
  question: string;
  hint: string;
  source: 'sarvam' | 'fallback';
}

export interface MinimapMarker {
  id: string;
  label: string;
  tileX: number;
  tileY: number;
  kind: 'npc' | 'landmark' | 'gate' | 'chest' | 'portal';
  discovered?: boolean;
}

export interface MinimapSnapshot {
  regionId: RegionId;
  cols: number;
  rows: number;
  playerTileX: number;
  playerTileY: number;
  zoom: number;
  markers: MinimapMarker[];
  /** Coarse terrain grid for minimap rendering: 0=ground,1=path,2=water/void,3=wall,4=special */
  terrainSample: number[][];
  discoveredLandmarks: string[];
}

export interface LandmarkConfig {
  id: string;
  name: string;
  description: string;
  tileX: number;
  tileY: number;
  xpReward?: number;
}

export interface SecretDoorConfig {
  id: string;
  name: string;
  tileX: number;
  tileY: number;
  kind: 'secret_door' | 'locked_door';
  skill: SkillType;
  dc: number;
  requiredItemId?: string;
  requiredCompanionId?: CompanionId;
  width?: number;
  height?: number;
  orientation?: 'h' | 'v';
}

export interface PortalConfig {
  id: string;
  label: string;
  fromTileX: number;
  fromTileY: number;
  toTileX: number;
  toTileY: number;
}

export interface PuzzleAltarConfig {
  id: string;
  name: string;
  tileX: number;
  tileY: number;
  skill: SkillType;
  dc: number;
  rewardCoins: number;
  rewardXp: number;
  rewardHint?: string;
}

export const REGIONS: Record<RegionId, RegionDefinition> = {
  forgotten_village: {
    id: 'forgotten_village',
    name: 'Forgotten Village',
    subtitle: 'Sunlit Hamlet of Ancient Whispers',
    unlocked: true,
    sceneKey: 'ForgottenVillageScene',
  },
  temple_of_echoes: {
    id: 'temple_of_echoes',
    name: 'Temple of Echoes',
    subtitle: 'Sanctum of Riddles & Hidden Doors',
    unlocked: true,
    sceneKey: 'TempleOfEchoesScene',
  },
  desert_kingdom: {
    id: 'desert_kingdom',
    name: 'Desert Kingdom',
    subtitle: 'Sands of Trials & Shifting Traps',
    unlocked: true,
    sceneKey: 'DesertKingdomScene',
  },
  sky_citadel: {
    id: 'sky_citadel',
    name: 'Sky Citadel',
    subtitle: 'Throne of the Final Guardian',
    unlocked: true,
    sceneKey: 'SkyCitadelScene',
  },
};
