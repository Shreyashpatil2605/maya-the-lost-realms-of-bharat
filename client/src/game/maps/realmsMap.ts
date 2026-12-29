import type {
  LandmarkConfig,
  NpcProfile,
  PortalConfig,
  PuzzleAltarConfig,
  RegionId,
  SecretDoorConfig,
} from '../../types/game';
import type { EnemySpawn } from '../entities/Enemy';
import { TILE_SIZE } from '../textures/PixelArtGenerator';

export interface RealmLevelConfig {
  regionId: RegionId;
  sceneKey: string;
  nextSceneKey: string | null;
  cols: number;
  rows: number;
  floorTile: string;
  pathTile: string;
  wallTile: string;
  voidTile?: string;
  ambientColor: number;
  playerStart: { x: number; y: number };
  exitGate: { x: number; y: number; requiresBossKill?: boolean };
  buildGrid?: () => number[][];
  props: Array<{
    key: string;
    x: number;
    y: number;
    collides: boolean;
  }>;
  traps: Array<{ x: number; y: number }>;
  npcs: NpcProfile[];
  enemies: Array<EnemySpawn & { isBoss?: boolean }>;
  collectibles: Array<{ kind: 'coin' | 'herb'; x: number; y: number }>;
  chests?: Array<{ id: string; tileX: number; tileY: number; coins: number }>;
  landmarks?: LandmarkConfig[];
  doors?: SecretDoorConfig[];
  puzzles?: PuzzleAltarConfig[];
  portals?: PortalConfig[];
}

function makeRealmNpc(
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
    x: tileX * TILE_SIZE,
    y: tileY * TILE_SIZE,
    personality,
    greeting,
  };
}

function createGrid(rows: number, cols: number, fill = 0): number[][] {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => fill));
}

function fillRect(
  grid: number[][],
  r1: number,
  r2: number,
  c1: number,
  c2: number,
  code: number,
): void {
  const rows = grid.length;
  const cols = grid[0]?.length || 0;
  for (let r = Math.max(0, r1); r <= Math.min(rows - 1, r2); r++) {
    for (let c = Math.max(0, c1); c <= Math.min(cols - 1, c2); c++) {
      grid[r][c] = code;
    }
  }
}

function addBorderWalls(grid: number[][]): void {
  const rows = grid.length;
  const cols = grid[0]?.length || 0;
  for (let c = 0; c < cols; c++) {
    grid[0][c] = 2;
    grid[rows - 1][c] = 2;
  }
  for (let r = 0; r < rows; r++) {
    grid[r][0] = 2;
    grid[r][cols - 1] = 2;
  }
}

// ---------------------------------------------------------------------------
// 2. TEMPLE OF ECHOES (88 x 72)
// 0=temple floor, 1=path, 2=wall, 3=water, 4=meditation garden grass, 5=dungeon floor
// ---------------------------------------------------------------------------
function buildTempleGrid(): number[][] {
  const rows = 72;
  const cols = 88;
  const g = createGrid(rows, cols, 0);
  addBorderWalls(g);

  // Main north-south central processional path
  fillRect(g, 2, 69, 42, 45, 1);
  // East-west courtyard avenue
  fillRect(g, 38, 41, 8, 80, 1);

  // Meditation Gardens (north-west, c=4..28, r=4..26)
  fillRect(g, 4, 26, 4, 28, 4);
  fillRect(g, 12, 18, 12, 20, 3); // Reflection pond
  fillRect(g, 27, 27, 4, 28, 2);
  g[27][16] = 1; // Garden gate

  // Ancient Library (north-east, c=60..84, r=4..26)
  fillRect(g, 4, 26, 60, 84, 7);
  fillRect(g, 27, 27, 60, 84, 2);
  g[27][72] = 1; // Library entrance
  // Locked Inner Archive room inside Library
  fillRect(g, 6, 15, 72, 82, 2);
  fillRect(g, 8, 13, 74, 80, 7);
  g[15][76] = 7; // Locked door tile

  // West & East Temple Halls
  fillRect(g, 30, 52, 6, 26, 1);
  fillRect(g, 30, 52, 62, 82, 1);

  // Forgotten Shrine (north center, c=34..54, r=4..22)
  fillRect(g, 6, 20, 36, 52, 7);

  // Underground Dungeon & Hidden Echo Chambers (isolated south-east sub-zone, c=56..85, r=55..70)
  fillRect(g, 54, 71, 55, 86, 2);
  fillRect(g, 56, 69, 57, 84, 5);
  // Secret Echo Chamber divider at c = 72
  fillRect(g, 56, 69, 72, 72, 2);
  g[62][72] = 5; // Secret Echo Doorway

  return g;
}

// ---------------------------------------------------------------------------
// 3. DESERT KINGDOM (96 x 74)
// 0=sand, 1=path, 2=wall, 3=oasis water, 4=oasis grass, 5=tomb floor, 6=market, 7=ruin
// ---------------------------------------------------------------------------
function buildDesertGrid(): number[][] {
  const rows = 74;
  const cols = 96;
  const g = createGrid(rows, cols, 0);
  addBorderWalls(g);

  // Central Royal Road
  fillRect(g, 2, 71, 46, 49, 1);
  // East-West Caravan Road
  fillRect(g, 48, 50, 10, 86, 1);

  // Oasis Settlement (south-west, c=6..30, r=44..68)
  fillRect(g, 46, 66, 8, 28, 4);
  fillRect(g, 52, 60, 14, 22, 3); // Oasis spring

  // Desert Marketplace (south-center, c=34..62, r=44..64)
  fillRect(g, 45, 61, 36, 60, 6);

  // Nomad Camps (south-east, c=66..90, r=44..68)
  fillRect(g, 52, 54, 68, 86, 1);

  // Royal Palace (north-center, c=32..64, r=4..24)
  fillRect(g, 5, 22, 34, 62, 7);
  fillRect(g, 23, 23, 34, 62, 2);
  g[23][47] = 1;
  g[23][48] = 1;

  // Ancient Pyramidal Ruins (north-west, c=6..28, r=4..26)
  fillRect(g, 6, 24, 8, 26, 7);
  fillRect(g, 10, 20, 12, 22, 2);
  fillRect(g, 12, 18, 14, 20, 7);
  g[20][17] = 7; // Locked Pyramid Gate

  // Underground Tomb & Hidden Treasure Chambers (isolated north-east sub-zone, c=68..93, r=4..26)
  fillRect(g, 3, 27, 67, 94, 2);
  fillRect(g, 5, 25, 69, 92, 5);
  fillRect(g, 5, 25, 81, 81, 2);
  g[15][81] = 5; // Secret Tomb Wall

  return g;
}

// ---------------------------------------------------------------------------
// 4. SKY CITADEL (88 x 68)
// 0=sky floor, 1=path, 2=wall, 3=sky void, 4=sanctuary grass, 7=royal floor
// ---------------------------------------------------------------------------
function buildSkyGrid(): number[][] {
  const rows = 68;
  const cols = 88;
  const g = createGrid(rows, cols, 3); // Start as sky void

  // Central Floating Island (c=28..60, r=24..54)
  fillRect(g, 24, 54, 28, 60, 0);
  fillRect(g, 24, 54, 42, 45, 1);
  fillRect(g, 36, 38, 28, 60, 1);

  // West Sky Bridge -> Sky Village Island (c=6..24, r=26..48)
  fillRect(g, 36, 38, 24, 28, 1);
  fillRect(g, 26, 48, 6, 24, 0);
  fillRect(g, 35, 39, 10, 22, 1);

  // East Sky Bridge -> Ancient Sky Library Island (c=64..82, r=26..48)
  fillRect(g, 36, 38, 60, 64, 1);
  fillRect(g, 26, 48, 64, 82, 7);
  fillRect(g, 35, 39, 66, 78, 1);

  // North-West Hidden Sanctuary Island (c=8..24, r=6..20) + Bridge
  fillRect(g, 20, 26, 14, 16, 1);
  fillRect(g, 6, 20, 8, 24, 4);

  // North-East Hidden Sanctuary Island (c=64..80, r=6..20) + Bridge
  fillRect(g, 20, 26, 72, 74, 1);
  fillRect(g, 6, 20, 64, 80, 4);

  // Royal Citadel & Guardian Arena (north, c=30..58, r=3..24)
  fillRect(g, 13, 24, 32, 56, 7);
  fillRect(g, 3, 13, 35, 53, 0);
  fillRect(g, 3, 24, 42, 45, 1);

  // Solid boundary around outer edge
  addBorderWalls(g);
  return g;
}

export const REALM_CONFIGS: Record<
  'temple_of_echoes' | 'desert_kingdom' | 'sky_citadel',
  RealmLevelConfig
> = {
  temple_of_echoes: {
    regionId: 'temple_of_echoes',
    sceneKey: 'TempleOfEchoesScene',
    nextSceneKey: 'DesertKingdomScene',
    cols: 88,
    rows: 72,
    floorTile: 'tile_temple',
    pathTile: 'tile_path',
    wallTile: 'tile_wall',
    voidTile: 'tile_water',
    ambientColor: 0x38bdf8,
    playerStart: { x: 43 * TILE_SIZE + 16, y: 65 * TILE_SIZE },
    exitGate: { x: 43 * TILE_SIZE + 16, y: 3 * TILE_SIZE },
    buildGrid: buildTempleGrid,
    props: [
      { key: 'prop_shrine', x: 24 * TILE_SIZE, y: 36 * TILE_SIZE, collides: true },
      { key: 'prop_shrine', x: 44 * TILE_SIZE, y: 12 * TILE_SIZE, collides: true },
      { key: 'prop_pillar', x: 38 * TILE_SIZE, y: 50 * TILE_SIZE, collides: true },
      { key: 'prop_pillar', x: 49 * TILE_SIZE, y: 50 * TILE_SIZE, collides: true },
      { key: 'prop_pillar', x: 38 * TILE_SIZE, y: 32 * TILE_SIZE, collides: true },
      { key: 'prop_pillar', x: 49 * TILE_SIZE, y: 32 * TILE_SIZE, collides: true },
      { key: 'prop_banyan', x: 10 * TILE_SIZE, y: 10 * TILE_SIZE, collides: true },
      { key: 'prop_banyan', x: 24 * TILE_SIZE, y: 10 * TILE_SIZE, collides: true },
      { key: 'prop_ruin_arch', x: 72 * TILE_SIZE, y: 27 * TILE_SIZE, collides: false },
      { key: 'prop_diya', x: 40 * TILE_SIZE, y: 58 * TILE_SIZE, collides: false },
      { key: 'prop_diya', x: 47 * TILE_SIZE, y: 58 * TILE_SIZE, collides: false },
      { key: 'prop_diya', x: 64 * TILE_SIZE, y: 62 * TILE_SIZE, collides: false },
    ],
    traps: [
      { x: 18 * TILE_SIZE, y: 42 * TILE_SIZE },
      { x: 70 * TILE_SIZE, y: 42 * TILE_SIZE },
      { x: 66 * TILE_SIZE, y: 64 * TILE_SIZE },
    ],
    npcs: [
      makeRealmNpc('sage_veda', 'Sage Veda', 'Guardian of the Echoing Sanctum', 'npc_elder_sheet', 41, 52, 'Wise sanctum sage', 'The Temple of Echoes remembers every truth.'),
      makeRealmNpc('merchant_kael', 'Merchant Kael', 'Relic Trader of Echoes', 'npc_merchant_sheet', 50, 44, 'Shrewd relic trader', 'Rare artifacts await trusted travelers!'),
      makeRealmNpc('archivist_nalini', 'Archivist Nalini', 'Keeper of the Ancient Library', 'npc_scholar_sheet', 68, 20, 'Methodical archivist', 'Quiet steps—the Sealed Archive Gate tests your Investigation.'),
      makeRealmNpc('monk_ashoka', 'Monk Ashoka', 'Watcher of the Meditation Garden', 'npc_monk_sheet', 16, 22, 'Calm ascetic', 'Stillness reveals what haste overlooks.'),
      makeRealmNpc('sculptor_kiran', 'Sculptor Kiran', 'Stone-Carver of the West Hall', 'npc_vikram_sheet', 16, 44, 'Proud stone-carver', 'Every pillar carries an echo of ancient Bharat.'),
      makeRealmNpc('explorer_aarav', 'Explorer Aarav', 'Dungeon Pathfinder', 'npc_nomad_sheet', 62, 62, 'Daring pathfinder', 'Inspect the eastern dungeon wall—it hides a secret chamber!'),
      makeRealmNpc('spirit_meera', 'Echo Spirit Meera', 'Whisper of the Hidden Chamber', 'npc_mystic_sheet', 78, 62, 'Ethereal spirit', 'Few mortals ever reach this hidden chamber.'),
      makeRealmNpc('oracle_divya', 'Oracle Divya', 'Seer of the Forgotten Shrine', 'npc_mira_sheet', 44, 16, 'Cryptic mystic', 'Examine the Resonant Chime Altar with lore and reverence.'),
      makeRealmNpc('warden_bhairav', 'Warden Bhairav', 'Sentries Captain of Echoes', 'npc_guard_sheet', 46, 62, 'Stern captain', 'Stay alert inside the sanctum halls!'),
      makeRealmNpc('scribe_pranav', 'Scribe Pranav', 'Scroll Restorer', 'npc_scholar_sheet', 64, 12, 'Detail-oriented scribe', 'Have you explored the Meditation Gardens across the courtyard?'),
      makeRealmNpc('caretaker_sita', 'Caretaker Sita', 'Tender of Temple Lotus', 'npc_herbalist_sheet', 11, 16, 'Kind gardener', 'Gather healing herbs before venturing into the desert.'),
    ],
    enemies: [
      { id: 't_imp_1', kind: 'imp', x: 20 * TILE_SIZE, y: 36 * TILE_SIZE, hp: 45 },
      { id: 't_wisp_1', kind: 'wisp', x: 68 * TILE_SIZE, y: 38 * TILE_SIZE, hp: 50 },
      { id: 't_rak_1', kind: 'rakshasa', x: 44 * TILE_SIZE, y: 26 * TILE_SIZE, hp: 65 },
      { id: 't_imp_2', kind: 'imp', x: 66 * TILE_SIZE, y: 66 * TILE_SIZE, hp: 45 },
    ],
    collectibles: [
      { kind: 'coin', x: 43 * TILE_SIZE, y: 48 * TILE_SIZE },
      { kind: 'herb', x: 14 * TILE_SIZE, y: 20 * TILE_SIZE },
      { kind: 'coin', x: 70 * TILE_SIZE, y: 18 * TILE_SIZE },
      { kind: 'coin', x: 22 * TILE_SIZE, y: 46 * TILE_SIZE },
      { kind: 'herb', x: 64 * TILE_SIZE, y: 58 * TILE_SIZE },
    ],
    chests: [
      { id: 'temple_garden_chest', tileX: 8, tileY: 8, coins: 35 },
      { id: 'temple_archive_chest', tileX: 77, tileY: 10, coins: 50 },
      { id: 'temple_dungeon_chest', tileX: 80, tileY: 66, coins: 65 },
    ],
    landmarks: [
      { id: 'lm_temple_courtyard', name: 'Courtyard of Resonant Bells', description: 'The heart of the Temple of Echoes.', tileX: 43, tileY: 40, xpReward: 20 },
      { id: 'lm_meditation_garden', name: 'Lotus Meditation Garden', description: 'Tranquil waters reflecting ancient mantras.', tileX: 16, tileY: 15, xpReward: 25 },
      { id: 'lm_ancient_library', name: 'Vault of Palm-Leaf Scrolls', description: 'Millennia of Bharat lore preserved in stone.', tileX: 72, tileY: 18, xpReward: 30 },
      { id: 'lm_echo_dungeon', name: 'Subterranean Echo Vault', description: 'Forgotten chambers beneath the temple floor.', tileX: 65, tileY: 62, xpReward: 35 },
    ],
    doors: [
      { id: 'door_temple_archive', name: 'Sealed Archive Gate', tileX: 76, tileY: 15, kind: 'locked_door', skill: 'investigation', dc: 13 },
      { id: 'door_echo_chamber', name: 'Secret Echo Chamber Wall', tileX: 72, tileY: 62, kind: 'secret_door', skill: 'perception', dc: 13 },
    ],
    puzzles: [
      { id: 'puzzle_temple_chimes', name: 'Resonant Chime Altar', tileX: 44, tileY: 10, skill: 'lore', dc: 13, rewardCoins: 35, rewardXp: 35 },
    ],
    portals: [
      { id: 'portal_temple_dungeon', label: 'Underground Dungeon', fromTileX: 68, fromTileY: 48, toTileX: 60, toTileY: 62 },
      { id: 'portal_dungeon_exit', label: 'Temple Courtyard Stairs', fromTileX: 59, fromTileY: 59, toTileX: 68, toTileY: 46 },
    ],
  },

  desert_kingdom: {
    regionId: 'desert_kingdom',
    sceneKey: 'DesertKingdomScene',
    nextSceneKey: 'SkyCitadelScene',
    cols: 96,
    rows: 74,
    floorTile: 'tile_sand',
    pathTile: 'tile_path',
    wallTile: 'tile_wall',
    voidTile: 'tile_water',
    ambientColor: 0xfbbf24,
    playerStart: { x: 47 * TILE_SIZE + 16, y: 67 * TILE_SIZE },
    exitGate: { x: 47 * TILE_SIZE + 16, y: 3 * TILE_SIZE },
    buildGrid: buildDesertGrid,
    props: [
      { key: 'prop_palm', x: 12 * TILE_SIZE, y: 50 * TILE_SIZE, collides: true },
      { key: 'prop_palm', x: 24 * TILE_SIZE, y: 50 * TILE_SIZE, collides: true },
      { key: 'prop_palm', x: 12 * TILE_SIZE, y: 62 * TILE_SIZE, collides: true },
      { key: 'prop_market_stall', x: 40 * TILE_SIZE, y: 48 * TILE_SIZE, collides: true },
      { key: 'prop_market_stall', x: 54 * TILE_SIZE, y: 48 * TILE_SIZE, collides: true },
      { key: 'prop_tent', x: 74 * TILE_SIZE, y: 50 * TILE_SIZE, collides: true },
      { key: 'prop_tent', x: 82 * TILE_SIZE, y: 58 * TILE_SIZE, collides: true },
      { key: 'prop_pillar', x: 42 * TILE_SIZE, y: 18 * TILE_SIZE, collides: true },
      { key: 'prop_pillar', x: 54 * TILE_SIZE, y: 18 * TILE_SIZE, collides: true },
      { key: 'prop_ruin_arch', x: 17 * TILE_SIZE, y: 22 * TILE_SIZE, collides: false },
      { key: 'prop_diya', x: 45 * TILE_SIZE, y: 26 * TILE_SIZE, collides: false },
      { key: 'prop_diya', x: 50 * TILE_SIZE, y: 26 * TILE_SIZE, collides: false },
    ],
    traps: [
      { x: 44 * TILE_SIZE, y: 34 * TILE_SIZE },
      { x: 52 * TILE_SIZE, y: 34 * TILE_SIZE },
      { x: 16 * TILE_SIZE, y: 14 * TILE_SIZE },
      { x: 75 * TILE_SIZE, y: 15 * TILE_SIZE },
    ],
    npcs: [
      makeRealmNpc('nomad_tariq', 'Nomad Tariq', 'Pathfinder of the Golden Sands', 'npc_nomad_sheet', 44, 62, 'Seasoned desert guide', 'The golden dunes test every traveler’s resolve.'),
      makeRealmNpc('mirage_zoya', 'Mirage Weaver Zoya', 'Illusionist of the Golden Dunes', 'npc_mystic_sheet', 76, 54, 'Mysterious illusionist', 'Every mirage hides a truth about the Sky Guardian.'),
      makeRealmNpc('vizier_farhan', 'Royal Vizier Farhan', 'Counselor of the Sun Palace', 'npc_royal_sheet', 48, 12, 'Dignified royal advisor', 'Welcome to the Palace of Golden Mirages.'),
      makeRealmNpc('healer_amira', 'Oasis Healer Amira', 'Keeper of the Desert Spring', 'npc_herbalist_sheet', 18, 50, 'Compassionate healer', 'Rest by the oasis spring before crossing the northern dunes.'),
      makeRealmNpc('trader_salim', 'Caravan Master Salim', 'Spice & Relic Broker', 'npc_merchant_sheet', 48, 52, 'Savvy desert broker', 'Finest wares under the desert sun!'),
      makeRealmNpc('guard_imran', 'Palace Guard Imran', 'Sentinel of the Sun Gate', 'npc_guard_sheet', 45, 25, 'Stoic palace guard', 'Rakshasa raiders prowl just south of the palace gates.'),
      makeRealmNpc('archaeologist_leela', 'Scholar Leela', 'Pyramidal Ruins Explorer', 'npc_scholar_sheet', 16, 23, 'Adventurous scholar', 'Unseal the Pyramid Gate to enter the Tomb of the Sun Kings!'),
      makeRealmNpc('scout_zaid', 'Dune Scout Zaid', 'Outrider of the Nomad Camp', 'npc_nomad_sheet', 70, 58, 'Swift tracker', 'Landmarks and stars never lie to a sharp survivor.'),
      makeRealmNpc('astrologer_nadia', 'Astrologer Nadia', 'Star-Reader of the Dunes', 'npc_mystic_sheet', 24, 58, 'Celestial scholar', 'The constellations point north toward the Sky Citadel.'),
      makeRealmNpc('blacksmith_rehan', 'Forgemaster Rehan', 'Sun-Steel Armorer', 'npc_vikram_sheet', 56, 56, 'Master armorer', 'Check your Equipment in your Inventory [I]!'),
      makeRealmNpc('storyteller_yusuf', 'Bard Yusuf', 'Singer of Caravan Tales', 'npc_bard_sheet', 40, 56, 'Lively storyteller', 'Gather round for tales of the Tomb of the Sun Kings!'),
      makeRealmNpc('waterkeeper_sana', 'Waterkeeper Sana', 'Guardian of Oasis Wells', 'npc_mira_sheet', 11, 56, 'Protective steward', 'Protect the oasis waters and the nomads will remember.'),
      makeRealmNpc('tomb_keeper_kabir', 'Tomb Keeper Kabir', 'Warden of the Buried Vault', 'npc_monk_sheet', 74, 12, 'Solemn tomb warden', 'Search the eastern tomb wall for a hidden treasure chamber.'),
      makeRealmNpc('dancer_leila', 'Dancer Leila', 'Performer of the Desert Bazaar', 'npc_bard_sheet', 50, 58, 'Graceful performer', 'The bazaar hums with stories of your journey!'),
    ],
    enemies: [
      { id: 'd_rak_1', kind: 'rakshasa', x: 34 * TILE_SIZE, y: 34 * TILE_SIZE, hp: 65 },
      { id: 'd_rak_2', kind: 'rakshasa', x: 60 * TILE_SIZE, y: 34 * TILE_SIZE, hp: 65 },
      { id: 'd_wisp_1', kind: 'wisp', x: 20 * TILE_SIZE, y: 32 * TILE_SIZE, hp: 55 },
      { id: 'd_imp_1', kind: 'imp', x: 86 * TILE_SIZE, y: 15 * TILE_SIZE, hp: 50 },
    ],
    collectibles: [
      { kind: 'coin', x: 47 * TILE_SIZE, y: 40 * TILE_SIZE },
      { kind: 'herb', x: 16 * TILE_SIZE, y: 48 * TILE_SIZE },
      { kind: 'coin', x: 48 * TILE_SIZE, y: 50 * TILE_SIZE },
      { kind: 'coin', x: 78 * TILE_SIZE, y: 52 * TILE_SIZE },
      { kind: 'herb', x: 38 * TILE_SIZE, y: 16 * TILE_SIZE },
    ],
    chests: [
      { id: 'desert_oasis_chest', tileX: 10, tileY: 64, coins: 40 },
      { id: 'desert_pyramid_chest', tileX: 17, tileY: 15, coins: 60 },
      { id: 'desert_tomb_chest', tileX: 88, tileY: 15, coins: 85 },
    ],
    landmarks: [
      { id: 'lm_desert_oasis', name: 'Emerald Palm Oasis', description: 'A life-giving spring amidst endless golden dunes.', tileX: 18, tileY: 56, xpReward: 25 },
      { id: 'lm_desert_bazaar', name: 'Sunstone Caravan Bazaar', description: 'Bustling stalls of desert traders and armorers.', tileX: 48, tileY: 54, xpReward: 20 },
      { id: 'lm_sun_palace', name: 'Palace of Golden Mirages', description: 'The royal seat of the Desert Kingdom.', tileX: 48, tileY: 14, xpReward: 30 },
      { id: 'lm_buried_tomb', name: 'Tomb of the Sun Kings', description: 'Ancient subterranean chambers beneath the pyramid.', tileX: 76, tileY: 15, xpReward: 40 },
    ],
    doors: [
      { id: 'door_pyramid_gate', name: 'Pyramid Seal Gate', tileX: 17, tileY: 20, kind: 'locked_door', skill: 'investigation', dc: 13 },
      { id: 'door_tomb_vault', name: 'Secret Treasure Chamber Wall', tileX: 81, tileY: 15, kind: 'secret_door', skill: 'perception', dc: 14 },
    ],
    puzzles: [
      { id: 'puzzle_desert_obelisk', name: 'Starlight Obelisk', tileX: 17, tileY: 12, skill: 'survival', dc: 13, rewardCoins: 45, rewardXp: 35 },
    ],
    portals: [
      { id: 'portal_pyramid_to_tomb', label: 'Underground Tomb', fromTileX: 22, fromTileY: 10, toTileX: 71, toTileY: 15 },
      { id: 'portal_tomb_to_pyramid', label: 'Pyramid Surface Exit', fromTileX: 70, fromTileY: 8, toTileX: 22, toTileY: 12 },
    ],
  },

  sky_citadel: {
    regionId: 'sky_citadel',
    sceneKey: 'SkyCitadelScene',
    nextSceneKey: null,
    cols: 88,
    rows: 68,
    floorTile: 'tile_sky',
    pathTile: 'tile_path',
    wallTile: 'tile_wall',
    voidTile: 'tile_sky_void',
    ambientColor: 0xc084fc,
    playerStart: { x: 43 * TILE_SIZE + 16, y: 50 * TILE_SIZE },
    exitGate: { x: 43 * TILE_SIZE + 16, y: 5 * TILE_SIZE, requiresBossKill: true },
    buildGrid: buildSkyGrid,
    props: [
      { key: 'prop_pillar', x: 38 * TILE_SIZE, y: 20 * TILE_SIZE, collides: true },
      { key: 'prop_pillar', x: 49 * TILE_SIZE, y: 20 * TILE_SIZE, collides: true },
      { key: 'prop_shrine', x: 16 * TILE_SIZE, y: 12 * TILE_SIZE, collides: true },
      { key: 'prop_shrine', x: 72 * TILE_SIZE, y: 12 * TILE_SIZE, collides: true },
      { key: 'prop_hut_indigo', x: 14 * TILE_SIZE, y: 31 * TILE_SIZE, collides: true },
      { key: 'prop_hut_terracotta', x: 14 * TILE_SIZE, y: 42 * TILE_SIZE, collides: true },
      { key: 'prop_diya', x: 39 * TILE_SIZE, y: 8 * TILE_SIZE, collides: false },
      { key: 'prop_diya', x: 48 * TILE_SIZE, y: 8 * TILE_SIZE, collides: false },
    ],
    traps: [
      { x: 38 * TILE_SIZE, y: 30 * TILE_SIZE },
      { x: 50 * TILE_SIZE, y: 30 * TILE_SIZE },
    ],
    npcs: [
      makeRealmNpc('herald_indra', 'Fallen Herald Indra', 'Last Sentinel of the Sky Citadel', 'npc_elder_sheet', 41, 44, 'Battle-worn sentinel', 'You reached the Sky Citadel! Shatter the curse upon the Sky Guardian.'),
      makeRealmNpc('windsmith_arjun', 'Windsmith Arjun', 'Artisan of the Sky Village', 'npc_vikram_sheet', 18, 36, 'Inventive craftsman', 'The sky bridges link Cloudspire Village to the central plaza.'),
      makeRealmNpc('navigator_tara', 'Navigator Tara', 'Pilot of Cloud Vessels', 'npc_nomad_sheet', 20, 40, 'Bold skyfarer', 'Visit both Hidden Sanctuaries before challenging the Sky Guardian!'),
      makeRealmNpc('skyguard_vikas', 'Skyguard Vikas', 'Defender of the Citadel Bridge', 'npc_skyguard_sheet', 46, 26, 'Resolute sentinel', 'Beyond the Royal Citadel awaits the Crown Arena.'),
      makeRealmNpc('cloud_archivist_maya', 'Archivist Kavita', 'Keeper of the Sky Library', 'npc_scholar_sheet', 72, 36, 'Wise curator', 'Welcome to the Celestial Athenaeum.'),
      makeRealmNpc('exiled_scholar_om', 'Scholar Om', 'Historian of the Celestial Fall', 'npc_scholar_sheet', 76, 42, 'Reflective historian', 'Your moral choices across all four realms shape the final ending.'),
      makeRealmNpc('shrine_keeper_uma', 'Shrine Keeper Uma', 'Guardian of the West Sanctuary', 'npc_monk_sheet', 16, 16, 'Devout priestess', 'Examine the West Wind Sanctuary Altar for a blessing.'),
      makeRealmNpc('weaver_kriti', 'Cloud Weaver Kriti', 'Silk-Spinner of the Sky Village', 'npc_mira_sheet', 11, 37, 'Gentle artisan', 'May our cloud-woven banners bring you courage!'),
      makeRealmNpc('sentinel_rudra', 'Sentinel Rudra', 'Warden of the East Sanctuary', 'npc_skyguard_sheet', 72, 16, 'Disciplined guardian', 'Examine the East Starlight Altar with ancient Lore.'),
      makeRealmNpc('bard_neel', 'Sky Bard Neel', 'Chanter of Starlight Hymns', 'npc_bard_sheet', 34, 38, 'Inspiring minstrel', 'Your legend has climbed all the way to the clouds!'),
      makeRealmNpc('seer_kalyani', 'Seer Kalyani', 'Oracle of the Royal Citadel', 'npc_mystic_sheet', 40, 18, 'Prophetic mystic', 'The Veil of Maya trembles before your final choice.'),
    ],
    enemies: [
      { id: 's_wisp_1', kind: 'wisp', x: 35 * TILE_SIZE, y: 28 * TILE_SIZE, hp: 60 },
      { id: 's_rak_1', kind: 'rakshasa', x: 52 * TILE_SIZE, y: 28 * TILE_SIZE, hp: 75 },
      { id: 's_boss', kind: 'boss', x: 43 * TILE_SIZE + 16, y: 9 * TILE_SIZE, hp: 180, isBoss: true },
    ],
    collectibles: [
      { kind: 'herb', x: 32 * TILE_SIZE, y: 42 * TILE_SIZE },
      { kind: 'herb', x: 56 * TILE_SIZE, y: 42 * TILE_SIZE },
      { kind: 'coin', x: 16 * TILE_SIZE, y: 36 * TILE_SIZE },
      { kind: 'coin', x: 72 * TILE_SIZE, y: 34 * TILE_SIZE },
    ],
    chests: [
      { id: 'sky_west_sanctuary_chest', tileX: 12, tileY: 10, coins: 75 },
      { id: 'sky_east_sanctuary_chest', tileX: 76, tileY: 10, coins: 75 },
      { id: 'sky_library_chest', tileX: 78, tileY: 30, coins: 60 },
    ],
    landmarks: [
      { id: 'lm_sky_plaza', name: 'Central Floating Plaza', description: 'The heart of the Sky Citadel suspended above the clouds.', tileX: 43, tileY: 37, xpReward: 25 },
      { id: 'lm_sky_village', name: 'Cloudspire Village', description: 'A serene settlement anchored to the western isle.', tileX: 15, tileY: 37, xpReward: 30 },
      { id: 'lm_sky_library', name: 'Celestial Athenaeum', description: 'Ancient sky library housing the history of Bharat.', tileX: 72, tileY: 37, xpReward: 30 },
      { id: 'lm_guardian_arena', name: 'Crown of the Sky Guardian', description: 'The final arena where the Veil of Maya is broken.', tileX: 43, tileY: 9, xpReward: 40 },
    ],
    puzzles: [
      { id: 'puzzle_sky_west', name: 'West Wind Sanctuary Altar', tileX: 16, tileY: 9, skill: 'perception', dc: 13, rewardCoins: 50, rewardXp: 40 },
      { id: 'puzzle_sky_east', name: 'East Starlight Sanctuary Altar', tileX: 72, tileY: 9, skill: 'lore', dc: 14, rewardCoins: 50, rewardXp: 40 },
    ],
  },
};
