import type {
  LandmarkConfig,
  NpcProfile,
  PortalConfig,
  PuzzleAltarConfig,
  RegionId,
  SecretDoorConfig,
} from '../../types/game';
import type { EnemySpawn } from '../entities/Enemy';
import type { EnvTrapConfig } from '../systems/TrapSystem';
import { TILE_SIZE } from '../textures/PixelArtGenerator';

export interface PlatformRect {
  tileX: number;
  tileY: number;
  widthTiles: number;
  heightTiles?: number;
  oneWay?: boolean;
  tileKey?: string;
}

export interface LadderRect {
  tileX: number;
  topTileY: number;
  bottomTileY: number;
}

export interface PlatformerRealmConfig {
  regionId: RegionId;
  sceneKey: string;
  nextSceneKey: string | null;
  cols: number;
  rows: number;
  skyTopColor: number;
  skyBottomColor: number;
  mountainColor: number;
  groundTopTile: string;
  groundFillTile: string;
  platformTile: string;
  ambientColor: number;
  playerStartTile: { x: number; y: number };
  exitGateTile: { x: number; y: number; requiresBossKill?: boolean };
  tacticalShrineTile?: { x: number; y: number; encounterId: 'agni_wyrm' | 'temple_ambush' };
  groundSegments: PlatformRect[];
  elevatedPlatforms: PlatformRect[];
  ladders: LadderRect[];
  traps: Array<{ tileX: number; tileY: number }>;
  envTraps?: EnvTrapConfig[];
  chests: Array<{ id: string; tileX: number; tileY: number; coins: number; rewardItemId?: string }>;
  props: Array<{ key: string; tileX: number; tileY: number; glow?: boolean }>;
  npcs: NpcProfile[];
  enemies: EnemySpawn[];
  collectibles: Array<{ kind: 'coin' | 'herb' | 'heart' | 'gem' | 'apple'; tileX: number; tileY: number }>;
  landmarks: LandmarkConfig[];
  doors: SecretDoorConfig[];
  puzzles: PuzzleAltarConfig[];
  portals?: PortalConfig[];
}

function makeNpc(
  id: string,
  name: string,
  title: string,
  spriteKey: string,
  tileX: number,
  tileY: number,
  personality: string,
  greeting: string,
): NpcProfile {
  return {
    id,
    name,
    title,
    spriteKey,
    x: tileX * TILE_SIZE + TILE_SIZE / 2,
    y: (tileY + 1) * TILE_SIZE,
    personality,
    greeting,
  };
}

export const PLATFORMER_REALMS: Record<RegionId, PlatformerRealmConfig> = {
  forgotten_village: {
    regionId: 'forgotten_village',
    sceneKey: 'ForgottenVillageScene',
    nextSceneKey: 'TempleOfEchoesScene',
    cols: 120,
    rows: 36,
    skyTopColor: 0x0f2942,
    skyBottomColor: 0x2d5a7b,
    mountainColor: 0x1b3b36,
    groundTopTile: 'plat_grass_top',
    groundFillTile: 'plat_dirt_fill',
    platformTile: 'tile_platform_wood',
    ambientColor: 0xfef08a,
    playerStartTile: { x: 8, y: 19 },
    exitGateTile: { x: 114, y: 19 },
    tacticalShrineTile: { x: 16, y: 20, encounterId: 'agni_wyrm' },
    // Ground spans 0..120 with two scenic river/ravine pits + Secret Underground Cave at y=33
    groundSegments: [
      { tileX: 0, tileY: 21, widthTiles: 36, heightTiles: 5 },
      { tileX: 40, tileY: 21, widthTiles: 36, heightTiles: 5 },
      { tileX: 80, tileY: 21, widthTiles: 40, heightTiles: 5 },
      { tileX: 36, tileY: 33, widthTiles: 32, heightTiles: 3, tileKey: 'tile_cave_floor' },
      { tileX: 36, tileY: 27, widthTiles: 32, heightTiles: 1, tileKey: 'tile_cave_floor' },
    ],
    elevatedPlatforms: [
      // Bridge & upper village rooftops
      { tileX: 12, tileY: 16, widthTiles: 8, oneWay: true },
      { tileX: 24, tileY: 14, widthTiles: 9, oneWay: true },
      { tileX: 35, tileY: 19, widthTiles: 6, oneWay: true }, // Bridge over pit 1
      { tileX: 46, tileY: 16, widthTiles: 10, oneWay: true },
      { tileX: 60, tileY: 13, widthTiles: 10, oneWay: true },
      { tileX: 75, tileY: 19, widthTiles: 6, oneWay: true }, // Bridge over pit 2
      { tileX: 85, tileY: 16, widthTiles: 9, oneWay: true },
      { tileX: 98, tileY: 13, widthTiles: 9, oneWay: true },
      // Underground Secret Cave Chamber under Ruins (x=88..108, y=24)
      { tileX: 90, tileY: 18, widthTiles: 10, oneWay: true, tileKey: 'tile_platform_stone' },
    ],
    ladders: [
      { tileX: 15, topTileY: 16, bottomTileY: 21 },
      { tileX: 50, topTileY: 16, bottomTileY: 21 },
      { tileX: 64, topTileY: 13, bottomTileY: 16 },
      { tileX: 88, topTileY: 16, bottomTileY: 21 },
    ],
    traps: [
      { tileX: 83, tileY: 20 },
      { tileX: 104, tileY: 20 },
    ],
    envTraps: [
      { id: 'v_bridge_1', kind: 'collapsing_bridge', tileX: 37, tileY: 19 },
      { id: 'v_pend_1', kind: 'pendulum', tileX: 77, tileY: 17 },
      { id: 'v_fire_1', kind: 'fire', tileX: 88, tileY: 20 },
      { id: 'v_lever_1', kind: 'lever', tileX: 85, tileY: 20, targetTrapId: 'v_fire_1' },
      { id: 'v_poison_1', kind: 'poison', tileX: 48, tileY: 32 },
      { id: 'v_lava_1', kind: 'lava', tileX: 50, tileY: 32, rangePx: 96 },
    ],
    chests: [
      { id: 'v_chest_1', tileX: 27, tileY: 13, coins: 30, rewardItemId: 'iron_talwar' },
      { id: 'v_chest_2', tileX: 65, tileY: 12, coins: 45, rewardItemId: 'bow_arrows' },
      { id: 'v_chest_3', tileX: 102, tileY: 12, coins: 60 },
      { id: 'v_cave_chest', tileX: 62, tileY: 32, coins: 75, rewardItemId: 'dual_blades' },
    ],
    props: [
      { key: 'prop_hut_terracotta', tileX: 6, tileY: 19 },
      { key: 'prop_shrine', tileX: 16, tileY: 19, glow: true },
      { key: 'prop_crate', tileX: 21, tileY: 20 },
      { key: 'prop_well', tileX: 22, tileY: 20 },
      { key: 'prop_campfire', tileX: 29, tileY: 20 },
      { key: 'prop_hut_indigo', tileX: 30, tileY: 19 },
      { key: 'prop_market_stall', tileX: 45, tileY: 20 },
      { key: 'prop_market_stall', tileX: 54, tileY: 20 },
      { key: 'prop_banyan', tileX: 70, tileY: 19 },
      { key: 'prop_archway', tileX: 62, tileY: 32 },
      { key: 'prop_ruin_arch', tileX: 92, tileY: 19 },
      { key: 'prop_gate_north', tileX: 114, tileY: 19 },
      { key: 'prop_diya', tileX: 11, tileY: 20, glow: true },
      { key: 'prop_diya', tileX: 111, tileY: 20, glow: true },
    ],
    npcs: [
      makeNpc('elder_aranya', 'Elder Aranya', 'Keeper of Village Lore', 'npc_elder_sheet', 11, 20, 'Wise village elder', 'Welcome to the Forgotten Village!'),
      makeNpc('kavi_mira', 'Kavi Mira', 'Poet of the Lotus Pond', 'npc_mira_sheet', 20, 20, 'Gentle poet', 'Every lotus blooms with a story.'),
      makeNpc('farmer_hari', 'Farmer Hari', 'Keeper of the Golden Fields', 'npc_farmer_sheet', 28, 20, 'Hardworking farmer', 'Our harvest is great!'),
      makeNpc('herbalist_tulsi', 'Herbalist Tulsi', 'Healer of the West Quarter', 'npc_herbalist_sheet', 14, 15, 'Kind healer', 'Gather herbs on the upper walkways.'),
      makeNpc('bard_rohan', 'Bard Rohan', 'Travelling Balladeer', 'npc_bard_sheet', 26, 13, 'Cheerful bard', 'Songs carry across the rooftops!'),
      makeNpc('guard_rana', 'Guard Rana', 'Watchman of the Bridge', 'npc_guard_sheet', 34, 20, 'Vigilant guard', 'Mind the river chasm ahead!'),
      makeNpc('merchant_devika', 'Merchant Devika', 'Silk & Spice Trader', 'npc_merchant_sheet', 44, 20, 'Shrewd merchant', 'Welcome to the Saffron Bazaar!'),
      makeNpc('lohar_vikram', 'Lohar Vikram', 'Master Blacksmith', 'npc_vikram_sheet', 52, 20, 'Gruff blacksmith', 'Tempered steel wins battles.'),
      makeNpc('jyotishi_tara', 'Jyotishi Tara', 'Village Astrologer', 'npc_mystic_sheet', 48, 15, 'Mystic seer', 'The stars point east toward the ruins.'),
      makeNpc('woodcutter_bhim', 'Woodcutter Bhim', 'Banyan Grove Forester', 'npc_farmer_sheet', 66, 20, 'Sturdy forester', 'Beware shadow imps beyond the bazaar.'),
      makeNpc('hermit_ananya', 'Hermit Ananya', 'Sage of the Whispering Woods', 'npc_monk_sheet', 62, 12, 'Serene hermit', 'High perches reveal hidden chests.'),
      makeNpc('historian_dev', 'Historian Dev', 'Keeper of Old Stories', 'npc_scholar_sheet', 86, 20, 'Eager historian', 'These stone arches are older than our village!'),
      makeNpc('scout_kavya', 'Scout Kavya', 'Pathfinder', 'npc_nomad_sheet', 94, 17, 'Nimble scout', 'Use double-jump to reach high ledges!'),
      makeNpc('scholar_raghav', 'Scholar Raghav', 'Underground Relic Seeker', 'npc_scholar_sheet', 100, 12, 'Curious scholar', 'Check the Sealed Ruin Door near the gate!'),
    ],
    enemies: [
      { id: 'v_imp_1', kind: 'imp', x: 58 * TILE_SIZE, y: 20 * TILE_SIZE, hp: 35 },
      { id: 'v_bat_1', kind: 'bat', x: 63 * TILE_SIZE, y: 17 * TILE_SIZE, hp: 28 },
      { id: 'v_wisp_1', kind: 'wisp', x: 68 * TILE_SIZE, y: 12 * TILE_SIZE, hp: 40 },
      { id: 'v_caster_1', kind: 'caster', x: 95 * TILE_SIZE, y: 16 * TILE_SIZE, hp: 45 },
      { id: 'v_imp_2', kind: 'imp', x: 89 * TILE_SIZE, y: 20 * TILE_SIZE, hp: 40 },
      { id: 'v_rak_1', kind: 'rakshasa', x: 106 * TILE_SIZE, y: 20 * TILE_SIZE, hp: 55 },
      { id: 'v_cave_boss', kind: 'knight_boss', x: 54 * TILE_SIZE, y: 31 * TILE_SIZE, hp: 110, isBoss: true },
    ],
    collectibles: [
      { kind: 'coin', tileX: 17, tileY: 15 },
      { kind: 'apple', tileX: 18, tileY: 15 },
      { kind: 'coin', tileX: 29, tileY: 13 },
      { kind: 'heart', tileX: 37, tileY: 17 },
      { kind: 'herb', tileX: 37, tileY: 18 },
      { kind: 'coin', tileX: 55, tileY: 15 },
      { kind: 'gem', tileX: 61, tileY: 12 },
      { kind: 'herb', tileX: 77, tileY: 18 },
      { kind: 'coin', tileX: 96, tileY: 12 },
      { kind: 'heart', tileX: 45, tileY: 31 },
    ],
    landmarks: [
      { id: 'lm_village_square', name: 'Heart of Forgotten Village', description: 'The sunlit village plaza.', tileX: 18, tileY: 20, xpReward: 15 },
      { id: 'lm_village_market', name: 'Saffron Bazaar', description: 'Elevated stalls and master forges.', tileX: 50, tileY: 20, xpReward: 20 },
      { id: 'lm_village_ruins', name: 'Sunken Sun Ruins', description: 'Ancient eastern stone arches before the North Gate.', tileX: 94, tileY: 20, xpReward: 30 },
      { id: 'lm_village_cave', name: 'Smuggler Root Cavern', description: 'Hidden underground cave beneath the village.', tileX: 46, tileY: 32, xpReward: 35 },
    ],
    doors: [
      { id: 'door_village_ruin_sanctum', name: 'Sealed Ruin Passage', tileX: 109, tileY: 20, kind: 'locked_door', skill: 'investigation', dc: 11 },
      { id: 'door_village_cave_vault', name: 'Hidden Root Vault (Vayu Bird or Perception)', tileX: 58, tileY: 32, kind: 'secret_door', skill: 'perception', dc: 12, requiredCompanionId: 'vayu_bird' },
    ],
    puzzles: [
      { id: 'puzzle_ruin_sundial', name: 'Ancient Sun Dial Altar', tileX: 92, tileY: 17, skill: 'lore', dc: 12, rewardCoins: 25, rewardXp: 30 },
    ],
    portals: [
      { id: 'portal_v_cave_in', label: 'Underground Smuggler Cave', fromTileX: 68, fromTileY: 20, toTileX: 40, toTileY: 31 },
      { id: 'portal_v_cave_out', label: 'Return to Village Surface', fromTileX: 39, fromTileY: 32, toTileX: 67, toTileY: 19 },
    ],
  },

  temple_of_echoes: {
    regionId: 'temple_of_echoes',
    sceneKey: 'TempleOfEchoesScene',
    nextSceneKey: 'DesertKingdomScene',
    cols: 110,
    rows: 36,
    skyTopColor: 0x111827,
    skyBottomColor: 0x1e293b,
    mountainColor: 0x0f172a,
    groundTopTile: 'plat_temple_top',
    groundFillTile: 'plat_temple_fill',
    platformTile: 'tile_platform_stone',
    ambientColor: 0x38bdf8,
    playerStartTile: { x: 6, y: 19 },
    exitGateTile: { x: 104, y: 19 },
    tacticalShrineTile: { x: 24, y: 20, encounterId: 'temple_ambush' },
    groundSegments: [
      { tileX: 0, tileY: 21, widthTiles: 34, heightTiles: 5 },
      { tileX: 38, tileY: 21, widthTiles: 32, heightTiles: 5 },
      { tileX: 74, tileY: 21, widthTiles: 36, heightTiles: 5 },
      { tileX: 64, tileY: 33, widthTiles: 34, heightTiles: 3, tileKey: 'tile_cave_floor' },
      { tileX: 64, tileY: 27, widthTiles: 34, heightTiles: 1, tileKey: 'tile_cave_floor' },
    ],
    elevatedPlatforms: [
      { tileX: 10, tileY: 16, widthTiles: 9, oneWay: true },
      { tileX: 22, tileY: 13, widthTiles: 9, oneWay: true },
      { tileX: 33, tileY: 19, widthTiles: 6, oneWay: true },
      { tileX: 43, tileY: 16, widthTiles: 10, oneWay: true },
      { tileX: 56, tileY: 12, widthTiles: 10, oneWay: true },
      { tileX: 69, tileY: 19, widthTiles: 6, oneWay: true },
      { tileX: 80, tileY: 15, widthTiles: 10, oneWay: true },
      { tileX: 92, tileY: 12, widthTiles: 8, oneWay: true },
    ],
    ladders: [
      { tileX: 14, topTileY: 16, bottomTileY: 21 },
      { tileX: 48, topTileY: 16, bottomTileY: 21 },
      { tileX: 60, topTileY: 12, bottomTileY: 16 },
      { tileX: 84, topTileY: 15, bottomTileY: 21 },
    ],
    traps: [
      { tileX: 42, tileY: 20 },
      { tileX: 64, tileY: 20 },
      { tileX: 88, tileY: 20 },
    ],
    envTraps: [
      { id: 't_plat_1', kind: 'moving_platform', tileX: 35, tileY: 18, rangePx: 64 },
      { id: 't_blade_1', kind: 'rotating_blade', tileX: 52, tileY: 20, rangePx: 72 },
      { id: 't_crush_1', kind: 'crushing_wall', tileX: 76, tileY: 20 },
      { id: 't_rock_1', kind: 'falling_rock', tileX: 82, tileY: 20 },
      { id: 't_lava_1', kind: 'lava', tileX: 75, tileY: 32, rangePx: 128 },
      { id: 't_lavafall_1', kind: 'lavafall', tileX: 95, tileY: 30 },
      { id: 't_wspike_1', kind: 'wall_spike_left', tileX: 65, tileY: 31 },
    ],
    chests: [
      { id: 't_chest_1', tileX: 26, tileY: 12, coins: 40, rewardItemId: 'agni_staff' },
      { id: 't_chest_2', tileX: 62, tileY: 11, coins: 55, rewardItemId: 'echo_amulet' },
      { id: 't_chest_3', tileX: 96, tileY: 11, coins: 70 },
      { id: 't_vault_chest', tileX: 93, tileY: 32, coins: 90, rewardItemId: 'thunder_staff' },
    ],
    props: [
      { key: 'prop_castle_window', tileX: 16, tileY: 18 },
      { key: 'prop_banner', tileX: 20, tileY: 18 },
      { key: 'prop_pillar', tileX: 12, tileY: 19 },
      { key: 'prop_shrine', tileX: 24, tileY: 19, glow: true },
      { key: 'prop_castle_window', tileX: 44, tileY: 18 },
      { key: 'prop_banner', tileX: 50, tileY: 18 },
      { key: 'prop_pillar', tileX: 46, tileY: 19 },
      { key: 'prop_ruin_arch', tileX: 78, tileY: 19 },
      { key: 'prop_archway', tileX: 93, tileY: 32 },
      { key: 'prop_gate_north', tileX: 104, tileY: 19 },
    ],
    npcs: [
      makeNpc('warden_bhairav', 'Warden Bhairav', 'Sentries Captain of Echoes', 'npc_guard_sheet', 9, 20, 'Stern captain', 'Stay alert in the temple halls.'),
      makeNpc('sage_veda', 'Sage Veda', 'Guardian of the Echoing Sanctum', 'npc_elder_sheet', 18, 20, 'Wise sage', 'The temple echoes your choices.'),
      makeNpc('monk_ashoka', 'Monk Ashoka', 'Watcher of the Meditation Garden', 'npc_monk_sheet', 12, 15, 'Calm monk', 'Stillness sharpens perception.'),
      makeNpc('caretaker_sita', 'Caretaker Sita', 'Tender of Temple Lotus', 'npc_herbalist_sheet', 24, 12, 'Kind caretaker', 'Rest and gather herbs here.'),
      makeNpc('merchant_kael', 'Merchant Kael', 'Relic Trader of Echoes', 'npc_merchant_sheet', 45, 20, 'Relic trader', 'Ancient wares for brave explorers!'),
      makeNpc('sculptor_kiran', 'Sculptor Kiran', 'Stone-Carver of the West Hall', 'npc_vikram_sheet', 52, 20, 'Stone carver', 'Every pillar hums with history.'),
      makeNpc('archivist_nalini', 'Archivist Nalini', 'Keeper of the Ancient Library', 'npc_scholar_sheet', 46, 15, 'Librarian', 'The upper library holds palm-leaf scrolls.'),
      makeNpc('scribe_pranav', 'Scribe Pranav', 'Scroll Restorer', 'npc_scholar_sheet', 58, 11, 'Scroll restorer', 'Mind the spike traps below!'),
      makeNpc('oracle_divya', 'Oracle Divya', 'Seer of the Forgotten Shrine', 'npc_mira_sheet', 82, 14, 'Temple oracle', 'Chimes reveal hidden truths.'),
      makeNpc('explorer_aarav', 'Explorer Aarav', 'Dungeon Pathfinder', 'npc_nomad_sheet', 78, 20, 'Daring explorer', 'Watch the eastern stone wall!'),
      makeNpc('spirit_meera', 'Echo Spirit Meera', 'Spirit of the Hidden Room', 'npc_mystic_sheet', 96, 20, 'Gentle spirit', 'Carry our light into the desert!'),
    ],
    enemies: [
      { id: 't_imp_1', kind: 'imp', x: 30 * TILE_SIZE, y: 20 * TILE_SIZE, hp: 45 },
      { id: 't_bat_1', kind: 'bat', x: 40 * TILE_SIZE, y: 17 * TILE_SIZE, hp: 35 },
      { id: 't_wisp_1', kind: 'wisp', x: 54 * TILE_SIZE, y: 15 * TILE_SIZE, hp: 50 },
      { id: 't_caster_1', kind: 'caster', x: 66 * TILE_SIZE, y: 16 * TILE_SIZE, hp: 55 },
      { id: 't_rak_1', kind: 'rakshasa', x: 60 * TILE_SIZE, y: 20 * TILE_SIZE, hp: 65 },
      { id: 't_rak_2', kind: 'rakshasa', x: 92 * TILE_SIZE, y: 20 * TILE_SIZE, hp: 70 },
      { id: 't_vault_boss', kind: 'knight_boss', x: 84 * TILE_SIZE, y: 31 * TILE_SIZE, hp: 135, isBoss: true },
    ],
    collectibles: [
      { kind: 'coin', tileX: 16, tileY: 15 },
      { kind: 'heart', tileX: 23, tileY: 12 },
      { kind: 'herb', tileX: 35, tileY: 18 },
      { kind: 'coin', tileX: 50, tileY: 15 },
      { kind: 'apple', tileX: 58, tileY: 11 },
      { kind: 'herb', tileX: 71, tileY: 18 },
      { kind: 'gem', tileX: 86, tileY: 14 },
      { kind: 'heart', tileX: 72, tileY: 31 },
    ],
    landmarks: [
      { id: 'lm_temple_courtyard', name: 'Courtyard of Resonant Bells', description: 'Central sanctum of the Temple of Echoes.', tileX: 20, tileY: 20, xpReward: 20 },
      { id: 'lm_ancient_library', name: 'Vault of Palm-Leaf Scrolls', description: 'Upper stone library tier.', tileX: 58, tileY: 11, xpReward: 30 },
      { id: 'lm_echo_dungeon', name: 'Underground Echo Vault', description: 'Deep eastern dungeon room.', tileX: 86, tileY: 20, xpReward: 35 },
    ],
    doors: [
      { id: 'door_echo_chamber', name: 'Secret Echo Chamber Wall', tileX: 99, tileY: 20, kind: 'secret_door', skill: 'perception', dc: 12 },
    ],
    puzzles: [
      { id: 'puzzle_temple_chimes', name: 'Resonant Chime Altar', tileX: 84, tileY: 14, skill: 'lore', dc: 12, rewardCoins: 35, rewardXp: 35 },
    ],
    portals: [
      { id: 'portal_t_vault_in', label: 'Hidden Echo Dungeon', fromTileX: 78, fromTileY: 20, toTileX: 68, toTileY: 31 },
      { id: 'portal_t_vault_out', label: 'Return to Temple Hall', fromTileX: 67, fromTileY: 32, toTileX: 76, toTileY: 19 },
    ],
  },

  desert_kingdom: {
    regionId: 'desert_kingdom',
    sceneKey: 'DesertKingdomScene',
    nextSceneKey: 'SkyCitadelScene',
    cols: 116,
    rows: 36,
    skyTopColor: 0x451a03,
    skyBottomColor: 0xb45309,
    mountainColor: 0x78350f,
    groundTopTile: 'plat_sand_top',
    groundFillTile: 'plat_sand_fill',
    platformTile: 'tile_platform_wood',
    ambientColor: 0xfbbf24,
    playerStartTile: { x: 6, y: 19 },
    exitGateTile: { x: 110, y: 19 },
    groundSegments: [
      { tileX: 0, tileY: 21, widthTiles: 36, heightTiles: 5 },
      { tileX: 40, tileY: 21, widthTiles: 36, heightTiles: 5 },
      { tileX: 80, tileY: 21, widthTiles: 36, heightTiles: 5 },
      { tileX: 72, tileY: 33, widthTiles: 34, heightTiles: 3, tileKey: 'tile_ruin_floor' },
      { tileX: 72, tileY: 27, widthTiles: 34, heightTiles: 1, tileKey: 'tile_ruin_floor' },
    ],
    elevatedPlatforms: [
      { tileX: 12, tileY: 16, widthTiles: 9, oneWay: true },
      { tileX: 24, tileY: 13, widthTiles: 9, oneWay: true },
      { tileX: 35, tileY: 19, widthTiles: 6, oneWay: true },
      { tileX: 46, tileY: 16, widthTiles: 10, oneWay: true },
      { tileX: 60, tileY: 13, widthTiles: 10, oneWay: true },
      { tileX: 75, tileY: 19, widthTiles: 6, oneWay: true },
      { tileX: 85, tileY: 15, widthTiles: 10, oneWay: true },
      { tileX: 98, tileY: 12, widthTiles: 8, oneWay: true },
    ],
    ladders: [
      { tileX: 16, topTileY: 16, bottomTileY: 21 },
      { tileX: 50, topTileY: 16, bottomTileY: 21 },
      { tileX: 64, topTileY: 13, bottomTileY: 16 },
      { tileX: 90, topTileY: 15, bottomTileY: 21 },
    ],
    traps: [
      { tileX: 32, tileY: 20 },
      { tileX: 68, tileY: 20 },
      { tileX: 94, tileY: 20 },
    ],
    envTraps: [
      { id: 'd_bridge_1', kind: 'collapsing_bridge', tileX: 37, tileY: 19 },
      { id: 'd_fire_1', kind: 'fire', tileX: 60, tileY: 20 },
      { id: 'd_blade_1', kind: 'rotating_blade', tileX: 85, tileY: 20, rangePx: 84 },
      { id: 'd_poison_1', kind: 'poison', tileX: 86, tileY: 32 },
    ],
    chests: [
      { id: 'd_chest_1', tileX: 28, tileY: 12, coins: 45, rewardItemId: 'bronze_kavach' },
      { id: 'd_chest_2', tileX: 64, tileY: 12, coins: 65, rewardItemId: 'heavy_sword' },
      { id: 'd_chest_3', tileX: 102, tileY: 11, coins: 85 },
      { id: 'd_tomb_chest', tileX: 100, tileY: 32, coins: 110, rewardItemId: 'surya_blade' },
    ],
    props: [
      { key: 'prop_palm', tileX: 10, tileY: 19 },
      { key: 'prop_tent', tileX: 20, tileY: 20 },
      { key: 'prop_market_stall', tileX: 45, tileY: 20 },
      { key: 'prop_market_stall', tileX: 54, tileY: 20 },
      { key: 'prop_pillar', tileX: 84, tileY: 19 },
      { key: 'prop_ruin_arch', tileX: 98, tileY: 19 },
      { key: 'prop_gate_north', tileX: 110, tileY: 19 },
    ],
    npcs: [
      makeNpc('nomad_tariq', 'Nomad Tariq', 'Pathfinder of the Golden Sands', 'npc_nomad_sheet', 10, 20, 'Seasoned guide', 'The golden sands test every traveler.'),
      makeNpc('healer_amira', 'Oasis Healer Amira', 'Keeper of the Desert Spring', 'npc_herbalist_sheet', 18, 20, 'Oasis healer', 'Rest by the oasis palms.'),
      makeNpc('waterkeeper_sana', 'Waterkeeper Sana', 'Guardian of Oasis Wells', 'npc_mira_sheet', 14, 15, 'Protective steward', 'Protect the oasis waters!'),
      makeNpc('astrologer_nadia', 'Astrologer Nadia', 'Star-Reader of the Dunes', 'npc_mystic_sheet', 26, 12, 'Star reader', 'Constellations point toward the Sky Citadel.'),
      makeNpc('trader_salim', 'Caravan Master Salim', 'Spice & Relic Broker', 'npc_merchant_sheet', 44, 20, 'Desert broker', 'Finest wares under the sun!'),
      makeNpc('blacksmith_rehan', 'Forgemaster Rehan', 'Sun-Steel Armorer', 'npc_vikram_sheet', 52, 20, 'Master armorer', 'Sun-steel never warps.'),
      makeNpc('storyteller_yusuf', 'Bard Yusuf', 'Singer of Caravan Tales', 'npc_bard_sheet', 48, 15, 'Caravan bard', 'Hear tales of the Sun Kings!'),
      makeNpc('dancer_leila', 'Dancer Leila', 'Performer of the Desert Bazaar', 'npc_bard_sheet', 58, 20, 'Bazaar performer', 'Your legend travels fast!'),
      makeNpc('mirage_zoya', 'Mirage Weaver Zoya', 'Illusionist of the Golden Dunes', 'npc_mystic_sheet', 62, 12, 'Illusionist', 'Save your Chakra Wave for the Sky Guardian!'),
      makeNpc('scout_zaid', 'Dune Scout Zaid', 'Outrider of the Nomad Camp', 'npc_nomad_sheet', 68, 12, 'Swift tracker', 'Stars never lie to a survivor.'),
      makeNpc('guard_imran', 'Palace Guard Imran', 'Sentinel of the Sun Gate', 'npc_guard_sheet', 82, 20, 'Stoic guard', 'Rakshasa raiders prowl ahead!'),
      makeNpc('vizier_farhan', 'Royal Vizier Farhan', 'Counselor of the Sun Palace', 'npc_royal_sheet', 88, 14, 'Royal advisor', 'Your deeds precede you.'),
      makeNpc('archaeologist_leela', 'Scholar Leela', 'Pyramidal Ruins Explorer', 'npc_scholar_sheet', 92, 20, 'Explorer', 'Unseal the Pyramid Gate ahead!'),
      makeNpc('tomb_keeper_kabir', 'Tomb Keeper Kabir', 'Warden of the Buried Vault', 'npc_monk_sheet', 100, 11, 'Tomb warden', 'Look closely at the eastern tomb wall.'),
    ],
    enemies: [
      { id: 'd_rak_1', kind: 'rakshasa', x: 30 * TILE_SIZE, y: 20 * TILE_SIZE, hp: 65 },
      { id: 'd_bat_1', kind: 'bat', x: 48 * TILE_SIZE, y: 17 * TILE_SIZE, hp: 42 },
      { id: 'd_wisp_1', kind: 'wisp', x: 64 * TILE_SIZE, y: 20 * TILE_SIZE, hp: 55 },
      { id: 'd_caster_1', kind: 'caster', x: 78 * TILE_SIZE, y: 16 * TILE_SIZE, hp: 60 },
      { id: 'd_rak_2', kind: 'rakshasa', x: 86 * TILE_SIZE, y: 20 * TILE_SIZE, hp: 70 },
      { id: 'd_imp_1', kind: 'imp', x: 98 * TILE_SIZE, y: 20 * TILE_SIZE, hp: 55 },
      { id: 'd_tomb_boss', kind: 'dragon_boss', x: 92 * TILE_SIZE, y: 32 * TILE_SIZE, hp: 175, isBoss: true },
    ],
    collectibles: [
      { kind: 'coin', tileX: 19, tileY: 15 },
      { kind: 'apple', tileX: 25, tileY: 12 },
      { kind: 'herb', tileX: 37, tileY: 18 },
      { kind: 'coin', tileX: 54, tileY: 15 },
      { kind: 'heart', tileX: 62, tileY: 12 },
      { kind: 'herb', tileX: 77, tileY: 18 },
      { kind: 'gem', tileX: 92, tileY: 14 },
    ],
    landmarks: [
      { id: 'lm_desert_oasis', name: 'Emerald Palm Oasis', description: 'Refuge amidst golden dunes.', tileX: 16, tileY: 20, xpReward: 25 },
      { id: 'lm_desert_bazaar', name: 'Sunstone Caravan Bazaar', description: 'Bustling desert marketplace.', tileX: 50, tileY: 20, xpReward: 20 },
      { id: 'lm_buried_tomb', name: 'Tomb of the Sun Kings', description: 'Ancient pyramid ruins before the Sky Ascent.', tileX: 94, tileY: 20, xpReward: 40 },
    ],
    doors: [
      { id: 'door_pyramid_gate', name: 'Pyramid Seal Gate', tileX: 105, tileY: 20, kind: 'locked_door', skill: 'investigation', dc: 12 },
    ],
    puzzles: [
      { id: 'puzzle_desert_obelisk', name: 'Starlight Obelisk', tileX: 88, tileY: 14, skill: 'survival', dc: 13, rewardCoins: 45, rewardXp: 35 },
    ],
    portals: [
      { id: 'portal_d_tomb_in', label: 'Buried Pyramid Tomb', fromTileX: 98, fromTileY: 20, toTileX: 76, toTileY: 31 },
      { id: 'portal_d_tomb_out', label: 'Return to Pyramid Court', fromTileX: 75, fromTileY: 32, toTileX: 96, toTileY: 19 },
    ],
  },

  sky_citadel: {
    regionId: 'sky_citadel',
    sceneKey: 'SkyCitadelScene',
    nextSceneKey: null,
    cols: 106,
    rows: 36,
    skyTopColor: 0x0f172a,
    skyBottomColor: 0x3b0764,
    mountainColor: 0x1e1b4b,
    groundTopTile: 'plat_sky_top',
    groundFillTile: 'plat_sky_fill',
    platformTile: 'tile_platform_stone',
    ambientColor: 0xc084fc,
    playerStartTile: { x: 6, y: 19 },
    exitGateTile: { x: 100, y: 19, requiresBossKill: true },
    groundSegments: [
      { tileX: 0, tileY: 21, widthTiles: 28, heightTiles: 5 },
      { tileX: 33, tileY: 21, widthTiles: 30, heightTiles: 5 },
      { tileX: 68, tileY: 21, widthTiles: 38, heightTiles: 5 },
      { tileX: 36, tileY: 33, widthTiles: 32, heightTiles: 3, tileKey: 'plat_sky_fill' },
      { tileX: 36, tileY: 27, widthTiles: 32, heightTiles: 1, tileKey: 'plat_sky_fill' },
    ],
    elevatedPlatforms: [
      { tileX: 11, tileY: 16, widthTiles: 9, oneWay: true },
      { tileX: 27, tileY: 19, widthTiles: 7, oneWay: true },
      { tileX: 38, tileY: 16, widthTiles: 10, oneWay: true },
      { tileX: 50, tileY: 12, widthTiles: 9, oneWay: true },
      { tileX: 62, tileY: 19, widthTiles: 7, oneWay: true },
      { tileX: 74, tileY: 15, widthTiles: 9, oneWay: true },
    ],
    ladders: [
      { tileX: 15, topTileY: 16, bottomTileY: 21 },
      { tileX: 42, topTileY: 16, bottomTileY: 21 },
      { tileX: 54, topTileY: 12, bottomTileY: 16 },
    ],
    traps: [
      { tileX: 46, tileY: 20 },
      { tileX: 72, tileY: 20 },
    ],
    envTraps: [
      { id: 's_plat_1', kind: 'moving_platform', tileX: 30, tileY: 18, rangePx: 68 },
      { id: 's_plat_2', kind: 'moving_platform', tileX: 65, tileY: 18, rangePx: 68 },
      { id: 's_blade_1', kind: 'rotating_blade', tileX: 55, tileY: 20, rangePx: 75 },
    ],
    chests: [
      { id: 's_chest_1', tileX: 15, tileY: 15, coins: 65 },
      { id: 's_chest_2', tileX: 56, tileY: 11, coins: 85 },
      { id: 's_vault_chest', tileX: 62, tileY: 32, coins: 120, rewardItemId: 'indra_vajra' },
    ],
    props: [
      { key: 'prop_hut_indigo', tileX: 10, tileY: 19 },
      { key: 'prop_campfire', tileX: 20, tileY: 20 },
      { key: 'prop_castle_window', tileX: 46, tileY: 18 },
      { key: 'prop_banner', tileX: 52, tileY: 18 },
      { key: 'prop_shrine', tileX: 40, tileY: 15, glow: true },
      { key: 'prop_pillar', tileX: 78, tileY: 19 },
      { key: 'prop_pillar', tileX: 96, tileY: 19 },
      { key: 'prop_gate_north', tileX: 100, tileY: 19 },
    ],
    npcs: [
      makeNpc('herald_indra', 'Fallen Herald Indra', 'Last Sentinel of the Sky Citadel', 'npc_elder_sheet', 9, 20, 'Noble sentinel', 'You made it to the Sky Citadel!'),
      makeNpc('windsmith_arjun', 'Windsmith Arjun', 'Artisan of the Sky Village', 'npc_vikram_sheet', 16, 20, 'Windsmith', 'Cross the sky bridges with double-jumps!'),
      makeNpc('navigator_tara', 'Navigator Tara', 'Pilot of Cloud Vessels', 'npc_nomad_sheet', 22, 20, 'Bold pilot', 'Check the upper sanctuaries before the boss.'),
      makeNpc('weaver_kriti', 'Cloud Weaver Kriti', 'Silk-Spinner of the Sky Village', 'npc_mira_sheet', 13, 15, 'Silk spinner', 'Our banners carry your courage.'),
      makeNpc('skyguard_vikas', 'Skyguard Vikas', 'Defender of the Citadel Bridge', 'npc_skyguard_sheet', 36, 20, 'Citadel guard', 'Stay sharp on the floating islands!'),
      makeNpc('bard_neel', 'Sky Bard Neel', 'Chanter of Starlight Hymns', 'npc_bard_sheet', 44, 20, 'Sky bard', 'Your legend echoes above the clouds!'),
      makeNpc('cloud_archivist_maya', 'Archivist Kavita', 'Keeper of the Sky Library', 'npc_scholar_sheet', 44, 15, 'Sky archivist', 'The Veil of Maya awaits restoration.'),
      makeNpc('exiled_scholar_om', 'Scholar Om', 'Historian of the Celestial Fall', 'npc_scholar_sheet', 52, 11, 'Historian', 'Your moral choices shape the final ending.'),
      makeNpc('shrine_keeper_uma', 'Shrine Keeper Uma', 'Guardian of the West Sanctuary', 'npc_monk_sheet', 39, 15, 'Shrine keeper', 'Receive the sanctuary blessing!'),
      makeNpc('sentinel_rudra', 'Sentinel Rudra', 'Warden of the East Sanctuary', 'npc_skyguard_sheet', 70, 20, 'Sanctuary warden', 'The Sky Guardian awaits in the Crown Arena!'),
      makeNpc('seer_kalyani', 'Seer Kalyani', 'Oracle of the Royal Citadel', 'npc_mystic_sheet', 76, 14, 'Citadel oracle', 'Step into the Crown Arena when ready.'),
    ],
    enemies: [
      { id: 's_bat_1', kind: 'bat', x: 35 * TILE_SIZE, y: 16 * TILE_SIZE, hp: 48 },
      { id: 's_wisp_1', kind: 'wisp', x: 52 * TILE_SIZE, y: 20 * TILE_SIZE, hp: 60 },
      { id: 's_caster_1', kind: 'caster', x: 56 * TILE_SIZE, y: 11 * TILE_SIZE, hp: 65 },
      { id: 's_rak_1', kind: 'rakshasa', x: 60 * TILE_SIZE, y: 20 * TILE_SIZE, hp: 75 },
      { id: 's_vault_boss', kind: 'knight_boss', x: 53 * TILE_SIZE, y: 31 * TILE_SIZE, hp: 145, isBoss: true },
      { id: 's_boss', kind: 'boss', x: 88 * TILE_SIZE, y: 20 * TILE_SIZE, hp: 180, isBoss: true },
    ],
    collectibles: [
      { kind: 'herb', tileX: 29, tileY: 18 },
      { kind: 'heart', tileX: 39, tileY: 15 },
      { kind: 'herb', tileX: 64, tileY: 18 },
      { kind: 'coin', tileX: 46, tileY: 15 },
      { kind: 'apple', tileX: 52, tileY: 11 },
      { kind: 'gem', tileX: 78, tileY: 14 },
    ],
    landmarks: [
      { id: 'lm_sky_village', name: 'Cloudspire Village', description: 'Western floating isle settlement.', tileX: 14, tileY: 20, xpReward: 25 },
      { id: 'lm_sky_library', name: 'Sky Library', description: 'Upper sky library island.', tileX: 52, tileY: 11, xpReward: 30 },
      { id: 'lm_guardian_arena', name: 'Crown of the Sky Guardian', description: 'The final arena above the clouds.', tileX: 88, tileY: 20, xpReward: 40 },
    ],
    doors: [],
    puzzles: [
      { id: 'puzzle_sky_west', name: 'West Wind Sanctuary Altar', tileX: 40, tileY: 15, skill: 'perception', dc: 13, rewardCoins: 50, rewardXp: 40 },
    ],
    portals: [
      { id: 'portal_s_vault_in', label: 'Hidden Celestial Vault', fromTileX: 48, fromTileY: 20, toTileX: 40, toTileY: 31 },
      { id: 'portal_s_vault_out', label: 'Return to Sky Plaza', fromTileX: 39, fromTileY: 32, toTileX: 47, toTileY: 19 },
    ],
  },
};
