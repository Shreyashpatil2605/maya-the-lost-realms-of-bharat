import Phaser from 'phaser';

export const TILE_SIZE = 32;

function createCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/**
 * Adds a crisp 1px dark pixel-art outline around opaque pixels (alpha >= 200)
 * so sprites pop cleanly against any background, while ignoring soft ground shadows.
 */
function applyPixelOutline(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  r = 12,
  g = 15,
  b = 28,
): void {
  const img = ctx.getImageData(0, 0, width, height);
  const data = img.data;
  const copy = new Uint8ClampedArray(data);
  const isSolid = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= width || y >= height) return false;
    return copy[(y * width + x) * 4 + 3] >= 200;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      if (copy[idx + 3] < 80) {
        if (
          isSolid(x - 1, y) ||
          isSolid(x + 1, y) ||
          isSolid(x, y - 1) ||
          isSolid(x, y + 1)
        ) {
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 245;
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function generateVillageTextures(scene: Phaser.Scene): void {
  // 1. Grass tile
  createCanvasTexture(scene, 'tile_grass', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#4d8c4a');
    px(ctx, 2, 4, 2, 2, '#5da358');
    px(ctx, 14, 10, 2, 2, '#3f763c');
    px(ctx, 24, 6, 2, 2, '#5da358');
    px(ctx, 8, 22, 2, 2, '#5da358');
    px(ctx, 20, 24, 2, 2, '#3f763c');
    px(ctx, 27, 18, 2, 2, '#5da358');
  });

  // 2. Flower grass tile (marigold & jasmine)
  createCanvasTexture(scene, 'tile_grass_flower', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#4d8c4a');
    px(ctx, 5, 6, 4, 4, '#f59e0b');
    px(ctx, 6, 7, 2, 2, '#fef08a');
    px(ctx, 20, 18, 4, 4, '#fb923c');
    px(ctx, 21, 19, 2, 2, '#fef08a');
    px(ctx, 12, 24, 3, 3, '#f8fafc');
    px(ctx, 13, 25, 1, 1, '#facc15');
  });

  // 3. Sandstone cobblestone path
  createCanvasTexture(scene, 'tile_path', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#c89d66');
    px(ctx, 2, 2, 12, 8, '#d9b17a');
    px(ctx, 16, 2, 14, 8, '#cfa36b');
    px(ctx, 2, 12, 16, 8, '#cfa36b');
    px(ctx, 20, 12, 10, 8, '#d9b17a');
    px(ctx, 2, 22, 10, 8, '#d9b17a');
    px(ctx, 14, 22, 16, 8, '#cfa36b');
    // Subtle stone cracks
    px(ctx, 0, 10, 32, 2, '#a67c4b');
    px(ctx, 0, 20, 32, 2, '#a67c4b');
    px(ctx, 14, 0, 2, 10, '#a67c4b');
    px(ctx, 18, 10, 2, 10, '#a67c4b');
    px(ctx, 12, 20, 2, 12, '#a67c4b');
  });

  // 4. Sacred pond water
  createCanvasTexture(scene, 'tile_water', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#1d6fa5');
    px(ctx, 4, 6, 8, 2, '#38bdf8');
    px(ctx, 18, 14, 10, 2, '#38bdf8');
    px(ctx, 6, 24, 9, 2, '#60a5fa');
    px(ctx, 22, 4, 4, 2, '#7dd3fc');
  });

  // 5. Wooden bridge
  createCanvasTexture(scene, 'tile_bridge', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#1d6fa5');
    px(ctx, 0, 2, 32, 28, '#78350f');
    for (let x = 2; x < 32; x += 6) {
      px(ctx, x, 4, 4, 24, '#92400e');
    }
    px(ctx, 0, 2, 32, 3, '#451a03');
    px(ctx, 0, 27, 32, 3, '#451a03');
  });

  // 6. Ancient stone boundary wall
  createCanvasTexture(scene, 'tile_wall', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#6b5b4b');
    px(ctx, 2, 2, 28, 12, '#8c7a67');
    px(ctx, 2, 16, 13, 14, '#7d6b59');
    px(ctx, 17, 16, 13, 14, '#8c7a67');
    px(ctx, 0, 0, 32, 2, '#a89682');
    px(ctx, 0, 28, 32, 4, '#4a3d31');
  });

  // 7. Terracotta village hut (96x96)
  createCanvasTexture(scene, 'prop_hut_terracotta', 96, 96, (ctx) => {
    // Shadow
    px(ctx, 6, 84, 84, 10, 'rgba(0,0,0,0.28)');
    // Ochre mud walls
    px(ctx, 10, 44, 76, 44, '#e6b87d');
    px(ctx, 10, 78, 76, 10, '#c28d53');
    // Terracotta pitched roof
    px(ctx, 4, 20, 88, 28, '#b4432a');
    px(ctx, 8, 12, 80, 12, '#c84f34');
    px(ctx, 16, 6, 64, 8, '#d95d40');
    // Roof ridge trim
    px(ctx, 16, 6, 64, 3, '#f59e0b');
    // Roof tile stripes
    for (let x = 8; x < 88; x += 8) {
      px(ctx, x, 22, 2, 24, '#8f301b');
    }
    // Carved wooden door
    px(ctx, 38, 56, 20, 32, '#5c2d16');
    px(ctx, 40, 58, 16, 30, '#7c3f20');
    px(ctx, 52, 72, 2, 3, '#fbbf24');
    // Warm lit windows
    px(ctx, 18, 56, 12, 12, '#451a03');
    px(ctx, 20, 58, 8, 8, '#fde047');
    px(ctx, 66, 56, 12, 12, '#451a03');
    px(ctx, 68, 58, 8, 8, '#fde047');
  });

  // 8. Indigo thatched cottage (96x96)
  createCanvasTexture(scene, 'prop_hut_indigo', 96, 96, (ctx) => {
    px(ctx, 6, 84, 84, 10, 'rgba(0,0,0,0.28)');
    // Indigo/cream walls
    px(ctx, 12, 46, 72, 42, '#dbeafe');
    px(ctx, 12, 76, 72, 12, '#3b82f6');
    // Golden thatched roof
    px(ctx, 4, 22, 88, 26, '#ca8a04');
    px(ctx, 10, 12, 76, 12, '#eab308');
    px(ctx, 18, 6, 60, 8, '#facc15');
    for (let x = 8; x < 88; x += 6) {
      px(ctx, x, 24, 2, 22, '#a16207');
    }
    // Door
    px(ctx, 38, 58, 20, 30, '#451a03');
    px(ctx, 40, 60, 16, 28, '#78350f');
    px(ctx, 51, 73, 2, 2, '#facc15');
    // Window
    px(ctx, 18, 58, 12, 10, '#1e3a8a');
    px(ctx, 20, 60, 8, 6, '#fde68a');
    px(ctx, 66, 58, 12, 10, '#1e3a8a');
    px(ctx, 68, 60, 8, 6, '#fde68a');
  });

  // 9. Banyan / Mango Tree (64x80)
  createCanvasTexture(scene, 'prop_banyan', 64, 80, (ctx) => {
    px(ctx, 12, 66, 40, 10, 'rgba(0,0,0,0.25)');
    // Trunk & roots
    px(ctx, 24, 44, 16, 28, '#5c3a21');
    px(ctx, 18, 54, 6, 16, '#4a2e19');
    px(ctx, 40, 54, 6, 16, '#4a2e19');
    // Canopy layers
    px(ctx, 6, 18, 52, 32, '#166534');
    px(ctx, 10, 10, 44, 28, '#15803d');
    px(ctx, 16, 4, 32, 22, '#22c55e');
    // Highlights
    px(ctx, 20, 8, 10, 6, '#4ade80');
    px(ctx, 36, 14, 8, 6, '#4ade80');
  });

  // 10. Village Shrine (64x72)
  createCanvasTexture(scene, 'prop_shrine', 64, 72, (ctx) => {
    px(ctx, 8, 60, 48, 8, 'rgba(0,0,0,0.28)');
    // Stone base
    px(ctx, 10, 48, 44, 16, '#9ca3af');
    px(ctx, 14, 30, 36, 20, '#d1d5db');
    // Shikhara spire
    px(ctx, 18, 18, 28, 14, '#e5e7eb');
    px(ctx, 24, 8, 16, 12, '#f59e0b');
    px(ctx, 30, 2, 4, 8, '#fbbf24');
    // Saffron flag
    px(ctx, 34, 2, 10, 5, '#ea580c');
    // Inner sanctum glow
    px(ctx, 24, 38, 16, 20, '#1f2937');
    px(ctx, 28, 44, 8, 10, '#f97316');
    px(ctx, 30, 46, 4, 4, '#fef08a');
  });

  // 11. Diya Lamp Post (24x40)
  createCanvasTexture(scene, 'prop_diya', 24, 40, (ctx) => {
    px(ctx, 6, 34, 12, 4, 'rgba(0,0,0,0.25)');
    px(ctx, 9, 14, 6, 22, '#78350f');
    px(ctx, 6, 12, 12, 4, '#d97706');
    px(ctx, 8, 6, 8, 6, '#f97316');
    px(ctx, 10, 7, 4, 4, '#fef08a');
  });

  // 12. Ancient North Gate (96x64)
  createCanvasTexture(scene, 'prop_gate_north', 96, 64, (ctx) => {
    px(ctx, 4, 6, 22, 54, '#78716c');
    px(ctx, 70, 6, 22, 54, '#78716c');
    px(ctx, 0, 0, 96, 14, '#57534e');
    px(ctx, 8, 4, 80, 6, '#a8a29e');
    // Mystic sealed barrier
    px(ctx, 26, 14, 44, 46, 'rgba(56, 189, 248, 0.35)');
    px(ctx, 42, 28, 12, 14, '#f59e0b');
    px(ctx, 45, 31, 6, 8, '#fef08a');
  });

  // 13. Stone Well (40x40)
  createCanvasTexture(scene, 'prop_well', 40, 40, (ctx) => {
    px(ctx, 4, 30, 32, 8, 'rgba(0,0,0,0.25)');
    px(ctx, 6, 16, 28, 18, '#9ca3af');
    px(ctx, 10, 18, 20, 8, '#0284c7');
    px(ctx, 8, 4, 4, 16, '#78350f');
    px(ctx, 28, 4, 4, 16, '#78350f');
    px(ctx, 4, 2, 32, 5, '#b45309');
  });

  // 14. Player sprite sheet (32x40 * 12 frames = 384x40)
  // Order: down(0,1,2), up(3,4,5), left(6,7,8), right(9,10,11)
  generateCharacterSheet(scene, 'player_sheet', {
    skin: '#e0a96d',
    hair: '#1e1b4b',
    headband: '#ea580c',
    tunic: '#f97316',
    tunicTrim: '#fef08a',
    pants: '#1e3a8a',
  });

  // 15. Elder Aranya NPC sprite sheet (32x40 * 2 frames = 64x40)
  generateElderSheet(scene, 'npc_elder_sheet');

  // 16. Kavi Mira & Lohar Vikram NPC sprite sheets
  generateVillagerNpcSheet(scene, 'npc_mira_sheet', {
    skin: '#d99b66',
    hair: '#1e1b4b',
    robe: '#9333ea',
    shawl: '#f59e0b',
    accent: '#fde047',
  });

  generateVillagerNpcSheet(scene, 'npc_vikram_sheet', {
    skin: '#c68642',
    hair: '#292524',
    robe: '#7c2d12',
    shawl: '#475569',
    accent: '#f97316',
  });

  // 17. Shadow Imp enemy sprite sheet (32x32 * 2 frames)
  generateEnemySheet(scene, 'enemy_imp_sheet');

  // 18. Golden Mudra Coin (16x16)
  createCanvasTexture(scene, 'item_coin', 16, 16, (ctx) => {
    px(ctx, 4, 2, 8, 12, '#f59e0b');
    px(ctx, 2, 4, 12, 8, '#f59e0b');
    px(ctx, 4, 4, 8, 8, '#fde047');
    px(ctx, 7, 5, 2, 6, '#b45309');
  });

  // 19. Healing Herb (18x18)
  createCanvasTexture(scene, 'item_herb', 18, 18, (ctx) => {
    px(ctx, 7, 11, 4, 5, '#15803d');
    px(ctx, 3, 6, 6, 6, '#22c55e');
    px(ctx, 9, 6, 6, 6, '#4ade80');
    px(ctx, 6, 3, 6, 5, '#86efac');
  });

  // 20. Sweeping Crescent Melee Slash arc (64x64)
  createCanvasTexture(scene, 'fx_slash', 64, 64, (ctx) => {
    px(ctx, 14, 4, 24, 5, '#ffffff');
    px(ctx, 34, 8, 16, 8, '#ffffff');
    px(ctx, 44, 15, 12, 30, '#f8fafc');
    px(ctx, 34, 44, 16, 8, '#e2e8f0');
    px(ctx, 14, 51, 22, 6, '#cbd5e1');
    px(ctx, 8, 10, 14, 4, 'rgba(255,255,255,0.65)');
    px(ctx, 32, 16, 10, 30, '#bae6fd');
    px(ctx, 10, 48, 14, 4, 'rgba(226,232,240,0.6)');
  });

  // 21. Allied Village Archer (32x40)
  createCanvasTexture(scene, 'unit_archer', 32, 40, (ctx) => {
    px(ctx, 8, 34, 16, 4, 'rgba(0,0,0,0.3)');
    px(ctx, 10, 26, 5, 8, '#334155');
    px(ctx, 17, 26, 5, 8, '#334155');
    px(ctx, 8, 16, 16, 12, '#0f766e');
    px(ctx, 14, 16, 4, 12, '#fde047');
    px(ctx, 9, 4, 14, 12, '#e0a96d');
    px(ctx, 8, 2, 16, 5, '#94a3b8');
    px(ctx, 12, 10, 2, 2, '#0f172a');
    px(ctx, 18, 10, 2, 2, '#0f172a');
    // Bow
    px(ctx, 25, 10, 3, 18, '#78350f');
    px(ctx, 24, 12, 1, 14, '#e2e8f0');
  });

  // 22. Agni Wyrm Dragon Boss (64x56)
  createCanvasTexture(scene, 'boss_wyrm', 64, 56, (ctx) => {
    px(ctx, 12, 48, 40, 6, 'rgba(0,0,0,0.35)');
    // Wings
    px(ctx, 4, 10, 18, 16, '#991b1b');
    px(ctx, 8, 14, 12, 10, '#dc2626');
    px(ctx, 42, 10, 18, 16, '#991b1b');
    px(ctx, 44, 14, 12, 10, '#dc2626');
    // Tail & body
    px(ctx, 20, 20, 24, 24, '#b91c1c');
    px(ctx, 24, 24, 16, 18, '#f59e0b');
    // Head & horns
    px(ctx, 22, 6, 20, 16, '#dc2626');
    px(ctx, 20, 2, 4, 6, '#fde047');
    px(ctx, 40, 2, 4, 6, '#fde047');
    // Glowing eyes
    px(ctx, 26, 12, 4, 3, '#fef08a');
    px(ctx, 34, 12, 4, 3, '#fef08a');
  });

  // 23. Teardrop Fireball with Ember Trail (28x20)
  createCanvasTexture(scene, 'fx_fire', 28, 20, (ctx) => {
    px(ctx, 2, 8, 3, 3, '#ef4444');
    px(ctx, 6, 6, 4, 2, '#f97316');
    px(ctx, 5, 12, 3, 2, '#ef4444');
    px(ctx, 10, 4, 14, 12, '#dc2626');
    px(ctx, 12, 5, 13, 10, '#f97316');
    px(ctx, 15, 6, 10, 8, '#facc15');
    px(ctx, 19, 8, 5, 4, '#fef9c3');
  });

  // 24. Temple of Echoes floor & pillar
  createCanvasTexture(scene, 'tile_temple', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#4338ca');
    px(ctx, 2, 2, 28, 28, '#4f46e5');
    px(ctx, 0, 0, 32, 2, '#818cf8');
    px(ctx, 14, 14, 4, 4, '#a5b4fc');
  });

  createCanvasTexture(scene, 'prop_pillar', 40, 64, (ctx) => {
    px(ctx, 6, 54, 28, 8, 'rgba(0,0,0,0.35)');
    px(ctx, 8, 48, 24, 10, '#64748b');
    px(ctx, 11, 12, 18, 38, '#94a3b8');
    px(ctx, 8, 4, 24, 10, '#cbd5e1');
    px(ctx, 16, 20, 8, 8, '#38bdf8');
  });

  // 25. Desert Kingdom sand & palm
  createCanvasTexture(scene, 'tile_sand', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#d97706');
    px(ctx, 4, 8, 8, 2, '#f59e0b');
    px(ctx, 18, 22, 10, 2, '#b45309');
    px(ctx, 22, 6, 4, 2, '#fbbf24');
  });

  createCanvasTexture(scene, 'prop_palm', 56, 72, (ctx) => {
    px(ctx, 14, 60, 28, 8, 'rgba(0,0,0,0.28)');
    px(ctx, 24, 28, 8, 36, '#78350f');
    px(ctx, 8, 14, 18, 8, '#15803d');
    px(ctx, 30, 14, 18, 8, '#16a34a');
    px(ctx, 16, 6, 24, 10, '#22c55e');
  });

  createCanvasTexture(scene, 'prop_spike_trap', 32, 32, (ctx) => {
    px(ctx, 2, 2, 28, 28, '#78350f');
    px(ctx, 6, 6, 4, 6, '#e2e8f0');
    px(ctx, 20, 6, 4, 6, '#e2e8f0');
    px(ctx, 6, 18, 4, 6, '#e2e8f0');
    px(ctx, 20, 18, 4, 6, '#e2e8f0');
  });

  // 26. Sky Citadel cloud-marble floor & void
  createCanvasTexture(scene, 'tile_sky', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#e0f2fe');
    px(ctx, 2, 2, 28, 28, '#f0f9ff');
    px(ctx, 0, 30, 32, 2, '#bae6fd');
    px(ctx, 14, 14, 4, 4, '#fbbf24');
  });

  createCanvasTexture(scene, 'tile_sky_void', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#0f172a');
    px(ctx, 8, 10, 2, 2, '#bae6fd');
    px(ctx, 24, 22, 2, 2, '#fde047');
  });

  // 27. Sky Guardian Boss (56x56)
  createCanvasTexture(scene, 'boss_sky_guardian', 56, 56, (ctx) => {
    px(ctx, 10, 48, 36, 6, 'rgba(0,0,0,0.35)');
    px(ctx, 14, 18, 28, 28, '#4c1d95');
    px(ctx, 18, 22, 20, 18, '#fbbf24');
    px(ctx, 18, 4, 20, 16, '#6d28d9');
    px(ctx, 14, 0, 6, 8, '#fde047');
    px(ctx, 36, 0, 6, 8, '#fde047');
    px(ctx, 22, 10, 4, 3, '#38bdf8');
    px(ctx, 30, 10, 4, 3, '#38bdf8');
  });

  // 28. Maya Wisp creature (28x28)
  createCanvasTexture(scene, 'enemy_wisp', 28, 28, (ctx) => {
    px(ctx, 6, 22, 16, 4, 'rgba(0,0,0,0.25)');
    px(ctx, 8, 4, 12, 16, '#0284c7');
    px(ctx, 6, 8, 16, 10, '#38bdf8');
    px(ctx, 10, 10, 3, 3, '#fef08a');
    px(ctx, 16, 10, 3, 3, '#fef08a');
  });

  // 29. Stone Rakshasa brute (40x44)
  createCanvasTexture(scene, 'enemy_rakshasa', 40, 44, (ctx) => {
    px(ctx, 6, 38, 28, 5, 'rgba(0,0,0,0.35)');
    px(ctx, 8, 14, 24, 24, '#7f1d1d');
    px(ctx, 12, 18, 16, 14, '#991b1b');
    px(ctx, 10, 4, 20, 12, '#b91c1c');
    px(ctx, 8, 2, 4, 5, '#fef08a');
    px(ctx, 28, 2, 4, 5, '#fef08a');
    px(ctx, 14, 8, 4, 3, '#fde047');
    px(ctx, 22, 8, 4, 3, '#fde047');
  });

  // 30. Treasure Chest (28x24)
  createCanvasTexture(scene, 'prop_chest', 28, 24, (ctx) => {
    px(ctx, 2, 18, 24, 5, 'rgba(0,0,0,0.3)');
    px(ctx, 3, 5, 22, 15, '#78350f');
    px(ctx, 3, 5, 22, 4, '#b45309');
    px(ctx, 3, 10, 22, 2, '#fbbf24');
    px(ctx, 12, 9, 4, 5, '#fde047');
  });

  // 31. Mystic & Nomad NPCs
  generateVillagerNpcSheet(scene, 'npc_mystic_sheet', {
    skin: '#e0a96d',
    hair: '#312e81',
    robe: '#0e7490',
    shawl: '#fde047',
    accent: '#38bdf8',
  });

  // 32. Expanded World Tiles
  createCanvasTexture(scene, 'tile_farm', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#5c4028');
    for (let y = 2; y < 32; y += 6) {
      px(ctx, 0, y, 32, 2, '#3e2918');
      px(ctx, 4, y - 1, 4, 2, '#65a30d');
      px(ctx, 18, y - 1, 4, 2, '#84cc16');
    }
  });

  createCanvasTexture(scene, 'tile_cave_floor', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#1f2937');
    px(ctx, 3, 5, 6, 4, '#374151');
    px(ctx, 19, 17, 7, 5, '#111827');
    px(ctx, 10, 24, 4, 3, '#4b5563');
  });

  createCanvasTexture(scene, 'tile_ruin_floor', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#6b7280');
    px(ctx, 0, 15, 32, 2, '#4b5563');
    px(ctx, 15, 0, 2, 16, '#4b5563');
    px(ctx, 4, 4, 5, 3, '#4d7c0f');
    px(ctx, 22, 22, 6, 4, '#3f6212');
  });

  createCanvasTexture(scene, 'tile_market', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#d6b484');
    px(ctx, 2, 2, 12, 12, '#c59d67');
    px(ctx, 18, 18, 12, 12, '#e2c59a');
    px(ctx, 0, 30, 32, 2, '#b08652');
  });

  // 33. Expanded Exploration Props
  createCanvasTexture(scene, 'prop_market_stall', 72, 56, (ctx) => {
    px(ctx, 4, 44, 64, 8, 'rgba(0,0,0,0.25)');
    px(ctx, 8, 22, 6, 26, '#78350f');
    px(ctx, 58, 22, 6, 26, '#78350f');
    px(ctx, 6, 32, 60, 14, '#b45309');
    px(ctx, 4, 6, 64, 16, '#dc2626');
    px(ctx, 14, 6, 10, 16, '#fde047');
    px(ctx, 34, 6, 10, 16, '#fde047');
    px(ctx, 54, 6, 10, 16, '#fde047');
  });

  createCanvasTexture(scene, 'prop_cave_entrance', 64, 56, (ctx) => {
    px(ctx, 4, 12, 56, 42, '#4b5563');
    px(ctx, 10, 6, 44, 14, '#6b7280');
    px(ctx, 18, 20, 28, 34, '#090d16');
    px(ctx, 14, 24, 4, 26, '#374151');
    px(ctx, 46, 24, 4, 26, '#374151');
    px(ctx, 28, 14, 8, 4, '#38bdf8');
  });

  createCanvasTexture(scene, 'prop_secret_door', 40, 44, (ctx) => {
    px(ctx, 2, 2, 36, 40, '#57534e');
    px(ctx, 6, 6, 28, 34, '#44403c');
    px(ctx, 16, 14, 8, 8, '#38bdf8');
    px(ctx, 18, 16, 4, 4, '#bae6fd');
  });

  createCanvasTexture(scene, 'prop_locked_door', 40, 44, (ctx) => {
    px(ctx, 2, 2, 36, 40, '#78350f');
    px(ctx, 6, 6, 28, 34, '#92400e');
    px(ctx, 4, 18, 32, 4, '#475569');
    px(ctx, 16, 16, 8, 10, '#fbbf24');
  });

  createCanvasTexture(scene, 'prop_landmark', 44, 56, (ctx) => {
    px(ctx, 6, 44, 32, 8, 'rgba(0,0,0,0.28)');
    px(ctx, 10, 38, 24, 10, '#64748b');
    px(ctx, 16, 10, 12, 28, '#94a3b8');
    px(ctx, 19, 14, 6, 6, '#38bdf8');
    px(ctx, 14, 6, 16, 6, '#cbd5e1');
  });

  createCanvasTexture(scene, 'prop_ruin_arch', 72, 64, (ctx) => {
    px(ctx, 6, 12, 14, 48, '#6b7280');
    px(ctx, 52, 12, 14, 48, '#6b7280');
    px(ctx, 4, 4, 64, 14, '#9ca3af');
    px(ctx, 10, 16, 8, 10, '#4d7c0f');
    px(ctx, 54, 24, 8, 10, '#4d7c0f');
  });

  createCanvasTexture(scene, 'prop_crop', 32, 32, (ctx) => {
    px(ctx, 6, 14, 4, 12, '#65a30d');
    px(ctx, 14, 10, 4, 16, '#84cc16');
    px(ctx, 22, 14, 4, 12, '#65a30d');
    px(ctx, 13, 6, 6, 6, '#facc15');
  });

  createCanvasTexture(scene, 'prop_tent', 72, 58, (ctx) => {
    px(ctx, 4, 48, 64, 8, 'rgba(0,0,0,0.25)');
    px(ctx, 8, 20, 56, 30, '#b91c1c');
    px(ctx, 14, 10, 44, 14, '#dc2626');
    px(ctx, 28, 26, 16, 24, '#1e1b4b');
    px(ctx, 10, 20, 52, 4, '#fbbf24');
  });

  // 34. Expanded Distinct NPC Sprite Sheets
  generateVillagerNpcSheet(scene, 'npc_guard_sheet', {
    skin: '#d99b66',
    hair: '#1e293b',
    robe: '#334155',
    shawl: '#dc2626',
    accent: '#94a3b8',
  });
  generateVillagerNpcSheet(scene, 'npc_merchant_sheet', {
    skin: '#e0a96d',
    hair: '#292524',
    robe: '#7c2d12',
    shawl: '#fbbf24',
    accent: '#f59e0b',
  });
  generateVillagerNpcSheet(scene, 'npc_farmer_sheet', {
    skin: '#c68642',
    hair: '#451a03',
    robe: '#4d7c0f',
    shawl: '#d97706',
    accent: '#a3e635',
  });
  generateVillagerNpcSheet(scene, 'npc_scholar_sheet', {
    skin: '#e0a96d',
    hair: '#475569',
    robe: '#1e3a8a',
    shawl: '#93c5fd',
    accent: '#38bdf8',
  });
  generateVillagerNpcSheet(scene, 'npc_monk_sheet', {
    skin: '#d99b66',
    hair: '#7c2d12',
    robe: '#ea580c',
    shawl: '#fde047',
    accent: '#fb923c',
  });
  generateVillagerNpcSheet(scene, 'npc_nomad_sheet', {
    skin: '#c68642',
    hair: '#1c1917',
    robe: '#92400e',
    shawl: '#fef08a',
    accent: '#f59e0b',
  });
  generateVillagerNpcSheet(scene, 'npc_royal_sheet', {
    skin: '#e0a96d',
    hair: '#1e1b4b',
    robe: '#6b21a8',
    shawl: '#facc15',
    accent: '#c084fc',
  });
  generateVillagerNpcSheet(scene, 'npc_bard_sheet', {
    skin: '#f1c27d',
    hair: '#7f1d1d',
    robe: '#be185d',
    shawl: '#fbcfe8',
    accent: '#f472b6',
  });
  generateVillagerNpcSheet(scene, 'npc_herbalist_sheet', {
    skin: '#d99b66',
    hair: '#14532d',
    robe: '#15803d',
    shawl: '#bbf7d0',
    accent: '#4ade80',
  });
  generateVillagerNpcSheet(scene, 'npc_skyguard_sheet', {
    skin: '#e0a96d',
    hair: '#e2e8f0',
    robe: '#0284c7',
    shawl: '#bae6fd',
    accent: '#38bdf8',
  });

  // 35. Side-Scrolling Platformer Tiles & Player Sheet
  createCanvasTexture(scene, 'tile_ladder', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 6, 0, 3, 32, '#78350f');
    px(ctx, 23, 0, 3, 32, '#78350f');
    px(ctx, 7, 4, 18, 3, '#b45309');
    px(ctx, 7, 13, 18, 3, '#b45309');
    px(ctx, 7, 22, 18, 3, '#b45309');
    px(ctx, 7, 30, 18, 2, '#92400e');
  });

  createCanvasTexture(scene, 'tile_platform_wood', TILE_SIZE, 20, (ctx) => {
    px(ctx, 0, 0, 32, 2, '#140c1c');
    px(ctx, 0, 2, 32, 3, '#65a30d');
    px(ctx, 0, 5, 32, 5, '#78350f');
    px(ctx, 2, 10, 28, 5, '#451a03');
    px(ctx, 6, 15, 20, 3, '#290f02');
    px(ctx, 6, 5, 2, 6, '#140c1c');
    px(ctx, 24, 5, 2, 6, '#140c1c');
  });

  createCanvasTexture(scene, 'tile_platform_stone', TILE_SIZE, 20, (ctx) => {
    px(ctx, 0, 0, 32, 2, '#0f172a');
    px(ctx, 0, 2, 32, 3, '#94a3b8');
    px(ctx, 0, 5, 32, 6, '#475569');
    px(ctx, 2, 11, 28, 5, '#334155');
    px(ctx, 8, 16, 16, 3, '#1e293b');
    px(ctx, 10, 5, 2, 6, '#0f172a');
    px(ctx, 22, 5, 2, 6, '#0f172a');
  });

  // Side-scrolling crust (top) & deep-fill tiles per realm (rich outlined pixel art)
  createCanvasTexture(scene, 'plat_grass_top', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 2, '#142914');
    px(ctx, 0, 2, 32, 4, '#84cc16');
    px(ctx, 0, 6, 32, 4, '#4d7c0f');
    px(ctx, 3, 10, 5, 3, '#3f6212');
    px(ctx, 14, 10, 6, 4, '#3f6212');
    px(ctx, 25, 10, 5, 3, '#3f6212');
    px(ctx, 0, 10, 32, 22, '#5c3317');
    px(ctx, 2, 14, 9, 6, '#7c4724');
    px(ctx, 16, 16, 11, 6, '#7c4724');
    px(ctx, 6, 23, 10, 6, '#3b1e0c');
    px(ctx, 21, 24, 8, 5, '#3b1e0c');
    px(ctx, 0, 10, 32, 2, '#291508');
  });
  createCanvasTexture(scene, 'plat_dirt_fill', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#4a2611');
    px(ctx, 2, 3, 11, 7, '#5c3317');
    px(ctx, 17, 5, 10, 7, '#3b1e0c');
    px(ctx, 5, 16, 12, 8, '#3b1e0c');
    px(ctx, 20, 19, 9, 8, '#5c3317');
  });

  createCanvasTexture(scene, 'plat_temple_top', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 2, '#090d16');
    px(ctx, 0, 2, 32, 4, '#94a3b8');
    px(ctx, 0, 6, 32, 4, '#475569');
    px(ctx, 4, 2, 6, 2, '#4d7c0f');
    px(ctx, 20, 2, 5, 2, '#38bdf8');
    px(ctx, 0, 10, 32, 22, '#1e293b');
    px(ctx, 2, 12, 12, 7, '#334155');
    px(ctx, 17, 12, 12, 7, '#334155');
    px(ctx, 0, 21, 32, 2, '#0f172a');
    px(ctx, 8, 23, 14, 7, '#334155');
  });
  createCanvasTexture(scene, 'plat_temple_fill', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#1e293b');
    px(ctx, 0, 15, 32, 2, '#0f172a');
    px(ctx, 15, 0, 2, 15, '#0f172a');
    px(ctx, 2, 17, 2, 15, '#0f172a');
    px(ctx, 5, 4, 8, 8, '#334155');
    px(ctx, 19, 20, 9, 8, '#334155');
  });

  createCanvasTexture(scene, 'plat_sand_top', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 2, '#451a03');
    px(ctx, 0, 2, 32, 4, '#fde047');
    px(ctx, 0, 6, 32, 4, '#f59e0b');
    px(ctx, 0, 10, 32, 22, '#92400e');
    px(ctx, 2, 12, 12, 7, '#b45309');
    px(ctx, 17, 12, 12, 7, '#b45309');
    px(ctx, 0, 21, 32, 2, '#78350f');
    px(ctx, 7, 23, 14, 7, '#b45309');
  });
  createCanvasTexture(scene, 'plat_sand_fill', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#78350f');
    px(ctx, 0, 15, 32, 2, '#451a03');
    px(ctx, 14, 0, 2, 15, '#451a03');
    px(ctx, 4, 4, 8, 8, '#92400e');
    px(ctx, 18, 19, 10, 8, '#92400e');
  });

  createCanvasTexture(scene, 'plat_sky_top', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 2, '#0f172a');
    px(ctx, 0, 2, 32, 4, '#cbd5e1');
    px(ctx, 0, 6, 32, 4, '#64748b');
    px(ctx, 6, 9, 20, 2, '#a855f7');
    px(ctx, 0, 11, 32, 21, '#1e1b4b');
    px(ctx, 2, 13, 12, 7, '#312e81');
    px(ctx, 17, 13, 12, 7, '#312e81');
    px(ctx, 0, 22, 32, 2, '#0f172a');
  });
  createCanvasTexture(scene, 'plat_sky_fill', TILE_SIZE, TILE_SIZE, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#1e1b4b');
    px(ctx, 0, 15, 32, 2, '#0f172a');
    px(ctx, 15, 0, 2, 15, '#0f172a');
    px(ctx, 5, 5, 8, 5, '#312e81');
  });

  // Weapon projectiles & heavy slash
  createCanvasTexture(scene, 'fx_arrow', 20, 8, (ctx) => {
    px(ctx, 0, 3, 14, 2, '#d97706');
    px(ctx, 13, 1, 5, 6, '#e2e8f0');
    px(ctx, 18, 3, 2, 2, '#f8fafc');
    px(ctx, 0, 1, 3, 2, '#ef4444');
    px(ctx, 0, 5, 3, 2, '#ef4444');
  });

  createCanvasTexture(scene, 'fx_lightning', 24, 10, (ctx) => {
    px(ctx, 0, 4, 8, 2, '#38bdf8');
    px(ctx, 6, 2, 8, 3, '#bae6fd');
    px(ctx, 12, 4, 10, 3, '#f0f9ff');
    px(ctx, 18, 3, 6, 2, '#fde047');
  });

  createCanvasTexture(scene, 'fx_heavy_slash', 72, 64, (ctx) => {
    px(ctx, 14, 4, 28, 6, '#fef9c3');
    px(ctx, 38, 9, 18, 10, '#fef08a');
    px(ctx, 48, 18, 16, 28, '#fb923c');
    px(ctx, 36, 44, 18, 10, '#f97316');
    px(ctx, 14, 52, 26, 6, '#ea580c');
    px(ctx, 8, 12, 16, 5, 'rgba(254,240,138,0.7)');
    px(ctx, 40, 18, 10, 28, '#ffffff');
  });

  // Collectibles: Heart, Gem, Apple
  createCanvasTexture(scene, 'item_heart', 20, 18, (ctx) => {
    px(ctx, 3, 2, 5, 5, '#ef4444');
    px(ctx, 12, 2, 5, 5, '#ef4444');
    px(ctx, 2, 4, 16, 6, '#dc2626');
    px(ctx, 4, 10, 12, 3, '#b91c1c');
    px(ctx, 6, 13, 8, 2, '#991b1b');
    px(ctx, 8, 15, 4, 2, '#991b1b');
    px(ctx, 4, 4, 3, 2, '#fca5a5');
    applyPixelOutline(ctx, 20, 18);
  });

  createCanvasTexture(scene, 'item_gem', 18, 20, (ctx) => {
    px(ctx, 6, 2, 6, 3, '#fb7185');
    px(ctx, 3, 5, 12, 8, '#e11d48');
    px(ctx, 5, 13, 8, 3, '#be123c');
    px(ctx, 7, 16, 4, 2, '#9f1239');
    px(ctx, 5, 6, 4, 4, '#fecdd3');
    applyPixelOutline(ctx, 18, 20);
  });

  createCanvasTexture(scene, 'item_apple', 18, 20, (ctx) => {
    px(ctx, 8, 2, 2, 4, '#78350f');
    px(ctx, 10, 2, 4, 3, '#22c55e');
    px(ctx, 3, 6, 12, 10, '#dc2626');
    px(ctx, 5, 16, 8, 2, '#991b1b');
    px(ctx, 5, 8, 3, 3, '#fca5a5');
    applyPixelOutline(ctx, 18, 20);
  });

  // Lava, Pendulum, Wall Spikes, Crates, Campfire & Castle Props
  createCanvasTexture(scene, 'trap_lava_top', 32, 32, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#dc2626');
    px(ctx, 0, 2, 32, 6, '#f97316');
    px(ctx, 4, 3, 8, 4, '#fde047');
    px(ctx, 18, 4, 10, 3, '#facc15');
    px(ctx, 6, 14, 10, 6, '#ea580c');
    px(ctx, 20, 20, 8, 6, '#f97316');
  });

  createCanvasTexture(scene, 'trap_lavafall', 24, 64, (ctx) => {
    px(ctx, 2, 0, 20, 64, '#dc2626');
    px(ctx, 5, 0, 14, 64, '#f97316');
    px(ctx, 9, 4, 6, 56, '#fde047');
  });

  createCanvasTexture(scene, 'trap_pendulum', 24, 64, (ctx) => {
    px(ctx, 10, 0, 4, 42, '#78350f');
    px(ctx, 6, 38, 12, 20, '#92400e');
    px(ctx, 2, 42, 4, 4, '#e2e8f0');
    px(ctx, 18, 42, 4, 4, '#e2e8f0');
    px(ctx, 2, 50, 4, 4, '#e2e8f0');
    px(ctx, 18, 50, 4, 4, '#e2e8f0');
    px(ctx, 10, 58, 4, 5, '#e2e8f0');
    applyPixelOutline(ctx, 24, 64);
  });

  createCanvasTexture(scene, 'trap_wall_spike_left', 20, 32, (ctx) => {
    for (let y = 2; y < 28; y += 9) {
      px(ctx, 0, y, 6, 6, '#64748b');
      px(ctx, 6, y + 1, 8, 4, '#cbd5e1');
      px(ctx, 14, y + 2, 4, 2, '#f8fafc');
    }
    applyPixelOutline(ctx, 20, 32);
  });

  createCanvasTexture(scene, 'trap_wall_spike_right', 20, 32, (ctx) => {
    for (let y = 2; y < 28; y += 9) {
      px(ctx, 14, y, 6, 6, '#64748b');
      px(ctx, 6, y + 1, 8, 4, '#cbd5e1');
      px(ctx, 2, y + 2, 4, 2, '#f8fafc');
    }
    applyPixelOutline(ctx, 20, 32);
  });

  createCanvasTexture(scene, 'prop_crate', 32, 32, (ctx) => {
    px(ctx, 2, 2, 28, 28, '#92400e');
    px(ctx, 4, 4, 24, 24, '#b45309');
    px(ctx, 2, 2, 28, 4, '#78350f');
    px(ctx, 2, 26, 28, 4, '#78350f');
    px(ctx, 2, 2, 4, 28, '#78350f');
    px(ctx, 26, 2, 4, 28, '#78350f');
    px(ctx, 6, 6, 20, 3, '#d97706');
    px(ctx, 6, 23, 20, 3, '#78350f');
    applyPixelOutline(ctx, 32, 32);
  });

  createCanvasTexture(scene, 'prop_campfire', 32, 32, (ctx) => {
    px(ctx, 4, 24, 24, 5, '#78350f');
    px(ctx, 8, 22, 16, 4, '#451a03');
    px(ctx, 10, 10, 12, 13, '#ea580c');
    px(ctx, 12, 6, 8, 15, '#f97316');
    px(ctx, 14, 12, 5, 9, '#fde047');
    applyPixelOutline(ctx, 32, 32);
  });

  createCanvasTexture(scene, 'prop_castle_window', 40, 64, (ctx) => {
    px(ctx, 4, 12, 32, 50, '#0f172a');
    px(ctx, 8, 4, 24, 12, '#0f172a');
    px(ctx, 8, 14, 24, 44, '#334155');
    px(ctx, 18, 14, 4, 44, '#0f172a');
    px(ctx, 8, 34, 24, 4, '#0f172a');
    px(ctx, 2, 58, 36, 5, '#475569');
  });

  createCanvasTexture(scene, 'prop_banner', 24, 48, (ctx) => {
    px(ctx, 2, 2, 20, 4, '#78350f');
    px(ctx, 4, 6, 16, 34, '#991b1b');
    px(ctx, 6, 8, 12, 28, '#dc2626');
    px(ctx, 8, 40, 8, 5, '#991b1b');
    px(ctx, 10, 14, 4, 12, '#fbbf24');
    applyPixelOutline(ctx, 24, 48);
  });

  createCanvasTexture(scene, 'prop_archway', 56, 64, (ctx) => {
    px(ctx, 4, 14, 10, 50, '#64748b');
    px(ctx, 42, 14, 10, 50, '#64748b');
    px(ctx, 8, 4, 40, 14, '#475569');
    px(ctx, 14, 18, 28, 46, '#0f172a');
    px(ctx, 12, 6, 32, 6, '#94a3b8');
  });

  // New Enemy & Boss Sheets
  generateBatSheet(scene, 'enemy_bat_sheet');
  generateCasterSheet(scene, 'enemy_caster_sheet');
  generateArmoredBossSheet(scene, 'boss_knight_sheet');
  generateDragonBossTexture(scene, 'boss_dragon');

  // Companion 2-frame sprite sheets (24x24 each)
  generateCompanionSheet(scene, 'comp_agni_cub', '#f97316', '#fde047', '#ea580c');
  generateCompanionSheet(scene, 'comp_vayu_bird', '#38bdf8', '#f8fafc', '#0284c7');
  generateCompanionSheet(scene, 'comp_naga_spirit', '#a855f7', '#5eead4', '#6b21a8');
  generateCompanionSheet(scene, 'comp_lotus_fairy', '#4ade80', '#f472b6', '#bbf7d0');

  // Interactive Trap Textures
  createCanvasTexture(scene, 'trap_fire_vent', 32, 16, (ctx) => {
    px(ctx, 2, 8, 28, 8, '#334155');
    px(ctx, 6, 4, 20, 6, '#ea580c');
    px(ctx, 10, 2, 12, 4, '#fde047');
  });
  createCanvasTexture(scene, 'trap_blade', 28, 28, (ctx) => {
    px(ctx, 10, 2, 8, 24, '#cbd5e1');
    px(ctx, 2, 10, 24, 8, '#cbd5e1');
    px(ctx, 6, 6, 16, 16, '#64748b');
    px(ctx, 11, 11, 6, 6, '#ef4444');
  });
  createCanvasTexture(scene, 'trap_rock', 24, 24, (ctx) => {
    px(ctx, 4, 2, 16, 20, '#57534e');
    px(ctx, 2, 6, 20, 12, '#44403c');
    px(ctx, 6, 6, 6, 4, '#78716c');
  });
  createCanvasTexture(scene, 'trap_poison', 64, 16, (ctx) => {
    px(ctx, 2, 6, 60, 10, 'rgba(34, 197, 94, 0.55)');
    px(ctx, 10, 2, 12, 5, 'rgba(134, 239, 172, 0.7)');
    px(ctx, 38, 3, 14, 5, 'rgba(134, 239, 172, 0.7)');
  });
  createCanvasTexture(scene, 'trap_bridge', 32, 14, (ctx) => {
    px(ctx, 0, 0, 32, 8, '#78350f');
    px(ctx, 2, 1, 12, 4, '#b45309');
    px(ctx, 18, 1, 12, 4, '#b45309');
    px(ctx, 0, 8, 32, 4, '#451a03');
  });
  createCanvasTexture(scene, 'trap_lever', 24, 28, (ctx) => {
    px(ctx, 4, 20, 16, 8, '#475569');
    px(ctx, 10, 6, 4, 14, '#cbd5e1');
    px(ctx, 8, 2, 8, 6, '#ef4444');
  });

  generatePlatformerPlayerSheet(scene, 'player_platform_sheet');
}

function generateCompanionSheet(
  scene: Phaser.Scene,
  key: string,
  primary: string,
  secondary: string,
  trim: string,
): void {
  if (scene.textures.exists(key)) return;
  const fw = 24;
  const fh = 24;
  const canvasTex = scene.textures.createCanvas(key, fw * 2, fh);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  for (let frame = 0; frame < 2; frame++) {
    const ox = frame * fw;
    const bob = frame === 1 ? -2 : 0;
    px(ctx, ox + 6, 20, 12, 3, 'rgba(0,0,0,0.25)');
    px(ctx, ox + 6, 10 + bob, 12, 9, primary);
    px(ctx, ox + 8, 6 + bob, 8, 6, secondary);
    px(ctx, ox + 4, 11 + bob + (frame === 1 ? -2 : 1), 4, 5, trim);
    px(ctx, ox + 16, 11 + bob + (frame === 1 ? -2 : 1), 4, 5, trim);
    px(ctx, ox + 10, 8 + bob, 2, 2, '#0f172a');
    px(ctx, ox + 14, 8 + bob, 2, 2, '#0f172a');
  }

  applyPixelOutline(ctx, fw * 2, fh);
  canvasTex.refresh();
  canvasTex.add(0, 0, 0, 0, fw, fh);
  canvasTex.add(1, 0, fw, 0, fw, fh);
}


function generatePlatformerPlayerSheet(
  scene: Phaser.Scene,
  key: string,
): void {
  if (scene.textures.exists(key)) return;
  const fw = 32;
  const fh = 40;
  const totalFrames = 14;
  const canvasTex = scene.textures.createCanvas(key, fw * totalFrames, fh);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  const drawHero = (
    frameIdx: number,
    opts: {
      bob?: number;
      legSpread?: number;
      swordAngle?: 'none' | 'windup' | 'swing' | 'follow';
      hurt?: boolean;
      dead?: number;
    },
  ) => {
    const ox = frameIdx * fw;
    const bob = opts.bob || 0;
    const spread = opts.legSpread || 0;
    const tunic = opts.hurt ? '#fca5a5' : '#ea580c';
    const skin = opts.hurt ? '#fecaca' : '#e0a96d';

    if (opts.dead === 2) {
      // Collapsed on ground
      px(ctx, ox + 3, 30, 26, 7, '#ea580c');
      px(ctx, ox + 22, 27, 8, 8, '#e0a96d');
      px(ctx, ox + 23, 26, 7, 3, '#fbbf24');
      return;
    }

    // Shadow
    px(ctx, ox + 8, 35, 16, 4, 'rgba(0,0,0,0.3)');
    // Flowing Crimson Cape
    px(ctx, ox + 5, 18 + bob, 5, 14, '#991b1b');
    px(ctx, ox + 4, 22 + bob, 4, 10, '#dc2626');
    // Legs
    px(ctx, ox + 10 - spread, 28 + (opts.dead ? 3 : 0), 5, 8, '#1e3a8a');
    px(ctx, ox + 17 + spread, 28 + (opts.dead ? 3 : 0), 5, 8, '#1e3a8a');
    // Torso & Shoulder Pauldron
    px(ctx, ox + 8, 17 + bob + (opts.dead ? 4 : 0), 16, 12, tunic);
    px(ctx, ox + 14, 17 + bob + (opts.dead ? 4 : 0), 4, 12, '#fbbf24');
    px(ctx, ox + 7, 16 + bob + (opts.dead ? 4 : 0), 5, 5, '#94a3b8');
    // Head & Bandana
    px(ctx, ox + 9, 5 + bob + (opts.dead ? 5 : 0), 14, 12, skin);
    px(ctx, ox + 8, 3 + bob + (opts.dead ? 5 : 0), 16, 4, '#451a03');
    px(ctx, ox + 8, 6 + bob + (opts.dead ? 5 : 0), 16, 3, '#fbbf24');
    px(ctx, ox + 17, 10 + bob + (opts.dead ? 5 : 0), 2, 2, '#0f172a');

    // Sword arm
    if (opts.swordAngle === 'windup') {
      px(ctx, ox + 5, 12 + bob, 3, 12, '#e2e8f0');
      px(ctx, ox + 4, 22 + bob, 5, 2, '#fbbf24');
    } else if (opts.swordAngle === 'swing') {
      px(ctx, ox + 20, 17 + bob, 11, 3, '#ffffff');
      px(ctx, ox + 19, 16 + bob, 3, 5, '#fbbf24');
    } else if (opts.swordAngle === 'follow') {
      px(ctx, ox + 21, 22 + bob, 10, 3, '#e2e8f0');
      px(ctx, ox + 19, 21 + bob, 3, 5, '#fbbf24');
    } else {
      px(ctx, ox + 23, 19 + bob, 3, 10, '#e2e8f0');
      px(ctx, ox + 22, 18 + bob, 5, 2, '#fbbf24');
    }
  };

  // 0-1: idle
  drawHero(0, { bob: 0 });
  drawHero(1, { bob: 1 });
  // 2-5: run
  drawHero(2, { bob: -1, legSpread: 3 });
  drawHero(3, { bob: 0, legSpread: 0 });
  drawHero(4, { bob: -1, legSpread: 4 });
  drawHero(5, { bob: 0, legSpread: 1 });
  // 6: jump, 7: fall
  drawHero(6, { bob: -2, legSpread: 2 });
  drawHero(7, { bob: 1, legSpread: 3 });
  // 8-10: sword attack
  drawHero(8, { bob: -1, swordAngle: 'windup' });
  drawHero(9, { bob: 0, legSpread: 2, swordAngle: 'swing' });
  drawHero(10, { bob: 1, legSpread: 2, swordAngle: 'follow' });
  // 11: hurt
  drawHero(11, { bob: -1, hurt: true });
  // 12-13: die
  drawHero(12, { dead: 1 });
  drawHero(13, { dead: 2 });

  applyPixelOutline(ctx, fw * totalFrames, fh);
  canvasTex.refresh();
  for (let i = 0; i < totalFrames; i++) {
    canvasTex.add(i, 0, i * fw, 0, fw, fh);
  }
}

function generateCharacterSheet(
  scene: Phaser.Scene,
  key: string,
  palette: {
    skin: string;
    hair: string;
    headband: string;
    tunic: string;
    tunicTrim: string;
    pants: string;
  },
): void {
  if (scene.textures.exists(key)) return;
  const fw = 32;
  const fh = 40;
  const canvasTex = scene.textures.createCanvas(key, fw * 12, fh);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  const directions: Array<'down' | 'up' | 'left' | 'right'> = [
    'down',
    'up',
    'left',
    'right',
  ];

  directions.forEach((dir, dirIdx) => {
    for (let step = 0; step < 3; step++) {
      const frameIdx = dirIdx * 3 + step;
      const ox = frameIdx * fw;
      const bob = step === 1 ? -1 : step === 2 ? 1 : 0;

      // Ground shadow
      px(ctx, ox + 8, 34, 16, 4, 'rgba(0,0,0,0.28)');

      // Legs (walk swing)
      const leftLegY = step === 1 ? 27 : 29;
      const rightLegY = step === 2 ? 27 : 29;
      px(ctx, ox + 10, leftLegY, 5, 7, palette.pants);
      px(ctx, ox + 17, rightLegY, 5, 7, palette.pants);

      // Torso / Tunic
      px(ctx, ox + 8, 17 + bob, 16, 13, palette.tunic);
      px(ctx, ox + 14, 17 + bob, 4, 12, palette.tunicTrim);

      // Arms
      px(ctx, ox + 5, 18 + bob + (step === 2 ? -1 : 0), 3, 9, palette.skin);
      px(ctx, ox + 24, 18 + bob + (step === 1 ? -1 : 0), 3, 9, palette.skin);

      // Head
      px(ctx, ox + 8, 4 + bob, 16, 13, palette.skin);
      // Hair & headband
      px(ctx, ox + 7, 3 + bob, 18, 5, palette.hair);
      px(ctx, ox + 8, 7 + bob, 16, 2, palette.headband);

      // Directional face details
      if (dir === 'down') {
        px(ctx, ox + 11, 11 + bob, 2, 3, '#0f172a');
        px(ctx, ox + 19, 11 + bob, 2, 3, '#0f172a');
      } else if (dir === 'up') {
        px(ctx, ox + 8, 6 + bob, 16, 10, palette.hair);
      } else if (dir === 'left') {
        px(ctx, ox + 10, 11 + bob, 2, 3, '#0f172a');
        px(ctx, ox + 16, 5 + bob, 8, 10, palette.hair);
      } else if (dir === 'right') {
        px(ctx, ox + 20, 11 + bob, 2, 3, '#0f172a');
        px(ctx, ox + 8, 5 + bob, 8, 10, palette.hair);
      }
    }
  });

  canvasTex.refresh();
  // Add spritesheet frames so Phaser animations work
  for (let i = 0; i < 12; i++) {
    canvasTex.add(i, 0, i * fw, 0, fw, fh);
  }
}

function generateElderSheet(scene: Phaser.Scene, key: string): void {
  if (scene.textures.exists(key)) return;
  const fw = 32;
  const fh = 40;
  const canvasTex = scene.textures.createCanvas(key, fw * 2, fh);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  for (let frame = 0; frame < 2; frame++) {
    const ox = frame * fw;
    const bob = frame === 1 ? -1 : 0;

    px(ctx, ox + 7, 34, 18, 4, 'rgba(0,0,0,0.28)');
    // Robe
    px(ctx, ox + 8, 18 + bob, 16, 17, '#15803d');
    // Saffron shawl
    px(ctx, ox + 7, 17 + bob, 18, 6, '#ea580c');
    // Wooden staff
    px(ctx, ox + 25, 8 + bob, 3, 28, '#78350f');
    px(ctx, ox + 24, 6 + bob, 5, 3, '#facc15');
    // Head
    px(ctx, ox + 9, 4 + bob, 14, 13, '#d99b66');
    // White hair & beard
    px(ctx, ox + 8, 3 + bob, 16, 4, '#f1f5f9');
    px(ctx, ox + 10, 14 + bob, 12, 6, '#f8fafc');
    // Eyes & tilak
    px(ctx, ox + 12, 10 + bob, 2, 2, '#0f172a');
    px(ctx, ox + 18, 10 + bob, 2, 2, '#0f172a');
    px(ctx, ox + 15, 8 + bob, 2, 3, '#ef4444');
  }

  applyPixelOutline(ctx, fw * 2, fh);
  canvasTex.refresh();
  canvasTex.add(0, 0, 0, 0, fw, fh);
  canvasTex.add(1, 0, fw, 0, fw, fh);
}


function generateVillagerNpcSheet(
  scene: Phaser.Scene,
  key: string,
  palette: {
    skin: string;
    hair: string;
    robe: string;
    shawl: string;
    accent: string;
  },
): void {
  if (scene.textures.exists(key)) return;
  const fw = 32;
  const fh = 40;
  const canvasTex = scene.textures.createCanvas(key, fw * 2, fh);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  for (let frame = 0; frame < 2; frame++) {
    const ox = frame * fw;
    const bob = frame === 1 ? -1 : 0;

    px(ctx, ox + 7, 34, 18, 4, 'rgba(0,0,0,0.28)');
    px(ctx, ox + 8, 18 + bob, 16, 17, palette.robe);
    px(ctx, ox + 7, 17 + bob, 18, 6, palette.shawl);
    px(ctx, ox + 14, 20 + bob, 4, 10, palette.accent);
    px(ctx, ox + 9, 4 + bob, 14, 13, palette.skin);
    px(ctx, ox + 8, 3 + bob, 16, 5, palette.hair);
    px(ctx, ox + 12, 10 + bob, 2, 2, '#0f172a');
    px(ctx, ox + 18, 10 + bob, 2, 2, '#0f172a');
  }

  applyPixelOutline(ctx, fw * 2, fh);
  canvasTex.refresh();
  canvasTex.add(0, 0, 0, 0, fw, fh);
  canvasTex.add(1, 0, fw, 0, fw, fh);
}


function generateEnemySheet(scene: Phaser.Scene, key: string): void {
  if (scene.textures.exists(key)) return;
  const fw = 32;
  const fh = 32;
  const canvasTex = scene.textures.createCanvas(key, fw * 2, fh);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  for (let frame = 0; frame < 2; frame++) {
    const ox = frame * fw;
    const bob = frame === 1 ? -2 : 0;

    // Shadow
    px(ctx, ox + 6, 27, 20, 4, 'rgba(0,0,0,0.3)');
    // Horns
    px(ctx, ox + 7, 4 + bob, 4, 5, '#c084fc');
    px(ctx, ox + 21, 4 + bob, 4, 5, '#c084fc');
    // Body
    px(ctx, ox + 6, 8 + bob, 20, 17, '#4c1d95');
    px(ctx, ox + 9, 10 + bob, 14, 13, '#6d28d9');
    // Glowing eyes
    px(ctx, ox + 10, 14 + bob, 4, 3, '#f43f5e');
    px(ctx, ox + 18, 14 + bob, 4, 3, '#f43f5e');
    // Claws
    px(ctx, ox + 4, 18 + bob, 4, 5, '#a855f7');
    px(ctx, ox + 24, 18 + bob, 4, 5, '#a855f7');
  }

  applyPixelOutline(ctx, fw * 2, fh);
  canvasTex.refresh();
  canvasTex.add(0, 0, 0, 0, fw, fh);
  canvasTex.add(1, 0, fw, 0, fw, fh);
}

function generateBatSheet(scene: Phaser.Scene, key: string): void {
  if (scene.textures.exists(key)) return;
  const fw = 28;
  const fh = 24;
  const canvasTex = scene.textures.createCanvas(key, fw * 2, fh);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  for (let frame = 0; frame < 2; frame++) {
    const ox = frame * fw;
    const wy = frame === 0 ? 5 : 11;
    // Wings
    px(ctx, ox + 2, wy, 8, 6, '#581c87');
    px(ctx, ox + 18, wy, 8, 6, '#581c87');
    px(ctx, ox + 4, wy + 2, 5, 4, '#7e22ce');
    px(ctx, ox + 19, wy + 2, 5, 4, '#7e22ce');
    // Body & ears
    px(ctx, ox + 10, 7, 8, 10, '#3b0764');
    px(ctx, ox + 10, 4, 2, 4, '#581c87');
    px(ctx, ox + 16, 4, 2, 4, '#581c87');
    // Glowing eyes
    px(ctx, ox + 11, 10, 2, 2, '#f43f5e');
    px(ctx, ox + 15, 10, 2, 2, '#f43f5e');
  }

  applyPixelOutline(ctx, fw * 2, fh);
  canvasTex.refresh();
  canvasTex.add(0, 0, 0, 0, fw, fh);
  canvasTex.add(1, 0, fw, 0, fw, fh);
}

function generateCasterSheet(scene: Phaser.Scene, key: string): void {
  if (scene.textures.exists(key)) return;
  const fw = 32;
  const fh = 40;
  const canvasTex = scene.textures.createCanvas(key, fw * 2, fh);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  for (let frame = 0; frame < 2; frame++) {
    const ox = frame * fw;
    const bob = frame === 1 ? -2 : 0;
    // Robe
    px(ctx, ox + 9, 17 + bob, 14, 16, '#15803d');
    px(ctx, ox + 12, 19 + bob, 8, 14, '#166534');
    // Skull / Hooded Head
    px(ctx, ox + 10, 5 + bob, 12, 11, '#f1f5f9');
    px(ctx, ox + 9, 4 + bob, 14, 4, '#7c3aed');
    px(ctx, ox + 12, 10 + bob, 2, 2, '#0f172a');
    px(ctx, ox + 18, 10 + bob, 2, 2, '#0f172a');
    // Magic Staff
    px(ctx, ox + 24, 10 + bob, 3, 22, '#78350f');
    px(ctx, ox + 23, 6 + bob, 5, 5, '#c084fc');
  }

  applyPixelOutline(ctx, fw * 2, fh);
  canvasTex.refresh();
  canvasTex.add(0, 0, 0, 0, fw, fh);
  canvasTex.add(1, 0, fw, 0, fw, fh);
}

function generateArmoredBossSheet(scene: Phaser.Scene, key: string): void {
  if (scene.textures.exists(key)) return;
  const fw = 48;
  const fh = 52;
  const canvasTex = scene.textures.createCanvas(key, fw * 2, fh);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  for (let frame = 0; frame < 2; frame++) {
    const ox = frame * fw;
    const bob = frame === 1 ? -1 : 0;
    px(ctx, ox + 10, 46, 28, 4, 'rgba(0,0,0,0.35)');
    // Legs
    px(ctx, ox + 14, 34, 7, 13, '#78350f');
    px(ctx, ox + 27, 34, 7, 13, '#78350f');
    // Heavy Bronze/Gold Armor
    px(ctx, ox + 11, 16 + bob, 26, 19, '#b45309');
    px(ctx, ox + 15, 18 + bob, 18, 14, '#d97706');
    // Pauldrons
    px(ctx, ox + 7, 15 + bob, 8, 8, '#f59e0b');
    px(ctx, ox + 33, 15 + bob, 8, 8, '#f59e0b');
    // Head & Crown
    px(ctx, ox + 17, 5 + bob, 14, 11, '#e0a96d');
    px(ctx, ox + 16, 2 + bob, 16, 4, '#facc15');
    px(ctx, ox + 16, 0 + bob, 3, 3, '#fde047');
    px(ctx, ox + 22, 0 + bob, 4, 3, '#fde047');
    px(ctx, ox + 29, 0 + bob, 3, 3, '#fde047');
    px(ctx, ox + 20, 9 + bob, 2, 2, '#0f172a');
    px(ctx, ox + 26, 9 + bob, 2, 2, '#0f172a');
    // Great Broadsword
    px(ctx, ox + 36, 20 + bob, 10, 4, '#f8fafc');
    px(ctx, ox + 34, 18 + bob, 3, 8, '#f59e0b');
  }

  applyPixelOutline(ctx, fw * 2, fh);
  canvasTex.refresh();
  canvasTex.add(0, 0, 0, 0, fw, fh);
  canvasTex.add(1, 0, fw, 0, fw, fh);
}

function generateDragonBossTexture(scene: Phaser.Scene, key: string): void {
  if (scene.textures.exists(key)) return;
  const w = 128;
  const h = 96;
  createCanvasTexture(scene, key, w, h, (ctx) => {
    // Huge Bat-like Wings
    px(ctx, 56, 8, 62, 42, '#4d7c0f');
    px(ctx, 64, 16, 48, 30, '#84cc16');
    px(ctx, 54, 6, 6, 40, '#365314');
    // Body & Tail
    px(ctx, 36, 46, 54, 42, '#3f6212');
    px(ctx, 38, 56, 26, 30, '#bef264');
    // Neck & Fierce Head
    px(ctx, 18, 34, 34, 28, '#65a30d');
    px(ctx, 8, 36, 24, 18, '#4d7c0f');
    // Horns & Teeth
    px(ctx, 28, 22, 6, 12, '#f8fafc');
    px(ctx, 40, 24, 6, 10, '#f8fafc');
    px(ctx, 10, 52, 4, 4, '#ffffff');
    px(ctx, 18, 52, 4, 4, '#ffffff');
    // Glowing Eye
    px(ctx, 22, 40, 5, 4, '#fef08a');
    px(ctx, 23, 41, 2, 2, '#0f172a');
    applyPixelOutline(ctx, w, h);
  });
}
