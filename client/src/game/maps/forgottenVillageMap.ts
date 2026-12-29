import type {
  LandmarkConfig,
  NpcProfile,
  PortalConfig,
  PuzzleAltarConfig,
  SecretDoorConfig,
} from '../../types/game';
import type { EnemySpawn } from '../entities/Enemy';
import { TILE_SIZE } from '../textures/PixelArtGenerator';

export const VILLAGE_COLS = 100;
export const VILLAGE_ROWS = 76;
export const VILLAGE_WIDTH = VILLAGE_COLS * TILE_SIZE; // 3200
export const VILLAGE_HEIGHT = VILLAGE_ROWS * TILE_SIZE; // 2432

// 0 = grass, 1 = flower grass, 2 = path, 3 = water, 4 = bridge, 5 = wall,
// 6 = market stone, 7 = farm soil, 8 = cave floor, 9 = ruin floor
export type TileCode = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export const VILLAGE_TILE_KEYS: Record<number, string> = {
  0: 'tile_grass',
  1: 'tile_grass_flower',
  2: 'tile_path',
  3: 'tile_water',
  4: 'tile_bridge',
  5: 'tile_wall',
  6: 'tile_market',
  7: 'tile_farm',
  8: 'tile_cave_floor',
  9: 'tile_ruin_floor',
};

export interface VillageProp {
  key: string;
  x: number;
  y: number;
  collider?: { width: number; height: number; offsetX: number; offsetY: number };
  glow?: boolean;
}

export type VillageNpcSpawn = NpcProfile & {
  tileX: number;
  tileY: number;
};

function makeVillageNpc(
  id: string,
  name: string,
  title: string,
  spriteKey: string,
  tileX: number,
  tileY: number,
  personality: string,
  greeting: string,
): VillageNpcSpawn {
  return {
    id,
    name,
    title,
    spriteKey,
    tileX,
    tileY,
    x: tileX * TILE_SIZE,
    y: tileY * TILE_SIZE,
    personality,
    greeting,
  };
}

export interface VillageChestConfig {
  id: string;
  tileX: number;
  tileY: number;
  coins: number;
  itemId?: string;
}

export function buildVillageGroundGrid(): TileCode[][] {
  const grid: TileCode[][] = Array.from({ length: VILLAGE_ROWS }, (_, r) =>
    Array.from({ length: VILLAGE_COLS }, (_, c) => {
      if ((r * 13 + c * 7) % 11 === 0) return 1;
      return 0;
    }),
  );

  const fillRect = (
    r1: number,
    r2: number,
    c1: number,
    c2: number,
    code: TileCode,
  ) => {
    for (let r = Math.max(0, r1); r <= Math.min(VILLAGE_ROWS - 1, r2); r++) {
      for (let c = Math.max(0, c1); c <= Math.min(VILLAGE_COLS - 1, c2); c++) {
        grid[r][c] = code;
      }
    }
  };

  // Outer perimeter stone walls
  for (let c = 0; c < VILLAGE_COLS; c++) {
    grid[0][c] = 5;
    grid[1][c] = 5;
    grid[VILLAGE_ROWS - 1][c] = 5;
  }
  for (let r = 0; r < VILLAGE_ROWS; r++) {
    grid[r][0] = 5;
    grid[r][VILLAGE_COLS - 1] = 5;
  }

  // North Gate opening at c = 48..51
  grid[0][48] = 2;
  grid[0][49] = 2;
  grid[0][50] = 2;
  grid[0][51] = 2;
  grid[1][48] = 2;
  grid[1][49] = 2;
  grid[1][50] = 2;
  grid[1][51] = 2;

  // River running east-west at r = 28..30
  fillRect(28, 30, 1, VILLAGE_COLS - 2, 3);

  // Three bridges across the river
  fillRect(28, 30, 20, 22, 4); // West bridge to Ruins/Outskirts
  fillRect(28, 30, 48, 51, 4); // Central bridge to North Gate
  fillRect(28, 30, 76, 78, 4); // East bridge to Forest

  // Main North-South Road (c = 48..51, r = 2..66)
  fillRect(2, 27, 48, 51, 2);
  fillRect(31, 66, 48, 51, 2);

  // Main East-West Village Avenue (r = 45..47, c = 10..90)
  fillRect(45, 47, 10, 90, 2);

  // 1. Main Village Square (c = 42..57, r = 41..52)
  fillRect(41, 52, 42, 57, 2);

  // 2. Residential Neighbourhood (west, c = 8..34, r = 36..54)
  fillRect(38, 40, 12, 34, 2);
  fillRect(50, 52, 12, 34, 2);
  fillRect(36, 54, 21, 22, 2);

  // Sacred Lotus Pond (south-center-west, c = 32..39, r = 56..63)
  fillRect(57, 62, 33, 38, 3);
  fillRect(56, 56, 33, 38, 2);

  // 3. Large Marketplace (east, c = 62..90, r = 36..53)
  fillRect(37, 51, 64, 88, 6);
  fillRect(44, 48, 57, 64, 2);

  // 4. Farms & Fields (south-west, c = 6..30, r = 57..71)
  fillRect(58, 63, 8, 16, 7);
  fillRect(65, 70, 8, 16, 7);
  fillRect(58, 63, 20, 29, 7);
  fillRect(65, 70, 20, 29, 7);
  fillRect(56, 71, 17, 19, 2);

  // 5. Abandoned Village Outskirts & Ancient Ruins (north-west, c = 4..36, r = 4..25)
  fillRect(6, 22, 6, 34, 9);
  fillRect(22, 27, 20, 22, 2);
  // Ruin inner walls with doorway at r=14, c=18
  fillRect(10, 10, 10, 26, 5);
  fillRect(18, 18, 10, 26, 5);
  fillRect(10, 18, 10, 10, 5);
  fillRect(10, 18, 26, 26, 5);
  grid[18][18] = 9; // Locked Ruin Doorway

  // 6. Forest Exploration Area (north-east, c = 62..96, r = 4..26)
  fillRect(14, 27, 76, 78, 2);
  fillRect(14, 16, 66, 89, 2);

  // 7. Hidden Underground Cave (isolated walled sub-zone in south-east, c = 72..97, r = 56..73)
  fillRect(55, 74, 71, 98, 5); // Solid stone border
  fillRect(57, 72, 73, 96, 8); // Dark cave floor
  // Secret chamber divider at c = 86 with doorway at r = 64
  fillRect(57, 72, 86, 86, 5);
  grid[64][86] = 8; // Secret Doorway inside Cave

  return grid;
}

export const VILLAGE_PROPS: VillageProp[] = [
  // North Gate
  {
    key: 'prop_gate_north',
    x: 49 * TILE_SIZE + 16,
    y: 2 * TILE_SIZE + 12,
    collider: { width: 96, height: 34, offsetX: 0, offsetY: 6 },
  },
  // Village Square landmarks
  {
    key: 'prop_well',
    x: 49 * TILE_SIZE + 16,
    y: 46 * TILE_SIZE + 16,
    collider: { width: 32, height: 24, offsetX: 0, offsetY: 4 },
  },
  {
    key: 'prop_shrine',
    x: 44 * TILE_SIZE + 16,
    y: 41 * TILE_SIZE + 16,
    collider: { width: 52, height: 32, offsetX: 0, offsetY: 16 },
    glow: true,
  },
  // Residential Huts
  {
    key: 'prop_hut_terracotta',
    x: 14 * TILE_SIZE,
    y: 35 * TILE_SIZE,
    collider: { width: 78, height: 42, offsetX: 0, offsetY: 18 },
  },
  {
    key: 'prop_hut_indigo',
    x: 27 * TILE_SIZE,
    y: 35 * TILE_SIZE,
    collider: { width: 78, height: 42, offsetX: 0, offsetY: 18 },
  },
  {
    key: 'prop_hut_indigo',
    x: 14 * TILE_SIZE,
    y: 52 * TILE_SIZE,
    collider: { width: 78, height: 42, offsetX: 0, offsetY: 18 },
  },
  {
    key: 'prop_hut_terracotta',
    x: 27 * TILE_SIZE,
    y: 52 * TILE_SIZE,
    collider: { width: 78, height: 42, offsetX: 0, offsetY: 18 },
  },
  // Marketplace Stalls & Forge
  {
    key: 'prop_market_stall',
    x: 68 * TILE_SIZE,
    y: 39 * TILE_SIZE,
    collider: { width: 64, height: 32, offsetX: 0, offsetY: 8 },
  },
  {
    key: 'prop_market_stall',
    x: 77 * TILE_SIZE,
    y: 39 * TILE_SIZE,
    collider: { width: 64, height: 32, offsetX: 0, offsetY: 8 },
  },
  {
    key: 'prop_market_stall',
    x: 85 * TILE_SIZE,
    y: 39 * TILE_SIZE,
    collider: { width: 64, height: 32, offsetX: 0, offsetY: 8 },
  },
  {
    key: 'prop_hut_terracotta',
    x: 84 * TILE_SIZE,
    y: 49 * TILE_SIZE,
    collider: { width: 78, height: 42, offsetX: 0, offsetY: 18 },
    glow: true,
  },
  // Ancient Ruins Arches & Pillars
  {
    key: 'prop_ruin_arch',
    x: 18 * TILE_SIZE + 16,
    y: 21 * TILE_SIZE,
  },
  {
    key: 'prop_pillar',
    x: 13 * TILE_SIZE,
    y: 14 * TILE_SIZE,
    collider: { width: 26, height: 22, offsetX: 0, offsetY: 16 },
  },
  {
    key: 'prop_pillar',
    x: 23 * TILE_SIZE,
    y: 14 * TILE_SIZE,
    collider: { width: 26, height: 22, offsetX: 0, offsetY: 16 },
  },
  // Forest Banyan Trees
  {
    key: 'prop_banyan',
    x: 66 * TILE_SIZE,
    y: 10 * TILE_SIZE,
    collider: { width: 42, height: 28, offsetX: 0, offsetY: 20 },
  },
  {
    key: 'prop_banyan',
    x: 74 * TILE_SIZE,
    y: 8 * TILE_SIZE,
    collider: { width: 42, height: 28, offsetX: 0, offsetY: 20 },
  },
  {
    key: 'prop_banyan',
    x: 84 * TILE_SIZE,
    y: 9 * TILE_SIZE,
    collider: { width: 42, height: 28, offsetX: 0, offsetY: 20 },
  },
  {
    key: 'prop_banyan',
    x: 91 * TILE_SIZE,
    y: 18 * TILE_SIZE,
    collider: { width: 42, height: 28, offsetX: 0, offsetY: 20 },
  },
  {
    key: 'prop_banyan',
    x: 68 * TILE_SIZE,
    y: 22 * TILE_SIZE,
    collider: { width: 42, height: 28, offsetX: 0, offsetY: 20 },
  },
  {
    key: 'prop_banyan',
    x: 38 * TILE_SIZE,
    y: 35 * TILE_SIZE,
    collider: { width: 42, height: 28, offsetX: 0, offsetY: 20 },
  },
  // Diyas (glowing torches)
  { key: 'prop_diya', x: 46 * TILE_SIZE, y: 44 * TILE_SIZE, glow: true },
  { key: 'prop_diya', x: 53 * TILE_SIZE, y: 44 * TILE_SIZE, glow: true },
  { key: 'prop_diya', x: 47 * TILE_SIZE, y: 6 * TILE_SIZE, glow: true },
  { key: 'prop_diya', x: 52 * TILE_SIZE, y: 6 * TILE_SIZE, glow: true },
  { key: 'prop_diya', x: 75 * TILE_SIZE, y: 62 * TILE_SIZE, glow: true },
  { key: 'prop_diya', x: 83 * TILE_SIZE, y: 62 * TILE_SIZE, glow: true },
  // Farm crops
  { key: 'prop_crop', x: 10 * TILE_SIZE, y: 60 * TILE_SIZE },
  { key: 'prop_crop', x: 13 * TILE_SIZE, y: 60 * TILE_SIZE },
  { key: 'prop_crop', x: 10 * TILE_SIZE, y: 67 * TILE_SIZE },
  { key: 'prop_crop', x: 23 * TILE_SIZE, y: 60 * TILE_SIZE },
  { key: 'prop_crop', x: 26 * TILE_SIZE, y: 67 * TILE_SIZE },
];

export const VILLAGE_NPCS: VillageNpcSpawn[] = [
  makeVillageNpc('elder_aranya', 'Elder Aranya', 'Keeper of Village Lore', 'npc_elder_sheet', 50, 43, 'Wise village elder', 'Welcome back to the village square, young traveler.'),
  makeVillageNpc('kavi_mira', 'Kavi Mira', 'Poet of the Lotus Pond', 'npc_mira_sheet', 35, 55, 'Gentle poet and herbalist', 'The lotus pond whispers ancient verses today.'),
  makeVillageNpc('lohar_vikram', 'Lohar Vikram', 'Master Blacksmith', 'npc_vikram_sheet', 81, 49, 'Gruff master smith', 'Steel and courage—both are tempered in fire!'),
  makeVillageNpc('jyotishi_tara', 'Jyotishi Tara', 'Village Astrologer', 'npc_mystic_sheet', 43, 44, 'Mystic star-gazer', 'The stars align over the Forgotten Village.'),
  makeVillageNpc('farmer_hari', 'Farmer Hari', 'Tiller of Golden Fields', 'npc_farmer_sheet', 18, 62, 'Warm-hearted farmer', 'The south-west fields are thriving this season!'),
  makeVillageNpc('herbalist_tulsi', 'Herbalist Tulsi', 'Healer of the West Quarter', 'npc_herbalist_sheet', 22, 42, 'Gentle village healer', 'Gather healing herbs before venturing north.'),
  makeVillageNpc('guard_rana', 'Guard Rana', 'Watchman of the North Bridge', 'npc_guard_sheet', 47, 32, 'Vigilant bridge sentry', 'Keep your weapon ready across the northern bridge.'),
  makeVillageNpc('merchant_devika', 'Merchant Devika', 'Silk & Spice Trader', 'npc_merchant_sheet', 70, 43, 'Shrewd bazaar trader', 'Welcome to the Saffron Bazaar!'),
  makeVillageNpc('bard_rohan', 'Bard Rohan', 'Travelling Balladeer', 'npc_bard_sheet', 54, 49, 'Cheerful storyteller', 'A new verse enters the square!'),
  makeVillageNpc('woodcutter_bhim', 'Woodcutter Bhim', 'Banyan Grove Forester', 'npc_farmer_sheet', 73, 16, 'Sturdy forester', 'Beware the cave mouth hidden behind the banyans.'),
  makeVillageNpc('hermit_ananya', 'Hermit Ananya', 'Sage of the Whispering Woods', 'npc_monk_sheet', 85, 14, 'Serene forest mystic', 'Listen to the leaves; they know every secret.'),
  makeVillageNpc('historian_dev', 'Historian Dev', 'Chronicler of Ancient Ruins', 'npc_scholar_sheet', 18, 20, 'Eager archaeologist', 'These Sunken Sun Ruins predate our village!'),
  makeVillageNpc('scout_kavya', 'Scout Kavya', 'Outskirts Pathfinder', 'npc_nomad_sheet', 29, 19, 'Nimble ranger', 'Use your minimap to chart every ruin corner.'),
  makeVillageNpc('scholar_raghav', 'Scholar Raghav', 'Subterranean Relic Seeker', 'npc_scholar_sheet', 78, 64, 'Curious cave scholar', 'Inspect the eastern cavern wall—there is a vault behind it!'),
];

export const VILLAGE_CHESTS: VillageChestConfig[] = [
  { id: 'village_farm_chest', tileX: 8, tileY: 70, coins: 20, itemId: 'healing_herb' },
  { id: 'village_forest_chest', tileX: 92, tileY: 8, coins: 35, itemId: 'bronze_tulwar' },
  { id: 'village_ruin_chest', tileX: 18, tileY: 13, coins: 45, itemId: 'sunstone_amulet' },
  { id: 'village_cave_chest', tileX: 92, tileY: 64, coins: 60, itemId: 'healing_herb' },
];

export const VILLAGE_LANDMARKS: LandmarkConfig[] = [
  {
    id: 'lm_village_square',
    name: 'Heart of Forgotten Village',
    description: 'The ancient well and sacred shrine at the village center.',
    tileX: 49,
    tileY: 45,
    xpReward: 15,
  },
  {
    id: 'lm_village_market',
    name: 'Saffron Bazaar',
    description: 'A bustling crossroads market of spices, silks, and forged steel.',
    tileX: 76,
    tileY: 42,
    xpReward: 20,
  },
  {
    id: 'lm_village_ruins',
    name: 'Sunken Sun Ruins',
    description: 'Crumbling stone arches predating the Forgotten Village.',
    tileX: 18,
    tileY: 15,
    xpReward: 30,
  },
  {
    id: 'lm_whispering_forest',
    name: 'Banyan Whispering Grove',
    description: 'Dense ancient banyans humming with forgotten mantras.',
    tileX: 83,
    tileY: 14,
    xpReward: 25,
  },
  {
    id: 'lm_hidden_cave',
    name: 'Cavern of Glowing Roots',
    description: 'A subterranean sanctuary beneath the eastern forest.',
    tileX: 79,
    tileY: 64,
    xpReward: 35,
  },
];

export const VILLAGE_DOORS: SecretDoorConfig[] = [
  {
    id: 'door_village_ruin_sanctum',
    name: 'Sealed Ruin Sanctum Door',
    tileX: 18,
    tileY: 18,
    kind: 'locked_door',
    skill: 'investigation',
    dc: 12,
  },
  {
    id: 'door_cave_secret_vault',
    name: 'Hidden Cave Vault Wall',
    tileX: 86,
    tileY: 64,
    kind: 'secret_door',
    skill: 'perception',
    dc: 13,
  },
];

export const VILLAGE_PUZZLES: PuzzleAltarConfig[] = [
  {
    id: 'puzzle_ruin_sundial',
    name: 'Ancient Sun Dial Altar',
    tileX: 14,
    tileY: 14,
    skill: 'lore',
    dc: 12,
    rewardCoins: 25,
    rewardXp: 30,
  },
];

export const VILLAGE_PORTALS: PortalConfig[] = [
  {
    id: 'portal_forest_to_cave',
    label: 'Hidden Underground Cave',
    fromTileX: 88,
    fromTileY: 20,
    toTileX: 75,
    toTileY: 64,
  },
  {
    id: 'portal_cave_to_forest',
    label: 'Forest Surface Exit',
    fromTileX: 74,
    fromTileY: 60,
    toTileX: 86,
    toTileY: 21,
  },
];

export const VILLAGE_COLLECTIBLES: Array<{
  kind: 'coin' | 'herb';
  x: number;
  y: number;
}> = [
  { kind: 'coin', x: 50 * TILE_SIZE, y: 40 * TILE_SIZE },
  { kind: 'coin', x: 50 * TILE_SIZE, y: 34 * TILE_SIZE },
  { kind: 'coin', x: 60 * TILE_SIZE, y: 46 * TILE_SIZE },
  { kind: 'herb', x: 24 * TILE_SIZE, y: 44 * TILE_SIZE },
  { kind: 'herb', x: 14 * TILE_SIZE, y: 63 * TILE_SIZE },
  { kind: 'coin', x: 74 * TILE_SIZE, y: 45 * TILE_SIZE },
  { kind: 'coin', x: 80 * TILE_SIZE, y: 12 * TILE_SIZE },
  { kind: 'herb', x: 88 * TILE_SIZE, y: 10 * TILE_SIZE },
  { kind: 'coin', x: 22 * TILE_SIZE, y: 12 * TILE_SIZE },
  { kind: 'coin', x: 80 * TILE_SIZE, y: 60 * TILE_SIZE },
];

export const VILLAGE_ENEMIES: EnemySpawn[] = [
  { id: 'v_imp_1', kind: 'imp', x: 70 * TILE_SIZE, y: 12 * TILE_SIZE, hp: 35 },
  { id: 'v_wisp_1', kind: 'wisp', x: 82 * TILE_SIZE, y: 18 * TILE_SIZE, hp: 40 },
  { id: 'v_imp_2', kind: 'imp', x: 26 * TILE_SIZE, y: 12 * TILE_SIZE, hp: 35 },
  { id: 'v_wisp_2', kind: 'wisp', x: 14 * TILE_SIZE, y: 15 * TILE_SIZE, hp: 40 },
  { id: 'v_rakshasa_1', kind: 'rakshasa', x: 82 * TILE_SIZE, y: 68 * TILE_SIZE, hp: 55 },
];

