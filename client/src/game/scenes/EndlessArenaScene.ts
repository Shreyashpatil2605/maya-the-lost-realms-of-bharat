import Phaser from 'phaser';
import { SoundEngine } from '../../audio/SoundEngine';
import type {
  ChallengeModeId,
  EquippedGear,
  HeroAttributes,
  HeroClassId,
} from '../../types/game';
import { getWeaponCombatProfile } from '../data/equipment';
import { Enemy, type EnemyKind } from '../entities/Enemy';
import { Player } from '../entities/Player';
import { EventBus, GameEvents } from '../EventBus';
import { rollD20Attack } from '../systems/d20Rules';
import { TILE_SIZE } from '../textures/PixelArtGenerator';

export class EndlessArenaScene extends Phaser.Scene {
  private player!: Player;
  private enemies!: Phaser.Physics.Arcade.Group;
  private solidColliders!: Phaser.Physics.Arcade.StaticGroup;
  private oneWayColliders!: Phaser.Physics.Arcade.StaticGroup;
  private mode: ChallengeModeId = 'endless';
  private wave = 1;
  private kills = 0;
  private startedAt = 0;
  private status: 'active' | 'victory' | 'defeat' = 'active';
  private lastHudEmit = 0;
  private chests: Array<{ sprite: Phaser.GameObjects.Image; coins: number; opened: boolean }> = [];

  constructor() {
    super({ key: 'EndlessArenaScene' });
  }

  create(): void {
    this.mode =
      (this.registry.get('challengeMode') as ChallengeModeId | undefined) || 'endless';
    this.wave = 1;
    this.kills = 0;
    this.startedAt = this.time.now;
    this.status = 'active';
    this.chests = [];

    const worldW = 60 * TILE_SIZE;
    const worldH = 22 * TILE_SIZE;
    this.physics.world.setBounds(0, 0, worldW, worldH);

    this.solidColliders = this.physics.add.staticGroup();
    this.oneWayColliders = this.physics.add.staticGroup();
    this.enemies = this.physics.add.group();

    const bg = this.add.graphics().setScrollFactor(0).setDepth(-20);
    bg.fillGradientStyle(0x111827, 0x111827, 0x3b0764, 0x3b0764, 1);
    bg.fillRect(0, 0, 1280, 720);

    const rt = this.add.renderTexture(0, 0, worldW, worldH).setOrigin(0, 0).setDepth(0);
    for (let r = 18; r < 22; r++) {
      const tex = r === 18 ? 'plat_temple_top' : 'plat_temple_fill';
      for (let c = 0; c < 60; c++) {
        rt.drawFrame(tex, undefined, c * TILE_SIZE, r * TILE_SIZE);
      }
    }
    const groundZone = this.add.zone(worldW / 2, 20 * TILE_SIZE, worldW, 4 * TILE_SIZE);
    this.physics.add.existing(groundZone, true);
    this.solidColliders.add(groundZone);

    // Procedural elevated platforms
    const platformLayouts = [
      { x: 10, y: 14, w: 8 },
      { x: 24, y: 12, w: 10 },
      { x: 40, y: 14, w: 8 },
      { x: 17, y: 9, w: 6 },
      { x: 35, y: 9, w: 6 },
    ];
    for (const p of platformLayouts) {
      for (let c = 0; c < p.w; c++) {
        rt.drawFrame('tile_platform_stone', undefined, (p.x + c) * TILE_SIZE, p.y * TILE_SIZE);
      }
      const pz = this.add.zone(
        (p.x + p.w / 2) * TILE_SIZE,
        p.y * TILE_SIZE + 8,
        p.w * TILE_SIZE,
        16,
      );
      this.physics.add.existing(pz, true);
      const b = pz.body as Phaser.Physics.Arcade.StaticBody;
      b.checkCollision.down = false;
      b.checkCollision.left = false;
      b.checkCollision.right = false;
      this.oneWayColliders.add(pz);
    }

    const heroClass = (this.registry.get('heroClass') as HeroClassId | undefined) || 'yodha';
    const equipped = (this.registry.get('equippedGear') as EquippedGear | undefined) || {};
    const bonusAttrs = (this.registry.get('bonusAttributes') as Partial<HeroAttributes> | undefined) || {};

    this.player = new Player(this, 8 * TILE_SIZE, 16 * TILE_SIZE, heroClass);
    this.player.enablePlatformerMode();
    this.player.setBonusAttributes(bonusAttrs);
    this.player.setEquippedGear(equipped);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, worldW, worldH);
    cam.startFollow(this.player, true, 0.12, 0.12);
    cam.setZoom(1.35);

    this.physics.add.collider(this.player, this.solidColliders);
    this.physics.add.collider(this.player, this.oneWayColliders);
    this.physics.add.collider(this.enemies, this.solidColliders);
    this.physics.add.collider(this.enemies, this.oneWayColliders);

    this.physics.add.overlap(this.player, this.enemies, (_p, obj) => {
      const enemy = obj as Enemy;
      if (!enemy.active || this.status !== 'active') return;
      const roll = rollD20Attack({
        attackMod: enemy.attackBonus,
        targetAc: this.player.ac,
        baseDamage: enemy.contactDamage,
      });
      if (!roll.hit) return;
      const dmg = this.mode === 'no_damage' ? this.player.maxHealth : roll.damage;
      if (!this.player.takeDamage(dmg, this.time.now)) return;
      SoundEngine.playHit();
      if (this.player.health <= 0) {
        this.finishRun(false);
      }
    });

    if (this.input.keyboard) {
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
      ]);
      this.input.keyboard.on('keydown-F', () => this.performAttack(false));
      this.input.keyboard.on('keydown-SPACE', () => this.performAttack(false));
      this.input.keyboard.on('keydown-Q', () => this.performAttack(true));
      this.input.keyboard.on('keydown-E', () => this.tryOpenChest());
    }

    this.spawnWave();
  }

  private tryOpenChest(): void {
    for (const ch of this.chests) {
      if (ch.opened) continue;
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, ch.sprite.x, ch.sprite.y) <= 56) {
        ch.opened = true;
        ch.sprite.setAlpha(0.45);
        SoundEngine.playCoin();
        EventBus.emitTyped(GameEvents.COLLECTIBLE_PICKED, { kind: 'coin', amount: ch.coins });
        this.player.heal(25);
        return;
      }
    }
  }

  private spawnWave(): void {
    const count =
      this.mode === 'boss_rush'
        ? 1
        : Math.min(8, 2 + this.wave);
    const pool: EnemyKind[] = ['imp', 'wisp', 'rakshasa'];

    for (let i = 0; i < count; i++) {
      const isBossWave =
        this.mode === 'boss_rush' || (this.wave % 3 === 0 && i === 0);
      const kind: EnemyKind = isBossWave
        ? 'boss'
        : pool[(this.wave + i) % pool.length];
      const spawnX = (18 + ((i * 9 + this.wave * 5) % 36)) * TILE_SIZE;
      const hp = (kind === 'boss' ? 120 : kind === 'rakshasa' ? 55 : 35) + this.wave * 10;

      const enemy = new Enemy(
        this,
        { id: `endless_${this.wave}_${i}`, kind, x: spawnX, y: 15 * TILE_SIZE, hp, isBoss: kind === 'boss' },
        () => {
          this.kills += 1;
          this.player.gainXp(25);
        },
      );
      enemy.enablePlatformerMode();
      this.enemies.add(enemy);
    }

    // Spawn a random treasure chest every wave
    const cx = (12 + ((this.wave * 11) % 36)) * TILE_SIZE;
    const cy = 17 * TILE_SIZE + 18;
    const chest = this.add.image(cx, cy, 'prop_chest').setDepth(70);
    this.chests.push({ sprite: chest, coins: 20 + this.wave * 10, opened: false });
  }

  private performAttack(isSpecial: boolean): void {
    if (this.status !== 'active') return;
    const now = this.time.now;
    const weapon = getWeaponCombatProfile(this.player.equippedGear);
    if (isSpecial) {
      if (!this.player.canUseSpecial(now)) return;
      this.player.markSpecialUsed(now);
      SoundEngine.playSpecial();
      this.hitEnemiesInRadius(this.player.x, this.player.y, 92, this.player.specialBaseDamage, weapon.critThreshold);
    } else {
      if (!this.player.canAttack(now)) return;
      this.player.markAttackUsed(now, weapon.cooldownMs);
      this.player.playPlatformerAttack(now);
      SoundEngine.playAttack();
      const dir = this.player.getFacing() === 'left' ? -1 : 1;
      this.hitEnemiesInRadius(
        this.player.x + dir * 28,
        this.player.y - 8,
        Math.min(90, weapon.range),
        this.player.meleeBaseDamage,
        weapon.critThreshold,
      );
    }
  }

  private hitEnemiesInRadius(
    cx: number,
    cy: number,
    radius: number,
    baseDamage: number,
    critThreshold: number,
  ): void {
    for (const child of this.enemies.getChildren()) {
      const e = child as Enemy;
      if (!e.active) continue;
      if (Phaser.Math.Distance.Between(cx, cy, e.x, e.y) <= radius) {
        const roll = rollD20Attack({
          attackMod: this.player.attackBonus,
          targetAc: e.ac,
          baseDamage,
          critThreshold,
        });
        if (roll.hit) {
          e.takeDamage(roll.damage, this.player.x, this.player.y, 1.1);
          SoundEngine.playHit();
        }
      }
    }
  }

  private finishRun(victory: boolean): void {
    if (this.status !== 'active') return;
    this.status = victory ? 'victory' : 'defeat';
    this.player.setInputLocked(true);
    const durationSec = Math.max(1, Math.round((this.time.now - this.startedAt) / 1000));
    EventBus.emitTyped(GameEvents.ENDLESS_RUN_ENDED, {
      mode: this.mode,
      wavesCleared: victory ? this.wave : Math.max(0, this.wave - 1),
      kills: this.kills,
      durationSec,
      victory,
    });
  }

  update(time: number): void {
    if (this.status !== 'active') return;
    this.player.update();

    const alive = this.enemies.getChildren().filter((e) => e.active);
    for (const child of alive) {
      (child as Enemy).updateAI(time, this.player.x, this.player.y);
    }

    const elapsedSec = Math.round((time - this.startedAt) / 1000);
    if (this.mode === 'time_trial' && elapsedSec > 90) {
      this.finishRun(false);
      return;
    }

    if (alive.length === 0) {
      if (this.mode !== 'endless' && this.wave >= 3) {
        this.finishRun(true);
        return;
      }
      this.wave += 1;
      this.player.heal(15);
      this.spawnWave();
    }

    if (time - this.lastHudEmit > 150) {
      this.lastHudEmit = time;
      EventBus.emitTyped(GameEvents.ENDLESS_STATE_UPDATE, {
        mode: this.mode,
        wave: this.wave,
        kills: this.kills,
        elapsedSec,
        enemiesRemaining: alive.length,
        status: this.status,
      });
    }
  }
}
