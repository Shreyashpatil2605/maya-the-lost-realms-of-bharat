import Phaser from 'phaser';
import { SoundEngine } from '../../audio/SoundEngine';
import {
  HERO_CLASSES,
  type Direction,
  type EquippedGear,
  type HeroAttributes,
  type HeroClassId,
  type VirtualInputState,
} from '../../types/game';
import { sumEquipmentBonuses } from '../data/equipment';
import { getClassDerivedStats } from '../systems/d20Rules';

interface WasdKeys {
  W: Phaser.Input.Keyboard.Key;
  A: Phaser.Input.Keyboard.Key;
  S: Phaser.Input.Keyboard.Key;
  D: Phaser.Input.Keyboard.Key;
}

export class Player extends Phaser.Physics.Arcade.Sprite {
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasd: WasdKeys | null = null;
  private moveSpeed = 165;
  private facing: Direction = 'down';
  private inputLocked = false;

  heroClass: HeroClassId = 'yodha';
  equippedGear: EquippedGear = {};
  bonusAttributes: Partial<HeroAttributes> = {};
  level = 1;
  xp = 0;
  xpToNext = 60;
  health = 116;
  maxHealth = 116;
  ac = 14;
  attackBonus = 5;
  specialAttackBonus = 5;
  dexMod = 1;
  conMod = 2;
  meleeBaseDamage = 19;
  specialBaseDamage = 23;
  private invulnerableUntil = 0;
  private attackCooldownUntil = 0;
  private specialCooldownUntil = 0;

  // Platformer state
  private platformerMode = false;
  private jumpCount = 0;
  private lastGroundedAt = 0;
  private jumpKeyWasDown = false;
  private attackAnimUntil = 0;
  private hurtAnimUntil = 0;
  private isDead = false;
  private onLadder = false;
  private wasGrounded = false;
  private nextJumpTrailAt = 0;
  private jumpKeyK: Phaser.Input.Keyboard.Key | null = null;
  private virtualInput: VirtualInputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
  };
  private gamepadEnabled = true;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    heroClass: HeroClassId = 'yodha',
  ) {
    super(scene, x, y, 'player_sheet', 0);
    this.applyClass(heroClass, true);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5, 0.85);
    this.setCollideWorldBounds(true);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(18, 12);
    body.setOffset(7, 26);

    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      this.wasd = {
        W: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
      this.jumpKeyK = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K);
    }

    this.createAnimations();
  }

  enablePlatformerMode(): void {
    this.platformerMode = true;
    this.facing = 'right';
    this.setOrigin(0.5, 1);
    this.setTexture('player_platform_sheet', 0);
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) {
      body.setGravityY(980);
      body.setMaxVelocity(this.moveSpeed + 25, 620);
      body.setSize(16, 30);
      body.setOffset(8, 10);
    }
  }

  setOnLadder(onLadder: boolean): void {
    this.onLadder = onLadder;
  }

  setVirtualInput(patch: Partial<VirtualInputState>): void {
    this.virtualInput = { ...this.virtualInput, ...patch };
  }

  setGamepadEnabled(enabled: boolean): void {
    this.gamepadEnabled = enabled;
  }

  playPlatformerAttack(now: number): void {
    if (!this.platformerMode) return;
    this.attackAnimUntil = now + 240;
    this.anims.play('plat_attack', true);
  }

  restoreProgress(saved?: {
    level?: number;
    xp?: number;
    xpToNext?: number;
    health?: number;
  }): void {
    if (!saved) return;
    if (typeof saved.level === 'number' && saved.level >= 1) {
      this.level = saved.level;
    }
    if (typeof saved.xp === 'number' && saved.xp >= 0) {
      this.xp = saved.xp;
    }
    if (typeof saved.xpToNext === 'number' && saved.xpToNext > 0) {
      this.xpToNext = saved.xpToNext;
    }
    if (typeof saved.health === 'number' && saved.health > 0) {
      this.health = Math.min(this.maxHealth, saved.health);
    }
  }

  private createAnimations(): void {
    const anims = this.scene.anims;
    const defs: Array<{ key: string; start: number; end: number }> = [
      { key: 'player_walk_down', start: 0, end: 2 },
      { key: 'player_walk_up', start: 3, end: 5 },
      { key: 'player_walk_left', start: 6, end: 8 },
      { key: 'player_walk_right', start: 9, end: 11 },
    ];

    for (const def of defs) {
      if (!anims.exists(def.key)) {
        anims.create({
          key: def.key,
          frames: anims.generateFrameNumbers('player_sheet', {
            start: def.start,
            end: def.end,
          }),
          frameRate: 9,
          repeat: -1,
        });
      }
    }

    const platDefs: Array<{
      key: string;
      start: number;
      end: number;
      frameRate: number;
      repeat: number;
    }> = [
      { key: 'plat_idle', start: 0, end: 1, frameRate: 3, repeat: -1 },
      { key: 'plat_run', start: 2, end: 5, frameRate: 10, repeat: -1 },
      { key: 'plat_jump', start: 6, end: 6, frameRate: 1, repeat: 0 },
      { key: 'plat_fall', start: 7, end: 7, frameRate: 1, repeat: 0 },
      { key: 'plat_attack', start: 8, end: 10, frameRate: 14, repeat: 0 },
      { key: 'plat_hurt', start: 11, end: 11, frameRate: 1, repeat: 0 },
      { key: 'plat_die', start: 12, end: 13, frameRate: 6, repeat: 0 },
    ];
    for (const def of platDefs) {
      if (!anims.exists(def.key)) {
        anims.create({
          key: def.key,
          frames: anims.generateFrameNumbers('player_platform_sheet', {
            start: def.start,
            end: def.end,
          }),
          frameRate: def.frameRate,
          repeat: def.repeat,
        });
      }
    }
  }

  setInputLocked(locked: boolean): void {
    this.inputLocked = locked;
    if (locked) {
      this.setVelocity(0, 0);
      this.stopWalkAnimation();
    }
  }

  isInputLocked(): boolean {
    return this.inputLocked;
  }

  getFacing(): Direction {
    return this.facing;
  }

  applyClass(heroClass: HeroClassId, fullHeal = false): void {
    const def = HERO_CLASSES[heroClass];
    const derived = getClassDerivedStats(heroClass, this.level, this.bonusAttributes);
    const gear = sumEquipmentBonuses(this.equippedGear);
    this.heroClass = heroClass;
    this.maxHealth = derived.maxHealth + gear.maxHpBonus;
    this.ac = derived.ac + gear.acBonus;
    this.attackBonus = derived.attackBonus + gear.attackBonus;
    this.specialAttackBonus = derived.specialAttackBonus + gear.attackBonus;
    this.dexMod = derived.mods.dex;
    this.conMod = derived.mods.con;
    this.moveSpeed = def.moveSpeed;
    this.meleeBaseDamage = derived.meleeDamage + gear.damageBonus;
    this.specialBaseDamage = derived.specialDamage + gear.damageBonus;
    if (fullHeal) {
      this.health = this.maxHealth;
    } else {
      this.health = Math.min(this.health, this.maxHealth);
    }
  }

  setEquippedGear(equipped: EquippedGear): void {
    this.equippedGear = { ...equipped };
    this.applyClass(this.heroClass, false);
  }

  setBonusAttributes(bonus: Partial<HeroAttributes>): void {
    this.bonusAttributes = { ...bonus };
    this.applyClass(this.heroClass, false);
  }

  gainXp(amount: number): boolean {
    this.xp += amount;
    let leveledUp = false;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level += 1;
      this.xpToNext = Math.round(this.xpToNext * 1.5);
      this.applyClass(this.heroClass, true);
      leveledUp = true;
    }
    return leveledUp;
  }

  canAttack(now: number): boolean {
    return !this.inputLocked && now >= this.attackCooldownUntil;
  }

  markAttackUsed(now: number, cooldownMs = 320): void {
    this.attackCooldownUntil = now + cooldownMs;
  }

  canUseSpecial(now: number): boolean {
    return !this.inputLocked && now >= this.specialCooldownUntil;
  }

  markSpecialUsed(now: number): void {
    this.specialCooldownUntil = now + 2200;
  }

  takeDamage(amount: number, now: number): boolean {
    if (now < this.invulnerableUntil || this.health <= 0) return false;
    this.health = Math.max(0, this.health - amount);
    this.invulnerableUntil = now + 900;
    this.hurtAnimUntil = now + 260;

    if (this.platformerMode) {
      if (this.health <= 0) {
        this.isDead = true;
        this.anims.play('plat_die', true);
      } else {
        this.anims.play('plat_hurt', true);
      }
    }

    this.setTintFill(0xef4444);
    this.scene.time.delayedCall(140, () => {
      if (this.active) this.clearTint();
    });
    return true;
  }

  heal(amount: number): void {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  resetAt(x: number, y: number): void {
    this.health = this.maxHealth;
    this.invulnerableUntil = 0;
    this.isDead = false;
    this.jumpCount = 0;
    this.setPosition(x, y);
    this.setVelocity(0, 0);
    this.clearTint();
    this.setInputLocked(false);
  }

  update(): void {
    if (!this.active || !this.body) return;
    if (this.platformerMode) {
      this.updatePlatformer();
      return;
    }
    if (this.inputLocked || !this.cursors || !this.wasd) {
      this.setVelocity(0, 0);
      return;
    }

    let vx = 0;
    let vy = 0;

    if (this.cursors.left.isDown || this.wasd.A.isDown) vx -= 1;
    if (this.cursors.right.isDown || this.wasd.D.isDown) vx += 1;
    if (this.cursors.up.isDown || this.wasd.W.isDown) vy -= 1;
    if (this.cursors.down.isDown || this.wasd.S.isDown) vy += 1;

    if (vx !== 0 && vy !== 0) {
      const inv = 1 / Math.SQRT2;
      vx *= inv;
      vy *= inv;
    }

    this.setVelocity(vx * this.moveSpeed, vy * this.moveSpeed);

    if (vx !== 0 || vy !== 0) {
      if (Math.abs(vx) > Math.abs(vy)) {
        this.facing = vx < 0 ? 'left' : 'right';
      } else {
        this.facing = vy < 0 ? 'up' : 'down';
      }
      this.anims.play(`player_walk_${this.facing}`, true);
    } else {
      this.stopWalkAnimation();
    }

    this.setDepth(this.y);
  }

  private spawnDustPuff(count = 6, spread = 20, maxRadius = 7): void {
    for (let i = 0; i < count; i++) {
      const dot = this.scene.add
        .circle(
          this.x + Phaser.Math.Between(-12, 12),
          this.y - 3,
          Phaser.Math.Between(4, maxRadius),
          0xf8fafc,
          0.85,
        )
        .setDepth(495);
      this.scene.tweens.add({
        targets: dot,
        x: dot.x + Phaser.Math.Between(-spread, spread),
        y: dot.y - Phaser.Math.Between(6, 18),
        alpha: 0,
        scale: 0.35,
        duration: 320,
        onComplete: () => dot.destroy(),
      });
    }
  }

  private spawnJumpTrailDot(): void {
    const dot = this.scene.add
      .circle(
        this.x + Phaser.Math.Between(-4, 4),
        this.y - 6,
        2.2,
        0xf8fafc,
        0.75,
      )
      .setDepth(494);
    this.scene.tweens.add({
      targets: dot,
      alpha: 0,
      scale: 0.4,
      duration: 240,
      onComplete: () => dot.destroy(),
    });
  }

  private stopWalkAnimation(): void {
    this.anims.stop();
    const idleFrames: Record<Direction, number> = {
      down: 0,
      up: 3,
      left: 6,
      right: 9,
    };
    this.setFrame(idleFrames[this.facing]);
  }

  private updatePlatformer(): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const now = this.scene.time.now;
    if (this.isDead) {
      this.setVelocityX(0);
      return;
    }
    if (this.inputLocked || !this.cursors || !this.wasd) {
      this.setVelocityX(0);
      this.setAccelerationX(0);
      if (body.blocked.down) this.anims.play('plat_idle', true);
      return;
    }

    let padLeft = false;
    let padRight = false;
    let padUp = false;
    let padDown = false;
    let padJump = false;
    if (this.gamepadEnabled && typeof navigator !== 'undefined' && navigator.getGamepads) {
      const pad = navigator.getGamepads()[0];
      if (pad) {
        padLeft = (pad.axes[0] || 0) < -0.35 || Boolean(pad.buttons[14]?.pressed);
        padRight = (pad.axes[0] || 0) > 0.35 || Boolean(pad.buttons[15]?.pressed);
        padUp = (pad.axes[1] || 0) < -0.45 || Boolean(pad.buttons[12]?.pressed);
        padDown = (pad.axes[1] || 0) > 0.45 || Boolean(pad.buttons[13]?.pressed);
        padJump = Boolean(pad.buttons[0]?.pressed);
      }
    }

    const leftDown = this.cursors.left.isDown || this.wasd.A.isDown || this.virtualInput.left || padLeft;
    const rightDown = this.cursors.right.isDown || this.wasd.D.isDown || this.virtualInput.right || padRight;
    const upDown = this.cursors.up.isDown || this.wasd.W.isDown || this.virtualInput.up || padUp;
    const downDown = this.cursors.down.isDown || this.wasd.S.isDown || this.virtualInput.down || padDown;
    const jumpDown = upDown || Boolean(this.jumpKeyK?.isDown) || this.virtualInput.jump || padJump;

    const maxSpeed = this.moveSpeed + 20;
    const accel = body.blocked.down ? 1450 : 1050;
    if (leftDown && !rightDown) {
      this.setAccelerationX(-accel);
      this.setDragX(0);
      this.facing = 'left';
      this.setFlipX(true);
    } else if (rightDown && !leftDown) {
      this.setAccelerationX(accel);
      this.setDragX(0);
      this.facing = 'right';
      this.setFlipX(false);
    } else {
      this.setAccelerationX(0);
      this.setDragX(body.blocked.down ? 1650 : 450);
    }
    body.setMaxVelocityX(maxSpeed);

    if (body.blocked.down) {
      if (!this.wasGrounded) {
        this.spawnDustPuff(6, 22, 6);
      }
      this.lastGroundedAt = now;
      this.jumpCount = 0;
    } else if (!this.onLadder && body.velocity.y < 140 && now >= this.nextJumpTrailAt) {
      this.nextJumpTrailAt = now + 48;
      this.spawnJumpTrailDot();
    }
    this.wasGrounded = body.blocked.down;

    // Ladder climbing
    if (this.onLadder && (upDown || downDown)) {
      body.setAllowGravity(false);
      this.setVelocityY(upDown ? -155 : 155);
      this.jumpCount = 0;
    } else {
      body.setAllowGravity(true);
      const justPressedJump = jumpDown && !this.jumpKeyWasDown;
      if (justPressedJump) {
        const canCoyote = now - this.lastGroundedAt <= 110;
        if (body.blocked.down || canCoyote) {
          this.setVelocityY(-430);
          this.jumpCount = 1;
          this.lastGroundedAt = 0;
          SoundEngine.playJump();
          this.spawnDustPuff();
        } else if (this.jumpCount < 2) {
          this.setVelocityY(-385);
          this.jumpCount = 2;
          SoundEngine.playJump();
          this.spawnDustPuff();
        }
      }
    }
    this.jumpKeyWasDown = jumpDown;

    // Animation state machine
    if (now < this.hurtAnimUntil) {
      this.anims.play('plat_hurt', true);
    } else if (now < this.attackAnimUntil) {
      this.anims.play('plat_attack', true);
    } else if (!body.blocked.down && !this.onLadder) {
      this.anims.play(body.velocity.y < 0 ? 'plat_jump' : 'plat_fall', true);
    } else if (Math.abs(body.velocity.x) > 18) {
      this.anims.play('plat_run', true);
    } else {
      this.anims.play('plat_idle', true);
    }

    this.setDepth(500);
  }
}
