import Phaser from 'phaser';
import { SoundEngine } from '../../audio/SoundEngine';
import {
  REGIONS,
  type CompanionId,
  type EquippedGear,
  type HeroAttributes,
  type HeroClassId,
  type LanguageCode,
  type MinimapMarker,
  type RegionId,
} from '../../types/game';
import { EventBus, GameEvents } from '../EventBus';
import { Companion } from '../entities/Companion';
import { Enemy } from '../entities/Enemy';
import { NPC } from '../entities/NPC';
import { Player } from '../entities/Player';
import {
  PLATFORMER_REALMS,
  type PlatformerRealmConfig,
} from '../maps/platformerLevels';
import { getWeaponCombatProfile } from '../data/equipment';
import { rollD20Attack, rollSavingThrow } from '../systems/d20Rules';
import { ExplorationSystem } from '../systems/ExplorationSystem';
import { TrapSystem } from '../systems/TrapSystem';
import { TILE_SIZE } from '../textures/PixelArtGenerator';

type CollectKind = 'coin' | 'herb' | 'heart' | 'gem' | 'apple';

interface CollectibleSprite extends Phaser.Physics.Arcade.Image {
  collectKind: CollectKind;
  collectAmount: number;
}

const INTERACT_RADIUS = 64;

export class PlatformerRealmScene extends Phaser.Scene {
  private readonly cfg: PlatformerRealmConfig;
  private player!: Player;
  private companion: Companion | null = null;
  private npcs: NPC[] = [];
  private npcGroup!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  private collectibles!: Phaser.Physics.Arcade.Group;
  private solidColliders!: Phaser.Physics.Arcade.StaticGroup;
  private oneWayColliders!: Phaser.Physics.Arcade.StaticGroup;
  private ladderZones!: Phaser.Physics.Arcade.StaticGroup;
  private traps!: Phaser.Physics.Arcade.StaticGroup;
  private exploration!: ExplorationSystem;
  private trapSystem!: TrapSystem;
  private chests: Array<{
    id: string;
    sprite: Phaser.GameObjects.Image;
    coins: number;
    rewardItemId?: string;
    opened: boolean;
  }> = [];

  private activeNpcId: string | null = null;
  private activeExplorePrompt: string | null = null;
  private gateUnlocked = false;
  private transitionCooldown = false;
  private nearTacticalShrine = false;
  private tacticalPrompt: Phaser.GameObjects.Text | null = null;
  private lastHudEmit = 0;
  private lastMinimapEmit = 0;
  private nextBossAoeAt = 0;
  private nextEnemyContactAt = 0;
  private nextTrapCheckAt = 0;
  private safeRespawnPos = { x: 256, y: 580 };
  private terrainSample: number[][] = [];

  constructor(regionId: RegionId, sceneKey?: string) {
    const cfg = PLATFORMER_REALMS[regionId];
    super({ key: sceneKey || cfg.sceneKey });
    this.cfg = cfg;
  }

  create(): void {
    const worldW = this.cfg.cols * TILE_SIZE;
    const worldH = this.cfg.rows * TILE_SIZE;
    this.physics.world.setBounds(0, 0, worldW, worldH + 96);

    this.solidColliders = this.physics.add.staticGroup();
    this.oneWayColliders = this.physics.add.staticGroup();
    this.ladderZones = this.physics.add.staticGroup();
    this.npcGroup = this.physics.add.group({ immovable: true });
    this.enemies = this.physics.add.group();
    this.collectibles = this.physics.add.group();
    this.traps = this.physics.add.staticGroup();

    this.renderParallaxBackground(worldW, worldH);
    this.renderTerrainAndPlatforms(worldW, worldH);
    this.renderPropsAndTraps();

    this.exploration = new ExplorationSystem(this, this.solidColliders, {
      landmarks: this.cfg.landmarks,
      doors: this.cfg.doors,
      puzzles: this.cfg.puzzles,
      portals: this.cfg.portals,
      initialDiscovered:
        (this.registry.get('discoveredLandmarks') as string[] | undefined) || [],
      initialOpenedDoors:
        (this.registry.get('openedDoors') as string[] | undefined) || [],
      initialSolvedPuzzles:
        (this.registry.get('solvedPuzzles') as string[] | undefined) || [],
    });

    this.spawnNpcs();
    this.spawnCollectibles();
    this.spawnEnemies();
    this.spawnPlayer();
    this.trapSystem = new TrapSystem(
      this,
      this.cfg.envTraps || [],
      this.player,
      this.enemies,
      (dmg, label) => this.handlePlayerHazardDamage(dmg, label),
    );
    this.setupCamera(worldW, worldH);
    this.setupCollisions();
    this.setupInputAndEvents();
    this.setKeyboardLocked(false);
    this.cameras.main.resetFX();

    EventBus.emitTyped(GameEvents.SCENE_READY, {
      regionId: this.cfg.regionId,
    });
    EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
      text: `Entered ${REGIONS[this.cfg.regionId].name}!`,
      tone: 'info',
    });
  }

  private renderParallaxBackground(worldW: number, worldH: number): void {
    const bg = this.add.graphics().setScrollFactor(0).setDepth(-30);
    bg.fillGradientStyle(
      this.cfg.skyTopColor,
      this.cfg.skyTopColor,
      this.cfg.skyBottomColor,
      this.cfg.skyBottomColor,
      1,
    );
    bg.fillRect(0, 0, 2560, 1440);

    // Celestial sun / moon & stars (parallax 0.05)
    const skyLayer = this.add.graphics().setScrollFactor(0.05).setDepth(-25);
    const orbColor =
      this.cfg.regionId === 'desert_kingdom'
        ? 0xfde047
        : this.cfg.regionId === 'sky_citadel'
          ? 0xe9d5ff
          : 0xfef3c7;
    skyLayer.fillStyle(orbColor, 0.16);
    skyLayer.fillCircle(740, 115, 54);
    skyLayer.fillStyle(orbColor, 0.85);
    skyLayer.fillCircle(740, 115, 26);

    for (let i = 0; i < 40; i++) {
      const sx = (i * 197) % 1200;
      const sy = 20 + ((i * 89) % 210);
      skyLayer.fillStyle(0xffffff, i % 3 === 0 ? 0.65 : 0.3);
      skyLayer.fillRect(sx, sy, 2, 2);
    }

    // Layered pixel clouds (parallax 0.1)
    const clouds = this.add.graphics().setScrollFactor(0.1).setDepth(-22);
    const cloudColor =
      this.cfg.regionId === 'desert_kingdom'
        ? 0xfef3c7
        : this.cfg.regionId === 'sky_citadel'
          ? 0xc4b5fd
          : 0xe2e8f0;
    clouds.fillStyle(cloudColor, 0.22);
    for (let i = 0; i < 8; i++) {
      const cx = 80 + i * 260;
      const cy = 75 + ((i * 43) % 90);
      clouds.fillRoundedRect(cx, cy, 110, 22, 8);
      clouds.fillRoundedRect(cx + 22, cy - 12, 64, 18, 8);
    }

    // Far mountain ridge (parallax 0.18)
    const farMtns = this.add.graphics().setScrollFactor(0.18).setDepth(-20);
    farMtns.fillStyle(this.cfg.mountainColor, 0.55);
    farMtns.beginPath();
    farMtns.moveTo(0, worldH);
    for (let x = 0; x <= worldW * 0.45; x += 180) {
      const peakY = 190 + ((x * 29) % 95);
      farMtns.lineTo(x + 90, peakY);
      farMtns.lineTo(x + 180, 320);
    }
    farMtns.lineTo(worldW * 0.45, worldH);
    farMtns.closePath();
    farMtns.fillPath();

    // Midground silhouettes + soft horizon mist (parallax 0.35)
    const midLayer = this.add.graphics().setScrollFactor(0.35).setDepth(-12);
    midLayer.fillStyle(this.cfg.mountainColor, 0.85);
    for (let x = 40; x < worldW * 0.65; x += 220) {
      const h = 70 + ((x * 13) % 75);
      midLayer.fillRect(x, 420 - h, 38, h + 220);
      midLayer.fillTriangle(
        x - 6,
        420 - h,
        x + 19,
        420 - h - 24,
        x + 44,
        420 - h,
      );
    }
    midLayer.fillStyle(this.cfg.skyBottomColor, 0.25);
    midLayer.fillRect(0, 390, worldW, 240);

    for (let i = 0; i < 24; i++) {
      const fx = Phaser.Math.Between(64, worldW - 64);
      const fy = Phaser.Math.Between(120, worldH - 140);
      const dot = this.add
        .circle(fx, fy, 2, this.cfg.ambientColor, 0.4)
        .setDepth(400);
      this.tweens.add({
        targets: dot,
        y: fy - 18,
        alpha: 0.12,
        duration: Phaser.Math.Between(1800, 3200),
        yoyo: true,
        repeat: -1,
      });
    }

    // Foreground framing foliage / cavern overhang corners (scrollFactor 0)
    const frameGfx = this.add.graphics().setScrollFactor(0).setDepth(520);
    const frameColor =
      this.cfg.regionId === 'forgotten_village'
        ? 0x14532d
        : this.cfg.regionId === 'temple_of_echoes'
          ? 0x1e1b4b
          : this.cfg.regionId === 'desert_kingdom'
            ? 0x451a03
            : 0x0f172a;
    frameGfx.fillStyle(frameColor, 0.72);
    frameGfx.fillTriangle(0, 0, 110, 0, 0, 82);
    frameGfx.fillTriangle(2560, 0, 2450, 0, 2560, 82);
  }

  private renderTerrainAndPlatforms(worldW: number, worldH: number): void {
    const rt = this.add
      .renderTexture(0, 0, worldW, worldH)
      .setOrigin(0, 0)
      .setDepth(0);

    // Initialize coarse minimap grid (0=air/sky, 1=platform, 3=ground/wall)
    this.terrainSample = Array.from(
      { length: Math.ceil(this.cfg.rows / 2) },
      () => Array.from({ length: Math.ceil(this.cfg.cols / 2) }, () => 0),
    );

    const markSample = (tx: number, ty: number, code: number) => {
      const sx = Math.floor(tx / 2);
      const sy = Math.floor(ty / 2);
      if (this.terrainSample[sy] && sx >= 0 && sx < this.terrainSample[sy].length) {
        this.terrainSample[sy][sx] = code;
      }
    };

    for (const seg of this.cfg.groundSegments) {
      const h = seg.heightTiles || 5;
      for (let r = 0; r < h; r++) {
        const tex =
          r === 0
            ? seg.tileKey || this.cfg.groundTopTile
            : this.cfg.groundFillTile;
        for (let c = 0; c < seg.widthTiles; c++) {
          const tx = seg.tileX + c;
          const ty = seg.tileY + r;
          rt.drawFrame(tex, undefined, tx * TILE_SIZE, ty * TILE_SIZE);
          markSample(tx, ty, 3);
        }
      }
      const wPx = seg.widthTiles * TILE_SIZE;
      const hPx = h * TILE_SIZE;
      const zone = this.add.zone(
        seg.tileX * TILE_SIZE + wPx / 2,
        seg.tileY * TILE_SIZE + hPx / 2,
        wPx,
        hPx,
      );
      this.physics.add.existing(zone, true);
      this.solidColliders.add(zone);
    }

    for (const plat of this.cfg.elevatedPlatforms) {
      const tex = plat.tileKey || this.cfg.platformTile;
      for (let c = 0; c < plat.widthTiles; c++) {
        const tx = plat.tileX + c;
        rt.drawFrame(tex, undefined, tx * TILE_SIZE, plat.tileY * TILE_SIZE);
        markSample(tx, plat.tileY, 1);
      }
      // Tapered rocky underside for floating islands (skip thin bridges)
      if (plat.widthTiles >= 4 && tex !== 'tile_platform_wood') {
        for (let c = 1; c < plat.widthTiles - 1; c++) {
          const tx = plat.tileX + c;
          rt.drawFrame(
            this.cfg.groundFillTile,
            undefined,
            tx * TILE_SIZE,
            (plat.tileY + 1) * TILE_SIZE - 12,
          );
        }
      }
      const wPx = plat.widthTiles * TILE_SIZE;
      const zone = this.add.zone(
        plat.tileX * TILE_SIZE + wPx / 2,
        plat.tileY * TILE_SIZE + 8,
        wPx,
        16,
      );
      this.physics.add.existing(zone, true);
      const body = zone.body as Phaser.Physics.Arcade.StaticBody;
      if (plat.oneWay !== false) {
        body.checkCollision.down = false;
        body.checkCollision.left = false;
        body.checkCollision.right = false;
        this.oneWayColliders.add(zone);
      } else {
        this.solidColliders.add(zone);
      }
    }

    for (const lad of this.cfg.ladders) {
      for (let ty = lad.topTileY; ty < lad.bottomTileY; ty++) {
        rt.drawFrame('tile_ladder', undefined, lad.tileX * TILE_SIZE, ty * TILE_SIZE);
      }
      const hPx = (lad.bottomTileY - lad.topTileY) * TILE_SIZE;
      const zone = this.add.zone(
        lad.tileX * TILE_SIZE + TILE_SIZE / 2,
        lad.topTileY * TILE_SIZE + hPx / 2,
        TILE_SIZE - 6,
        hPx,
      );
      this.physics.add.existing(zone, true);
      this.ladderZones.add(zone);
    }
  }

  private renderPropsAndTraps(): void {
    for (const p of this.cfg.props) {
      const surfaceY =
        (p.tileY === 19 || p.tileY === 20 ? 21 : p.tileY + 1) * TILE_SIZE;
      const isBackdrop =
        p.key === 'prop_castle_window' ||
        p.key === 'prop_banner' ||
        p.key === 'prop_archway';
      const img = this.add
        .image(p.tileX * TILE_SIZE + TILE_SIZE / 2, surfaceY, p.key)
        .setOrigin(0.5, 1);
      img.setDepth(isBackdrop ? 25 : 50);

      if (p.key === 'prop_crate') {
        const zone = this.add.zone(img.x, img.y - 16, 30, 30);
        this.physics.add.existing(zone, true);
        this.solidColliders.add(zone);
      }

      if (p.key === 'prop_campfire') {
        const glow = this.add
          .circle(img.x, img.y - 16, 36, 0xf97316, 0.22)
          .setDepth(45);
        this.tweens.add({
          targets: glow,
          scale: 1.18,
          alpha: 0.12,
          duration: 520,
          yoyo: true,
          repeat: -1,
        });
      } else if (p.glow) {
        this.add
          .circle(img.x, img.y - 24, 34, 0xfbbf24, 0.16)
          .setDepth(45);
      }
    }

    for (const t of this.cfg.traps) {
      const trap = this.physics.add
        .staticImage(
          t.tileX * TILE_SIZE + TILE_SIZE / 2,
          (t.tileY + 1) * TILE_SIZE,
          'prop_spike_trap',
        )
        .setOrigin(0.5, 1);
      trap.setDepth(60);
      this.traps.add(trap);
    }

    this.chests = this.cfg.chests.map((ch) => {
      const sprite = this.add
        .image(
          ch.tileX * TILE_SIZE + TILE_SIZE / 2,
          (ch.tileY + 1) * TILE_SIZE,
          'prop_chest',
        )
        .setOrigin(0.5, 1);
      sprite.setDepth(70);
      return {
        id: ch.id,
        sprite,
        coins: ch.coins,
        rewardItemId: ch.rewardItemId,
        opened: false,
      };
    });

    if (this.cfg.tacticalShrineTile) {
      const st = this.cfg.tacticalShrineTile;
      this.tacticalPrompt = this.add
        .text(
          st.x * TILE_SIZE + 16,
          st.y * TILE_SIZE - 42,
          '[E] 2.5D Tactical Arena',
          {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#38bdf8',
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            padding: { x: 6, y: 2 },
          },
        )
        .setOrigin(0.5, 1)
        .setDepth(10000)
        .setVisible(false);
    }

    this.add
      .text(
        this.cfg.exitGateTile.x * TILE_SIZE + 16,
        this.cfg.exitGateTile.y * TILE_SIZE - 36,
        this.cfg.nextSceneKey ? 'REALM GATE ->' : 'CITADEL CROWN',
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#fde047',
          backgroundColor: 'rgba(15, 23, 42, 0.85)',
          padding: { x: 5, y: 2 },
        },
      )
      .setOrigin(0.5)
      .setDepth(10000);
  }

  private spawnNpcs(): void {
    this.npcs = this.cfg.npcs.map((profile) => {
      const npc = new NPC(this, profile);
      npc.enablePlatformerMode();
      this.npcGroup.add(npc);
      return npc;
    });
  }

  private spawnCollectibles(): void {
    for (const c of this.cfg.collectibles) {
      this.createCollectible(
        c.kind,
        c.tileX * TILE_SIZE + 16,
        c.tileY * TILE_SIZE + 12,
        c.kind === 'coin' ? 8 : c.kind === 'gem' ? 25 : 1,
      );
    }
  }

  private createCollectible(
    kind: CollectKind,
    x: number,
    y: number,
    amount: number,
  ): void {
    const texMap: Record<CollectKind, string> = {
      coin: 'item_coin',
      herb: 'item_herb',
      heart: 'item_heart',
      gem: 'item_gem',
      apple: 'item_apple',
    };
    const sprite = this.physics.add.image(
      x,
      y,
      texMap[kind],
    ) as CollectibleSprite;
    sprite.collectKind = kind;
    sprite.collectAmount = amount;
    sprite.setDepth(300);
    this.collectibles.add(sprite);
    this.tweens.add({
      targets: sprite,
      y: y - 5,
      duration: 700,
      yoyo: true,
      repeat: -1,
    });
  }

  private spawnEnemyProjectile(
    x: number,
    y: number,
    vx: number,
    vy: number,
    damage: number,
    tex: string,
  ): void {
    if (!this.scene.isActive()) return;
    const proj = this.physics.add.image(x, y, tex).setDepth(490);
    const body = proj.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    proj.setVelocity(vx, vy);
    if (vx < 0) proj.setFlipX(true);

    const overlap = this.physics.add.overlap(this.player, proj, () => {
      if (!proj.active) return;
      overlap.destroy();
      proj.destroy();
      if (this.player.isInputLocked()) return;
      const hit = this.player.takeDamage(damage, this.time.now);
      if (hit) {
        SoundEngine.playHit();
        this.showFloatingText(this.player.x, this.player.y - 30, `-${damage} HP`, '#f43f5e');
      }
    });

    this.time.delayedCall(2200, () => {
      overlap.destroy();
      if (proj.active) proj.destroy();
    });
  }

  private spawnEnemies(): void {
    for (const spawn of this.cfg.enemies) {
      const enemy = new Enemy(this, spawn, (defeated) => {
        const xpReward = defeated.xpReward;
        this.createCollectible('coin', defeated.x, defeated.y - 8, spawn.isBoss ? 50 : 12);
        const leveledUp = this.player.gainXp(xpReward);
        if (this.companion) {
          EventBus.emitTyped(GameEvents.COMPANION_XP_GAINED, { amount: 15 });
        }
        const lootRoll = Math.random();
        if (spawn.isBoss) {
          EventBus.emitTyped(GameEvents.ITEM_LOOTED, { itemId: 'crown_of_indra', source: 'Boss Drop' });
        } else if (lootRoll < 0.45) {
          EventBus.emitTyped(GameEvents.ITEM_LOOTED, { itemId: 'iron_ore', source: 'Enemy Drop' });
        } else if (lootRoll < 0.65) {
          EventBus.emitTyped(GameEvents.ITEM_LOOTED, { itemId: 'ether_dust', source: 'Enemy Drop' });
        } else if (lootRoll < 0.8) {
          EventBus.emitTyped(GameEvents.ITEM_LOOTED, { itemId: 'sun_shard', source: 'Enemy Drop' });
        }
        this.showFloatingText(defeated.x, defeated.y - 24, `+${xpReward} XP`, '#fde047');
        EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
          text: `${spawn.isBoss ? 'Sky Guardian defeated!' : `${defeated.kind.toUpperCase()} defeated!`} +${xpReward} XP${leveledUp ? ` — LEVEL UP (Lv.${this.player.level})!` : ''}`,
          tone: spawn.isBoss || leveledUp ? 'crit' : 'info',
        });
      });
      enemy.enablePlatformerMode();
      enemy.setProjectileCallback((px, py, pvx, pvy, dmg, tex) =>
        this.spawnEnemyProjectile(px, py, pvx, pvy, dmg, tex),
      );
      this.enemies.add(enemy);
    }
  }

  private spawnPlayer(): void {
    const saved = this.registry.get('savedPlayerState') as
      | {
          regionId?: string;
          tileX?: number;
          tileY?: number;
          level?: number;
          xp?: number;
          xpToNext?: number;
          health?: number;
        }
      | null
      | undefined;

    const useSavedPos =
      saved &&
      saved.regionId === this.cfg.regionId &&
      typeof saved.tileX === 'number' &&
      typeof saved.tileY === 'number';
    const startX = useSavedPos
      ? saved.tileX! * TILE_SIZE + 16
      : this.cfg.playerStartTile.x * TILE_SIZE + 16;
    const startY = useSavedPos
      ? saved.tileY! * TILE_SIZE
      : this.cfg.playerStartTile.y * TILE_SIZE;

    this.safeRespawnPos = { x: startX, y: startY };

    const heroClass =
      (this.registry.get('heroClass') as HeroClassId | undefined) || 'yodha';
    const equipped =
      (this.registry.get('equippedGear') as EquippedGear | undefined) || {};
    const bonusAttrs =
      (this.registry.get('bonusAttributes') as Partial<HeroAttributes> | undefined) || {};

    this.player = new Player(this, startX, startY, heroClass);
    this.player.enablePlatformerMode();
    this.player.setBonusAttributes(bonusAttrs);
    this.player.setEquippedGear(equipped);
    this.player.restoreProgress(saved || undefined);

    const compReg = this.registry.get('activeCompanion') as
      | { id: CompanionId; level: number }
      | null
      | undefined;
    if (compReg) {
      this.companion = new Companion(
        this,
        compReg.id,
        compReg.level,
        startX - 28,
        startY - 16,
      );
    }
  }

  private setupCamera(worldW: number, worldH: number): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, worldW, worldH);
    cam.startFollow(this.player, true, 0.12, 0.12);
    cam.setFollowOffset(-40, 20);
    cam.setZoom(1.4);
    cam.setRoundPixels(true);

    this.input.on(
      'wheel',
      (_p: Phaser.Input.Pointer, _o: unknown[], _dx: number, dy: number) => {
        const next = Phaser.Math.Clamp(cam.zoom + (dy < 0 ? 0.12 : -0.12), 0.75, 2.0);
        cam.setZoom(next);
      },
    );
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.solidColliders);
    this.physics.add.collider(this.player, this.oneWayColliders);
    this.physics.add.collider(this.player, this.npcGroup);
    this.physics.add.collider(this.npcGroup, this.solidColliders);
    this.physics.add.collider(this.npcGroup, this.oneWayColliders);
    this.physics.add.collider(this.enemies, this.solidColliders);
    this.physics.add.collider(this.enemies, this.oneWayColliders);

    this.physics.add.overlap(this.player, this.collectibles, (_p, obj) => {
      const item = obj as CollectibleSprite;
      if (!item.active) return;
      const kind = item.collectKind;
      const amount = item.collectAmount;
      const ix = item.x;
      const iy = item.y;
      item.destroy();
      SoundEngine.playCoin();

      if (kind === 'heart') {
        this.player.heal(25);
        this.showFloatingText(ix, iy - 10, '+25 HP', '#f43f5e');
      } else if (kind === 'gem') {
        EventBus.emitTyped(GameEvents.COLLECTIBLE_PICKED, { kind: 'coin', amount: 25 });
        this.player.gainXp(15);
        this.showFloatingText(ix, iy - 10, '+25 Coins +15 XP', '#fb7185');
      } else if (kind === 'apple') {
        this.player.heal(10);
        this.player.gainXp(8);
        this.showFloatingText(ix, iy - 10, '+10 HP +8 XP', '#fca5a5');
      } else {
        EventBus.emitTyped(GameEvents.COLLECTIBLE_PICKED, { kind, amount });
        this.showFloatingText(
          ix,
          iy - 10,
          kind === 'coin' ? `+${amount} Coins` : '+1 Healing Herb',
          kind === 'coin' ? '#fde047' : '#86efac',
        );
      }
    });

    const handleDamage = (dmg: number) => this.handlePlayerHazardDamage(dmg);

    this.physics.add.overlap(this.player, this.enemies, (_p, obj) => {
      const enemy = obj as Enemy;
      const now = this.time.now;
      if (!enemy.active || this.player.isInputLocked() || now < this.nextEnemyContactAt) return;
      this.nextEnemyContactAt = now + 750;
      const roll = rollD20Attack({
        attackMod: enemy.attackBonus,
        targetAc: this.player.ac,
        baseDamage: enemy.contactDamage,
      });
      if (!roll.hit) {
        this.showFloatingText(this.player.x, this.player.y - 32, `DODGE! (AC ${this.player.ac})`, '#38bdf8');
        return;
      }
      handleDamage(roll.damage);
    });

    this.physics.add.overlap(this.player, this.traps, () => {
      const now = this.time.now;
      if (this.player.isInputLocked() || now < this.nextTrapCheckAt) return;
      this.nextTrapCheckAt = now + 650;
      const save = rollSavingThrow(this.player.dexMod, 12);
      handleDamage(save.success ? 4 : 12);
    });
  }

  private setKeyboardLocked(locked: boolean): void {
    this.player.setInputLocked(locked);
    if (!this.input.keyboard) return;
    this.input.keyboard.resetKeys();
    this.input.keyboard.enabled = !locked;
    if (locked) {
      this.input.keyboard.clearCaptures();
    } else {
      this.input.keyboard.addCapture([
        Phaser.Input.Keyboard.KeyCodes.W,
        Phaser.Input.Keyboard.KeyCodes.A,
        Phaser.Input.Keyboard.KeyCodes.S,
        Phaser.Input.Keyboard.KeyCodes.D,
        Phaser.Input.Keyboard.KeyCodes.K,
        Phaser.Input.Keyboard.KeyCodes.F,
        Phaser.Input.Keyboard.KeyCodes.E,
        Phaser.Input.Keyboard.KeyCodes.SPACE,
        Phaser.Input.Keyboard.KeyCodes.Q,
        Phaser.Input.Keyboard.KeyCodes.UP,
        Phaser.Input.Keyboard.KeyCodes.DOWN,
        Phaser.Input.Keyboard.KeyCodes.LEFT,
        Phaser.Input.Keyboard.KeyCodes.RIGHT,
      ]);
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    }
  }

  private setupInputAndEvents(): void {
    if (this.input.keyboard) {
      const eKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      const spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      const fKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
      const qKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Q);

      eKey.on('down', () => this.tryInteract());
      spaceKey.on('down', () => this.performAttack(false));
      fKey.on('down', () => this.performAttack(false));
      qKey.on('down', () => this.performAttack(true));
    }

    const onLockInput = ({ locked }: { locked: boolean }) => this.setKeyboardLocked(locked);
    const onGateUnlocked = () => {
      this.gateUnlocked = true;
    };
    const onHeal = ({ amount }: { amount: number }) => {
      this.player.heal(amount);
      this.showFloatingText(this.player.x, this.player.y - 32, `+${amount} HP`, '#86efac');
    };
    const onRespawn = () => {
      this.player.resetAt(this.safeRespawnPos.x, this.safeRespawnPos.y);
      this.setKeyboardLocked(false);
    };
    const onXpGained = ({ amount, source }: { amount: number; source: string }) => {
      const leveledUp = this.player.gainXp(amount);
      EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
        text: `${source}: +${amount} XP${leveledUp ? ` — LEVEL UP (Lv.${this.player.level})!` : '.'}`,
        tone: leveledUp ? 'crit' : 'info',
      });
    };
    const onEquipmentChanged = ({ equipped }: { equipped: EquippedGear }) => {
      this.registry.set('equippedGear', equipped);
      this.player.setEquippedGear(equipped);
    };
    const onAttributesChanged = ({ bonusAttributes }: { bonusAttributes: Partial<HeroAttributes> }) => {
      this.registry.set('bonusAttributes', bonusAttributes);
      this.player.setBonusAttributes(bonusAttributes);
    };
    const onCameraZoom = ({ delta, zoom }: { delta?: number; zoom?: number }) => {
      const cam = this.cameras.main;
      const target = typeof zoom === 'number' ? zoom : cam.zoom + (delta || 0);
      cam.setZoom(Phaser.Math.Clamp(target, 0.75, 2.0));
    };

    const onCompanionChanged = (payload: {
      companionId: CompanionId | null;
      level: number;
    }) => {
      this.registry.set(
        'activeCompanion',
        payload.companionId
          ? { id: payload.companionId, level: payload.level }
          : null,
      );
      if (this.companion) {
        this.companion.destroy();
        this.companion = null;
      }
      if (payload.companionId && this.player) {
        this.companion = new Companion(
          this,
          payload.companionId,
          payload.level,
          this.player.x - 28,
          this.player.y - 16,
        );
      }
    };

    const onVirtualInput = (patch: Partial<import('../../types/game').VirtualInputState>) => {
      this.player.setVirtualInput(patch);
    };

    const onVirtualAction = ({ action }: { action: 'attack' | 'special' | 'interact' }) => {
      if (action === 'attack') this.performAttack(false);
      else if (action === 'special') this.performAttack(true);
      else this.tryInteract();
    };

    const onControlSettingsChanged = (cfg: import('../../types/game').ControlSettings) => {
      this.player.setGamepadEnabled(cfg.gamepadEnabled);
    };

    EventBus.onTyped(GameEvents.WORLD_LOCK_INPUT, onLockInput);
    EventBus.onTyped(GameEvents.GATE_UNLOCKED, onGateUnlocked);
    EventBus.onTyped(GameEvents.PLAYER_HEAL, onHeal);
    EventBus.onTyped(GameEvents.PLAYER_RESPAWN, onRespawn);
    EventBus.onTyped(GameEvents.XP_GAINED, onXpGained);
    EventBus.onTyped(GameEvents.EQUIPMENT_CHANGED, onEquipmentChanged);
    EventBus.onTyped(GameEvents.ATTRIBUTES_CHANGED, onAttributesChanged);
    EventBus.onTyped(GameEvents.CAMERA_ZOOM, onCameraZoom);
    EventBus.onTyped(GameEvents.COMPANION_CHANGED, onCompanionChanged);
    EventBus.onTyped(GameEvents.VIRTUAL_INPUT, onVirtualInput);
    EventBus.onTyped(GameEvents.VIRTUAL_ACTION, onVirtualAction);
    EventBus.onTyped(GameEvents.CONTROL_SETTINGS_CHANGED, onControlSettingsChanged);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      EventBus.offTyped(GameEvents.WORLD_LOCK_INPUT, onLockInput);
      EventBus.offTyped(GameEvents.GATE_UNLOCKED, onGateUnlocked);
      EventBus.offTyped(GameEvents.PLAYER_HEAL, onHeal);
      EventBus.offTyped(GameEvents.PLAYER_RESPAWN, onRespawn);
      EventBus.offTyped(GameEvents.XP_GAINED, onXpGained);
      EventBus.offTyped(GameEvents.EQUIPMENT_CHANGED, onEquipmentChanged);
      EventBus.offTyped(GameEvents.ATTRIBUTES_CHANGED, onAttributesChanged);
      EventBus.offTyped(GameEvents.CAMERA_ZOOM, onCameraZoom);
      EventBus.offTyped(GameEvents.COMPANION_CHANGED, onCompanionChanged);
      EventBus.offTyped(GameEvents.VIRTUAL_INPUT, onVirtualInput);
      EventBus.offTyped(GameEvents.VIRTUAL_ACTION, onVirtualAction);
      EventBus.offTyped(GameEvents.CONTROL_SETTINGS_CHANGED, onControlSettingsChanged);
    });
  }

  private performAttack(isSpecial: boolean): void {
    const now = this.time.now;
    const weapon = getWeaponCombatProfile(this.player.equippedGear);

    if (isSpecial) {
      if (!this.player.canUseSpecial(now)) return;
      this.player.markSpecialUsed(now);
      SoundEngine.playSpecial();
      EventBus.emitTyped(GameEvents.TUTORIAL_ACTION, { action: 'specialUsed' });
      const ring = this.add
        .circle(this.player.x, this.player.y - 8, 18, 0xf59e0b, 0.35)
        .setStrokeStyle(3, 0xfef08a)
        .setDepth(9998);
      this.tweens.add({
        targets: ring,
        radius: 88,
        alpha: 0,
        duration: 280,
        onComplete: () => ring.destroy(),
      });
      this.damageRadius(
        this.player.x,
        this.player.y,
        92,
        this.player.specialBaseDamage,
        weapon.critThreshold,
        weapon.knockback * 1.2,
      );
      return;
    }

    if (!this.player.canAttack(now)) return;
    this.player.markAttackUsed(now, weapon.cooldownMs);
    this.player.playPlatformerAttack(now);
    SoundEngine.playAttack();
    EventBus.emitTyped(GameEvents.TUTORIAL_ACTION, { action: 'attacked' });

    const dir = this.player.getFacing() === 'left' ? -1 : 1;

    if (
      weapon.style === 'bow' ||
      weapon.style === 'fire_staff' ||
      weapon.style === 'thunder_staff'
    ) {
      const tex =
        weapon.style === 'bow'
          ? 'fx_arrow'
          : weapon.style === 'fire_staff'
            ? 'fx_fire'
            : 'fx_lightning';
      const speed =
        weapon.style === 'thunder_staff'
          ? 520
          : weapon.style === 'bow'
            ? 440
            : 360;
      const proj = this.physics.add
        .image(this.player.x + dir * 20, this.player.y - 12, tex)
        .setFlipX(dir < 0)
        .setDepth(9999);
      const pBody = proj.body as Phaser.Physics.Arcade.Body;
      pBody.setAllowGravity(weapon.style === 'bow');
      if (weapon.style === 'bow') pBody.setGravityY(140);
      proj.setVelocityX(dir * speed);

      let hitDone = false;
      this.physics.add.overlap(proj, this.enemies, (_p, obj) => {
        if (hitDone) return;
        const enemy = obj as Enemy;
        if (!enemy.active) return;
        hitDone = true;
        this.applyWeaponHit(
          enemy,
          this.player.meleeBaseDamage,
          weapon.critThreshold,
          weapon.knockback,
        );
        if (weapon.style === 'fire_staff') {
          this.damageRadius(
            proj.x,
            proj.y,
            56,
            Math.round(this.player.meleeBaseDamage * 0.6),
            20,
            0.8,
          );
        }
        proj.destroy();
      });
      this.physics.add.collider(proj, this.solidColliders, () => {
        if (!hitDone) {
          hitDone = true;
          proj.destroy();
        }
      });
      this.time.delayedCall(900, () => {
        if (proj.active) proj.destroy();
      });
      return;
    }

    const sx = this.player.x + dir * Math.min(36, weapon.range * 0.55);
    const sy = this.player.y - 8;
    const slashTex =
      weapon.style === 'heavy' || weapon.style === 'relic'
        ? 'fx_heavy_slash'
        : 'fx_slash';
    const slash = this.add
      .image(sx, sy, slashTex)
      .setFlipX(dir < 0)
      .setDepth(9999);
    if (weapon.style === 'relic') slash.setTint(0xfde047);
    if (weapon.style === 'dual') slash.setTint(0x38bdf8);
    this.tweens.add({
      targets: slash,
      alpha: 0,
      scale: weapon.style === 'heavy' ? 1.4 : 1.2,
      duration: 160,
      onComplete: () => slash.destroy(),
    });
    this.damageRadius(
      sx,
      sy,
      weapon.range,
      this.player.meleeBaseDamage,
      weapon.critThreshold,
      weapon.knockback,
    );
  }

  private applyWeaponHit(
    enemy: Enemy,
    baseDamage: number,
    critThreshold: number,
    knockbackMult: number,
  ): void {
    const roll = rollD20Attack({
      attackMod: this.player.attackBonus,
      targetAc: enemy.ac,
      baseDamage,
      critThreshold,
    });
    if (!roll.hit) {
      this.showFloatingText(enemy.x, enemy.y - 26, `MISS (${roll.total})`, '#94a3b8');
      return;
    }
    enemy.takeDamage(roll.damage, this.player.x, this.player.y, knockbackMult);
    SoundEngine.playHit();
    this.showFloatingText(
      enemy.x,
      enemy.y - 26,
      roll.isCrit ? `CRIT ${roll.damage}!` : `-${roll.damage}`,
      roll.isCrit ? '#fde047' : '#f97316',
    );
  }

  private damageRadius(
    cx: number,
    cy: number,
    radius: number,
    baseDamage: number,
    critThreshold = 20,
    knockbackMult = 1.0,
  ): void {
    for (const child of this.enemies.getChildren()) {
      const enemy = child as Enemy;
      if (!enemy.active) continue;
      if (Phaser.Math.Distance.Between(cx, cy, enemy.x, enemy.y) <= radius) {
        this.applyWeaponHit(enemy, baseDamage, critThreshold, knockbackMult);
      }
    }
  }

  private tryInteract(): void {
    if (this.nearTacticalShrine && !this.activeNpcId && this.cfg.tacticalShrineTile) {
      this.setKeyboardLocked(true);
      SoundEngine.playInteract();
      EventBus.emitTyped(GameEvents.ENTER_TACTICAL_ARENA, {
        encounterId: this.cfg.tacticalShrineTile.encounterId,
      });
      return;
    }

    for (const ch of this.chests) {
      if (ch.opened) continue;
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, ch.sprite.x, ch.sprite.y) <= 56) {
        ch.opened = true;
        ch.sprite.setAlpha(0.45);
        SoundEngine.playCoin();
        EventBus.emitTyped(GameEvents.COLLECTIBLE_PICKED, { kind: 'coin', amount: ch.coins });
        EventBus.emitTyped(GameEvents.XP_GAINED, { amount: 20, source: 'Opened Treasure Chest' });
        if (ch.rewardItemId) {
          SoundEngine.playLoot();
          EventBus.emitTyped(GameEvents.ITEM_LOOTED, {
            itemId: ch.rewardItemId,
            source: 'Secret Chest',
          });
        }
        this.showFloatingText(
          ch.sprite.x,
          ch.sprite.y - 20,
          ch.rewardItemId ? `+${ch.coins}c & Weapon!` : `+${ch.coins} Coins!`,
          '#fde047',
        );
        return;
      }
    }

    if (this.activeNpcId) {
      const npc = this.npcs.find((n) => n.profile.id === this.activeNpcId);
      if (npc) {
        this.setKeyboardLocked(true);
        SoundEngine.playInteract();
        EventBus.emitTyped(GameEvents.NPC_INTERACT, npc.profile);
        return;
      }
    }

    if (this.trapSystem.tryTriggerLever(this.player, this.time.now)) {
      this.showFloatingText(this.player.x, this.player.y - 28, 'Trap Triggered!', '#fbbf24');
      return;
    }

    const lang = (this.registry.get('language') as LanguageCode | undefined) || 'en';
    void this.exploration.tryInteract(
      this.player,
      this.player.heroClass,
      lang,
      this.companion?.companionId || null,
    );
  }

  private handleCompanionAbility(): void {
    if (!this.companion) return;
    const id = this.companion.companionId;
    const lvBonus = this.companion.level >= 2 ? 1 : 0;

    if (id === 'agni_cub') {
      let nearest: Enemy | null = null;
      let best = 240;
      for (const child of this.enemies.getChildren()) {
        const e = child as Enemy;
        if (!e.active) continue;
        const d = Phaser.Math.Distance.Between(this.companion.x, this.companion.y, e.x, e.y);
        if (d < best) {
          best = d;
          nearest = e;
        }
      }
      if (nearest) {
        const dmg = 8 + lvBonus * 6;
        nearest.takeDamage(dmg, this.companion.x, this.companion.y, 0.5);
        this.showFloatingText(nearest.x, nearest.y - 24, `Agni Spark -${dmg}`, '#f97316');
      }
    } else if (id === 'lotus_fairy') {
      if (this.player.health < this.player.maxHealth) {
        const heal = 4 + lvBonus * 4;
        this.player.heal(heal);
        this.showFloatingText(this.player.x, this.player.y - 34, `+${heal} HP (Lotus)`, '#4ade80');
      }
    } else if (id === 'vayu_bird') {
      for (const ch of this.chests) {
        if (!ch.opened && Phaser.Math.Distance.Between(this.player.x, this.player.y, ch.sprite.x, ch.sprite.y) <= 460) {
          this.showFloatingText(ch.sprite.x, ch.sprite.y - 24, 'Vayu Sense: Chest!', '#38bdf8');
          break;
        }
      }
    }
  }

  private handlePlayerHazardDamage(dmg: number, label?: string): void {
    if (this.player.isInputLocked()) return;
    const hit = this.player.takeDamage(dmg, this.time.now);
    if (!hit) return;
    if (label) SoundEngine.playTrap();
    else SoundEngine.playHit();
    this.showFloatingText(
      this.player.x,
      this.player.y - 32,
      label || `-${dmg} HP`,
      '#f87171',
    );
    EventBus.emitTyped(GameEvents.PLAYER_DAMAGED, {
      health: this.player.health,
      maxHealth: this.player.maxHealth,
    });
    if (this.player.health <= 0) {
      this.setKeyboardLocked(true);
      EventBus.emitTyped(GameEvents.PLAYER_GAME_OVER);
    }
  }

  private showFloatingText(x: number, y: number, text: string, color: string): void {
    const lbl = this.add
      .text(x, y, text, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color,
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(10001);
    this.tweens.add({
      targets: lbl,
      y: y - 22,
      alpha: 0,
      duration: 750,
      onComplete: () => lbl.destroy(),
    });
  }

  update(time: number): void {
    const onLadder = this.physics.overlap(this.player, this.ladderZones);
    this.player.setOnLadder(onLadder);
    this.player.update();
    this.exploration.updateLandmarks(this.player);
    this.trapSystem.update(time, this.player, this.enemies, (dmg, label) =>
      this.handlePlayerHazardDamage(dmg, label),
    );

    if (this.companion && !this.player.isInputLocked()) {
      const triggered = this.companion.updateFollow(
        time,
        this.player.x,
        this.player.y,
        this.player.getFacing() === 'left',
      );
      if (triggered) {
        this.handleCompanionAbility();
      }
    }

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (body?.blocked.down) {
      this.safeRespawnPos = { x: this.player.x, y: this.player.y - 4 };
    }

    if (Math.abs(body?.velocity.x || 0) > 25) {
      EventBus.emitTyped(GameEvents.TUTORIAL_ACTION, { action: 'moved' });
    }

    // Pit fall recovery (surface chasms y=24.5..26.5 or bottom of world)
    const worldH = this.cfg.rows * TILE_SIZE;
    const fellSurfacePit =
      this.player.y > 24.5 * TILE_SIZE && this.player.y < 26.8 * TILE_SIZE;
    if ((fellSurfacePit || this.player.y > worldH + 24) && !this.player.isInputLocked()) {
      const hit = this.player.takeDamage(15, time);
      if (hit) {
        SoundEngine.playHit();
        this.showFloatingText(this.player.x, worldH - 20, 'PIT FALL -15 HP', '#f87171');
      }
      if (this.player.health <= 0) {
        this.setKeyboardLocked(true);
        EventBus.emitTyped(GameEvents.PLAYER_GAME_OVER);
      } else {
        this.player.setPosition(this.safeRespawnPos.x, this.safeRespawnPos.y);
        this.player.setVelocity(0, 0);
      }
    }

    if (this.cfg.tacticalShrineTile) {
      const st = this.cfg.tacticalShrineTile;
      const d = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        st.x * TILE_SIZE + 16,
        st.y * TILE_SIZE,
      );
      this.nearTacticalShrine = d <= 64;
      this.tacticalPrompt?.setVisible(this.nearTacticalShrine);
    }

    let closest: NPC | null = null;
    let bestDist = INTERACT_RADIUS;
    const locked = this.player.isInputLocked();
    for (const npc of this.npcs) {
      const d = npc.distanceTo(this.player.x, this.player.y);
      npc.setPromptVisible(d <= INTERACT_RADIUS);
      if (d <= INTERACT_RADIUS && d < bestDist) {
        bestDist = d;
        closest = npc;
      }
      npc.updateAI(
        time,
        this.player.x,
        this.player.y,
        locked || this.activeNpcId === npc.profile.id || d <= INTERACT_RADIUS + 12,
      );
    }

    const nextId = closest ? closest.profile.id : null;
    if (nextId !== this.activeNpcId) {
      if (this.activeNpcId) {
        EventBus.emitTyped(GameEvents.NPC_PROXIMITY_EXIT, { npcId: this.activeNpcId });
      }
      this.activeNpcId = nextId;
      if (closest) {
        this.activeExplorePrompt = null;
        EventBus.emitTyped(GameEvents.NPC_PROXIMITY_ENTER, {
          npcId: closest.profile.id,
          npcName: closest.profile.name,
          npcTitle: closest.profile.title,
          promptText: `Press [E] to speak with ${closest.profile.name}`,
        });
      }
    }

    if (!closest) {
      let prompt =
        this.trapSystem.getNearestLeverPrompt(this.player) ||
        this.exploration.getNearestPrompt(this.player);
      if (!prompt) {
        for (const ch of this.chests) {
          if (!ch.opened && Phaser.Math.Distance.Between(this.player.x, this.player.y, ch.sprite.x, ch.sprite.y) <= 56) {
            prompt = 'Press [E] to open Treasure Chest';
            break;
          }
        }
      }
      if (prompt !== this.activeExplorePrompt) {
        this.activeExplorePrompt = prompt;
        if (prompt) {
          EventBus.emitTyped(GameEvents.NPC_PROXIMITY_ENTER, {
            npcId: 'explore',
            npcName: 'Exploration',
            npcTitle: 'D20 Check',
            promptText: prompt,
          });
        } else {
          EventBus.emitTyped(GameEvents.NPC_PROXIMITY_EXIT, { npcId: 'explore' });
        }
      }
    }

    // Exit Gate check
    const gx = this.cfg.exitGateTile.x * TILE_SIZE + 16;
    const gy = this.cfg.exitGateTile.y * TILE_SIZE;
    if (
      !this.transitionCooldown &&
      Phaser.Math.Distance.Between(this.player.x, this.player.y, gx, gy) <= 52
    ) {
      const aliveEnemies = this.enemies.getChildren().filter((e) => e.active).length;
      if (this.cfg.regionId === 'forgotten_village' && !this.gateUnlocked) {
        this.transitionCooldown = true;
        EventBus.emitTyped(GameEvents.REGION_TRANSITION_LOCKED, {
          targetRegion: 'Temple of Echoes',
          reason: 'Solve Elder Aranya’s trial riddle to earn the Ancient Gate Key!',
        });
        this.time.delayedCall(2500, () => {
          this.transitionCooldown = false;
        });
      } else if (this.cfg.exitGateTile.requiresBossKill && aliveEnemies > 0) {
        this.transitionCooldown = true;
        EventBus.emitTyped(GameEvents.REGION_TRANSITION_LOCKED, {
          targetRegion: 'Citadel Crown',
          reason: `Defeat the Sky Guardian and remaining foes (${aliveEnemies} left)!`,
        });
        this.time.delayedCall(2500, () => {
          this.transitionCooldown = false;
        });
      } else if (this.cfg.nextSceneKey) {
        this.transitionCooldown = true;
        this.setKeyboardLocked(true);
        const nextRegion: RegionId =
          this.cfg.nextSceneKey === 'TempleOfEchoesScene'
            ? 'temple_of_echoes'
            : this.cfg.nextSceneKey === 'DesertKingdomScene'
              ? 'desert_kingdom'
              : 'sky_citadel';
        EventBus.emitTyped(GameEvents.REALM_TRANSITIONING, { targetRegionId: nextRegion });
        this.cameras.main.fadeOut(320, 0, 0, 0);
        this.time.delayedCall(650, () => {
          EventBus.emitTyped(GameEvents.REALM_TRANSITIONING, { targetRegionId: null });
          this.scene.start(this.cfg.nextSceneKey!);
        });
        return;
      } else {
        this.transitionCooldown = true;
        this.setKeyboardLocked(true);
        EventBus.emitTyped(GameEvents.REALM_COMPLETED, { regionId: this.cfg.regionId });
      }
    }

    if (!locked) {
      let activeBoss: Enemy | null = null;
      for (const child of this.enemies.getChildren()) {
        const enemy = child as Enemy;
        if (
          enemy.active &&
          (enemy.kind === 'boss' ||
            enemy.kind === 'dragon_boss' ||
            enemy.kind === 'knight_boss')
        ) {
          activeBoss = enemy;
        }
        if (Phaser.Math.Distance.Between(enemy.x, enemy.y, this.player.x, this.player.y) <= 780) {
          enemy.updateAI(time, this.player.x, this.player.y);
        }
        if (
          enemy.active &&
          enemy.kind === 'boss' &&
          time >= this.nextBossAoeAt &&
          Phaser.Math.Distance.Between(enemy.x, enemy.y, this.player.x, this.player.y) <= 240
        ) {
          const snap = enemy.getHpSnapshot();
          this.nextBossAoeAt = time + (snap.enraged ? 2100 : 3200);
          const dmg = 14;
          const hit = this.player.takeDamage(dmg, time);
          if (hit) {
            SoundEngine.playHit();
            this.showFloatingText(this.player.x, this.player.y - 32, `SKY BLAST -${dmg}`, '#f43f5e');
          }
        }
      }
      if (activeBoss) {
        const snap = activeBoss.getHpSnapshot();
        const dist = Phaser.Math.Distance.Between(activeBoss.x, activeBoss.y, this.player.x, this.player.y);
        const bossName =
          activeBoss.kind === 'dragon_boss'
            ? 'Agni Wyrm Dragon'
            : activeBoss.kind === 'knight_boss'
              ? 'Crowned Warlord'
              : 'Sky Guardian';
        EventBus.emitTyped(
          GameEvents.BOSS_HUD_UPDATE,
          dist <= 480
            ? { name: bossName, hp: snap.hp, maxHp: snap.maxHp, enraged: snap.enraged }
            : null,
        );
      } else {
        EventBus.emitTyped(GameEvents.BOSS_HUD_UPDATE, null);
      }
    }

    if (time - this.lastHudEmit > 100) {
      this.lastHudEmit = time;
      EventBus.emitTyped(GameEvents.PLAYER_HUD_UPDATE, {
        regionId: this.cfg.regionId,
        regionName: REGIONS[this.cfg.regionId].name,
        health: this.player.health,
        maxHealth: this.player.maxHealth,
        ac: this.player.ac,
        coins: 0,
        tileX: Math.floor(this.player.x / TILE_SIZE),
        tileY: Math.floor(this.player.y / TILE_SIZE),
        heroClass: this.player.heroClass,
        level: this.player.level,
        xp: this.player.xp,
        xpToNext: this.player.xpToNext,
      });
    }

    if (time - this.lastMinimapEmit > 250) {
      this.lastMinimapEmit = time;
      const discovered = new Set(this.exploration.getDiscoveredLandmarks());
      const markers: MinimapMarker[] = [
        ...this.cfg.npcs.map((n) => ({
          id: n.id,
          label: n.name,
          tileX: Math.floor(n.x / TILE_SIZE),
          tileY: Math.floor(n.y / TILE_SIZE),
          kind: 'npc' as const,
        })),
        ...this.cfg.landmarks.map((lm) => ({
          id: lm.id,
          label: lm.name,
          tileX: lm.tileX,
          tileY: lm.tileY,
          kind: 'landmark' as const,
          discovered: discovered.has(lm.id),
        })),
        {
          id: 'realm_exit',
          label: 'Realm Gate',
          tileX: this.cfg.exitGateTile.x,
          tileY: this.cfg.exitGateTile.y,
          kind: 'gate',
        },
      ];
      EventBus.emitTyped(GameEvents.MINIMAP_UPDATE, {
        regionId: this.cfg.regionId,
        cols: this.cfg.cols,
        rows: this.cfg.rows,
        playerTileX: Math.floor(this.player.x / TILE_SIZE),
        playerTileY: Math.floor(this.player.y / TILE_SIZE),
        zoom: this.cameras.main.zoom,
        markers,
        terrainSample: this.terrainSample,
        discoveredLandmarks: Array.from(discovered),
      });
    }
  }
}
