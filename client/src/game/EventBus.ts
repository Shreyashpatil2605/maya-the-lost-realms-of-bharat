import Phaser from 'phaser';
import type {
  EquippedGear,
  HeroAttributes,
  HeroClassId,
  InteractionPromptPayload,
  NpcProfile,
  PlayerHudSnapshot,
  RegionId,
  TacticalEncounterId,
} from '../types/game';

export const GameEvents = {
  SCENE_READY: 'scene-ready',
  PLAYER_HUD_UPDATE: 'player-hud-update',
  NPC_PROXIMITY_ENTER: 'npc-proximity-enter',
  NPC_PROXIMITY_EXIT: 'npc-proximity-exit',
  NPC_INTERACT: 'npc-interact',
  DIALOGUE_CLOSED: 'dialogue-closed',
  WORLD_LOCK_INPUT: 'world-lock-input',
  REGION_TRANSITION_LOCKED: 'region-transition-locked',
  GATE_UNLOCKED: 'gate-unlocked',
  COLLECTIBLE_PICKED: 'collectible-picked',
  PLAYER_DAMAGED: 'player-damaged',
  PLAYER_HEAL: 'player-heal',
  PLAYER_GAME_OVER: 'player-game-over',
  PLAYER_RESPAWN: 'player-respawn',
  REALM_COMPLETED: 'realm-completed',
  XP_GAINED: 'xp-gained',
  ADVENTURE_LOG: 'adventure-log',
  SET_HERO_CLASS: 'set-hero-class',
  TACTICAL_STATE_UPDATE: 'tactical-state-update',
  TACTICAL_END_TURN: 'tactical-end-turn',
  TACTICAL_ACTION_MODE: 'tactical-action-mode',
  TACTICAL_USE_HERB: 'tactical-use-herb',
  TACTICAL_HERB_CONSUMED: 'tactical-herb-consumed',
  TACTICAL_EXIT: 'tactical-exit',
  ENTER_TACTICAL_ARENA: 'enter-tactical-arena',
  EQUIPMENT_CHANGED: 'equipment-changed',
  ATTRIBUTES_CHANGED: 'attributes-changed',
  WORLD_STATE_CHANGED: 'world-state-changed',
  MINIMAP_UPDATE: 'minimap-update',
  CAMERA_ZOOM: 'camera-zoom',
  LANDMARK_DISCOVERED: 'landmark-discovered',
  EXPLORATION_DOOR_OPENED: 'exploration-door-opened',
  EXPLORATION_PUZZLE_SOLVED: 'exploration-puzzle-solved',
  REALM_TRANSITIONING: 'realm-transitioning',
  BOSS_HUD_UPDATE: 'boss-hud-update',
  TUTORIAL_ACTION: 'tutorial-action',
  COMPANION_CHANGED: 'companion-changed',
  COMPANION_XP_GAINED: 'companion-xp-gained',
  ITEM_LOOTED: 'item-looted',
  ACHIEVEMENT_UNLOCKED: 'achievement-unlocked',
  ENDLESS_STATE_UPDATE: 'endless-state-update',
  ENDLESS_RUN_ENDED: 'endless-run-ended',
  VIRTUAL_INPUT: 'virtual-input',
  VIRTUAL_ACTION: 'virtual-action',
  CONTROL_SETTINGS_CHANGED: 'control-settings-changed',
} as const;

export interface TacticalInitiativeItem {
  id: string;
  name: string;
  team: 'player' | 'enemy';
  initiative: number;
  isCurrent: boolean;
  statuses: string[];
}

export interface TacticalHudSnapshot {
  turn: 'player' | 'enemy';
  actionOrbs: number;
  maxOrbs: number;
  enemiesRemaining: number;
  selectedUnitName: string;
  selectedUnitHp: number;
  selectedUnitMaxHp: number;
  selectedUnitAc: number;
  specialLabel: string;
  actionMode: 'move' | 'attack' | 'special';
  outcome: 'ongoing' | 'victory' | 'defeat';
  initiativeOrder: TacticalInitiativeItem[];
}

export interface GameEventMap {
  [GameEvents.SCENE_READY]: { regionId: RegionId };
  [GameEvents.PLAYER_HUD_UPDATE]: PlayerHudSnapshot;
  [GameEvents.NPC_PROXIMITY_ENTER]: InteractionPromptPayload;
  [GameEvents.NPC_PROXIMITY_EXIT]: { npcId: string };
  [GameEvents.NPC_INTERACT]: NpcProfile;
  [GameEvents.DIALOGUE_CLOSED]: undefined;
  [GameEvents.WORLD_LOCK_INPUT]: { locked: boolean };
  [GameEvents.REGION_TRANSITION_LOCKED]: { targetRegion: string; reason: string };
  [GameEvents.GATE_UNLOCKED]: { regionId: RegionId };
  [GameEvents.COLLECTIBLE_PICKED]: { kind: 'coin' | 'herb'; amount: number };
  [GameEvents.PLAYER_DAMAGED]: { health: number; maxHealth: number };
  [GameEvents.PLAYER_HEAL]: { amount: number };
  [GameEvents.PLAYER_GAME_OVER]: undefined;
  [GameEvents.PLAYER_RESPAWN]: undefined;
  [GameEvents.REALM_COMPLETED]: { regionId: RegionId };
  [GameEvents.XP_GAINED]: { amount: number; source: string };
  [GameEvents.ADVENTURE_LOG]: { text: string; tone?: 'info' | 'crit' | 'warn' };
  [GameEvents.SET_HERO_CLASS]: { heroClass: HeroClassId };
  [GameEvents.TACTICAL_STATE_UPDATE]: TacticalHudSnapshot;
  [GameEvents.TACTICAL_END_TURN]: undefined;
  [GameEvents.TACTICAL_ACTION_MODE]: { mode: 'move' | 'attack' | 'special' };
  [GameEvents.TACTICAL_USE_HERB]: undefined;
  [GameEvents.TACTICAL_HERB_CONSUMED]: undefined;
  [GameEvents.TACTICAL_EXIT]: { victory: boolean };
  [GameEvents.ENTER_TACTICAL_ARENA]: { encounterId?: TacticalEncounterId } | undefined;
  [GameEvents.EQUIPMENT_CHANGED]: { equipped: EquippedGear };
  [GameEvents.ATTRIBUTES_CHANGED]: { bonusAttributes: Partial<HeroAttributes> };
  [GameEvents.WORLD_STATE_CHANGED]: { flags: Record<string, boolean> };
  [GameEvents.MINIMAP_UPDATE]: import('../types/game').MinimapSnapshot;
  [GameEvents.CAMERA_ZOOM]: { delta?: number; zoom?: number };
  [GameEvents.LANDMARK_DISCOVERED]: { id: string; name: string; description: string; xpReward: number };
  [GameEvents.EXPLORATION_DOOR_OPENED]: { doorId: string; name: string };
  [GameEvents.EXPLORATION_PUZZLE_SOLVED]: { puzzleId: string; name: string; rewardCoins: number; rewardXp: number };
  [GameEvents.REALM_TRANSITIONING]: { targetRegionId: RegionId | null };
  [GameEvents.BOSS_HUD_UPDATE]: { name: string; hp: number; maxHp: number; enraged: boolean } | null;
  [GameEvents.TUTORIAL_ACTION]: { action: 'moved' | 'talked' | 'attacked' | 'specialUsed' };
  [GameEvents.COMPANION_CHANGED]: { companionId: import('../types/game').CompanionId | null; level: number };
  [GameEvents.COMPANION_XP_GAINED]: { amount: number };
  [GameEvents.ITEM_LOOTED]: { itemId: string; source: string };
  [GameEvents.ACHIEVEMENT_UNLOCKED]: { id: string };
  [GameEvents.ENDLESS_STATE_UPDATE]: import('../types/game').EndlessHudSnapshot;
  [GameEvents.ENDLESS_RUN_ENDED]: {
    mode: import('../types/game').ChallengeModeId;
    wavesCleared: number;
    kills: number;
    durationSec: number;
    victory: boolean;
  };
  [GameEvents.VIRTUAL_INPUT]: Partial<import('../types/game').VirtualInputState>;
  [GameEvents.VIRTUAL_ACTION]: { action: 'attack' | 'special' | 'interact' };
  [GameEvents.CONTROL_SETTINGS_CHANGED]: import('../types/game').ControlSettings;
}

class TypedEventBus extends Phaser.Events.EventEmitter {
  emitTyped<K extends keyof GameEventMap>(
    event: K,
    ...args: GameEventMap[K] extends undefined ? [] : [GameEventMap[K]]
  ): boolean {
    return super.emit(event, ...args);
  }

  onTyped<K extends keyof GameEventMap>(
    event: K,
    fn: (payload: GameEventMap[K]) => void,
    context?: unknown,
  ): this {
    return super.on(event, fn, context);
  }

  offTyped<K extends keyof GameEventMap>(
    event: K,
    fn?: (payload: GameEventMap[K]) => void,
    context?: unknown,
  ): this {
    return super.off(event, fn, context);
  }
}

export const EventBus = new TypedEventBus();
