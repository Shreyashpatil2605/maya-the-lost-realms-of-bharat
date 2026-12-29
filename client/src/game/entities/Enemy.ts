import Phaser from 'phaser';

export type EnemyKind =
  | 'imp'
  | 'wisp'
  | 'rakshasa'
  | 'boss'
  | 'bat'
  | 'caster'
  | 'knight_boss'
  | 'dragon_boss';

export interface EnemySpawn {
  id: string;
  x: number;
  y: number;
  hp: number;
  isBoss?: boolean;
  kind?: EnemyKind;
}

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  readonly kind: EnemyKind;
  readonly ac: number;
  readonly attackBonus: number;
  readonly contactDamage: number;
  readonly xpReward: number;
  private hp: number;
  private maxHp: number;
  private spawnX: number;
  private spawnY: number;
  private patrolTarget: Phaser.Math.Vector2;
  private nextPatrolAt = 0;
  private hitStunUntil = 0;
  private enraged = false;
  private readonly aggroRadius: number;
  private readonly patrolSpeed: number;
  private chaseSpeed: number;
  private hpBarBg: Phaser.GameObjects.Rectangle;
  private hpBarFill: Phaser.GameObjects.Rectangle;
  private onDefeated?: (enemy: Enemy) => void;
  private platformerMode = false;
  private aiState: 'idle' | 'patrol' | 'chase' | 'attack' | 'return' = 'patrol';
  private patrolDir = 1;
  private attackLungeAt = 0;
  private nextShotAt = 0;
  private onFireProjectile?: (
    x: number,
    y: number,
    vx: number,
    vy: number,
    damage: number,
    tex: string,
  ) => void;

  constructor(
    scene: Phaser.Scene,
    spawn: EnemySpawn,
    onDefeated?: (enemy: Enemy) => void,
  ) {
    const kind: EnemyKind = spawn.kind || (spawn.isBoss ? 'boss' : 'imp');
    const textureMap: Record<EnemyKind, string> = {
      imp: 'enemy_imp_sheet',
      wisp: 'enemy_wisp',
      rakshasa: 'enemy_rakshasa',
      boss: 'boss_sky_guardian',
      bat: 'enemy_bat_sheet',
      caster: 'enemy_caster_sheet',
      knight_boss: 'boss_knight_sheet',
      dragon_boss: 'boss_dragon',
    };

    super(scene, spawn.x, spawn.y, textureMap[kind], 0);
    this.kind = kind;
    this.hp = spawn.hp;
    this.maxHp = spawn.hp;
    this.spawnX = spawn.x;
    this.spawnY = spawn.y;
    this.patrolTarget = new Phaser.Math.Vector2(spawn.x, spawn.y);
    this.onDefeated = onDefeated;

    const isAnyBoss =
      kind === 'boss' || kind === 'knight_boss' || kind === 'dragon_boss';
    this.ac = isAnyBoss ? 15 : kind === 'rakshasa' ? 14 : kind === 'caster' || kind === 'wisp' ? 13 : 11;
    this.attackBonus = isAnyBoss ? 6 : kind === 'rakshasa' ? 5 : 3;
    this.contactDamage = kind === 'dragon_boss' ? 24 : isAnyBoss ? 20 : kind === 'rakshasa' ? 18 : 12;
    this.xpReward = kind === 'dragon_boss' ? 180 : isAnyBoss ? 120 : kind === 'rakshasa' ? 45 : 25;
    this.aggroRadius = isAnyBoss ? 290 : kind === 'caster' || kind === 'bat' || kind === 'wisp' ? 230 : 165;
    this.patrolSpeed = kind === 'bat' || kind === 'wisp' ? 76 : kind === 'rakshasa' ? 35 : 48;
    this.chaseSpeed = kind === 'bat' || kind === 'wisp' ? 132 : kind === 'knight_boss' ? 95 : kind === 'rakshasa' ? 66 : 90;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (kind === 'dragon_boss') {
      body.setSize(90, 68);
      body.setOffset(18, 22);
    } else if (kind === 'knight_boss') {
      body.setSize(30, 38);
      body.setOffset(9, 12);
      if (!scene.anims.exists('boss_knight_idle')) {
        scene.anims.create({
          key: 'boss_knight_idle',
          frames: scene.anims.generateFrameNumbers('boss_knight_sheet', { start: 0, end: 1 }),
          frameRate: 4,
          repeat: -1,
        });
      }
      this.anims.play('boss_knight_idle');
    } else if (kind === 'boss') {
      body.setSize(34, 28);
      body.setOffset(11, 20);
    } else if (kind === 'bat') {
      body.setSize(18, 14);
      body.setOffset(5, 5);
      if (!scene.anims.exists('enemy_bat_fly')) {
        scene.anims.create({
          key: 'enemy_bat_fly',
          frames: scene.anims.generateFrameNumbers('enemy_bat_sheet', { start: 0, end: 1 }),
          frameRate: 8,
          repeat: -1,
        });
      }
      this.anims.play('enemy_bat_fly');
    } else if (kind === 'caster') {
      body.setSize(18, 28);
      body.setOffset(7, 8);
      if (!scene.anims.exists('enemy_caster_hover')) {
        scene.anims.create({
          key: 'enemy_caster_hover',
          frames: scene.anims.generateFrameNumbers('enemy_caster_sheet', { start: 0, end: 1 }),
          frameRate: 4,
          repeat: -1,
        });
      }
      this.anims.play('enemy_caster_hover');
    } else if (kind === 'rakshasa') {
      body.setSize(26, 20);
      body.setOffset(7, 18);
    } else if (kind === 'wisp') {
      body.setSize(16, 16);
      body.setOffset(6, 6);
    } else {
      body.setSize(20, 16);
      body.setOffset(6, 12);

      if (!scene.anims.exists('enemy_imp_idle')) {
        scene.anims.create({
          key: 'enemy_imp_idle',
          frames: scene.anims.generateFrameNumbers('enemy_imp_sheet', {
            start: 0,
            end: 1,
          }),
          frameRate: 4,
          repeat: -1,
        });
      }
      this.anims.play('enemy_imp_idle');
    }

    this.hpBarBg = scene.add
      .rectangle(this.x, this.y - 20, 24, 4, 0x1c1917)
      .setDepth(9998);
    this.hpBarFill = scene.add
      .rectangle(this.x, this.y - 20, 22, 2, 0xf43f5e)
      .setDepth(9999);
  }

  takeDamage(
    amount: number,
    knockbackFromX: number,
    knockbackFromY: number,
    knockbackMult = 1.0,
  ): void {
    if (!this.active) return;

    this.hp = Math.max(0, this.hp - amount);
    this.hitStunUntil = this.scene.time.now + 220;

    if (
      this.kind === 'boss' &&
      !this.enraged &&
      this.hp > 0 &&
      this.hp <= this.maxHp * 0.5
    ) {
      this.enraged = true;
      this.chaseSpeed = 128;
      this.setTint(0xf43f5e);
    }

    const angle = Phaser.Math.Angle.Between(
      knockbackFromX,
      knockbackFromY,
      this.x,
      this.y,
    );
    const vx = Math.cos(angle) * 180 * knockbackMult;
    const vy = this.platformerMode
      ? -120 * Math.min(1.5, knockbackMult)
      : Math.sin(angle) * 180 * knockbackMult;
    this.setVelocity(vx, vy);
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(110, () => {
      if (this.active) this.clearTint();
    });

    const pct = this.hp / this.maxHp;
    this.hpBarFill.width = 22 * pct;

    if (this.kind === 'boss' && !this.enraged && pct <= 0.5 && this.hp > 0) {
      this.enraged = true;
      this.chaseSpeed = 128;
      this.setTint(0xfca5a5);
    }

    if (this.hp <= 0) {
      this.onDefeated?.(this);
      this.destroy();
    }
  }

  getHpSnapshot(): { hp: number; maxHp: number; enraged: boolean } {
    return { hp: this.hp, maxHp: this.maxHp, enraged: this.enraged };
  }

  setProjectileCallback(
    cb: (x: number, y: number, vx: number, vy: number, damage: number, tex: string) => void,
  ): void {
    this.onFireProjectile = cb;
  }

  enablePlatformerMode(): void {
    this.platformerMode = true;
    this.setOrigin(0.5, 1);
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) {
      const flying = this.kind === 'bat' || this.kind === 'caster';
      body.setGravityY(flying ? 0 : 980);
      body.setAllowGravity(!flying);
    }
  }

  updateAI(time: number, playerX: number, playerY: number): void {
    if (!this.active || !this.body) return;
    if (this.platformerMode) {
      this.updatePlatformerAI(time, playerX, playerY);
      return;
    }

    this.setDepth(this.y);
    this.hpBarBg.setPosition(this.x, this.y - 20);
    this.hpBarFill.setPosition(this.x, this.y - 20);

    if (time < this.hitStunUntil) {
      return;
    }

    const distToPlayer = Phaser.Math.Distance.Between(
      this.x,
      this.y,
      playerX,
      playerY,
    );

    if (distToPlayer <= this.aggroRadius) {
      const angle = Phaser.Math.Angle.Between(
        this.x,
        this.y,
        playerX,
        playerY,
      );
      this.setVelocity(
        Math.cos(angle) * this.chaseSpeed,
        Math.sin(angle) * this.chaseSpeed,
      );
      return;
    }

    if (time >= this.nextPatrolAt) {
      this.nextPatrolAt = time + Phaser.Math.Between(1600, 2800);
      this.patrolTarget.set(
        this.spawnX + Phaser.Math.Between(-56, 56),
        this.spawnY + Phaser.Math.Between(-56, 56),
      );
    }

    const distToPatrol = Phaser.Math.Distance.Between(
      this.x,
      this.y,
      this.patrolTarget.x,
      this.patrolTarget.y,
    );

    if (distToPatrol > 8) {
      const angle = Phaser.Math.Angle.Between(
        this.x,
        this.y,
        this.patrolTarget.x,
        this.patrolTarget.y,
      );
      this.setVelocity(
        Math.cos(angle) * this.patrolSpeed,
        Math.sin(angle) * this.patrolSpeed,
      );
    } else {
      this.setVelocity(0, 0);
    }
  }

  private updatePlatformerAI(time: number, playerX: number, playerY: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.setDepth(450);
    const barYOffset = this.kind === 'dragon_boss' ? 88 : this.kind === 'knight_boss' ? 48 : 24;
    this.hpBarBg.setPosition(this.x, this.y - barYOffset);
    this.hpBarFill.setPosition(this.x, this.y - barYOffset);

    if (time < this.hitStunUntil) return;

    const dx = playerX - this.x;
    const dy = Math.abs(playerY - this.y);
    const dist = Math.abs(dx);
    const distHome = Math.abs(this.x - this.spawnX);

    // Flying Bat & Hovering Caster AI
    if (this.kind === 'bat' || this.kind === 'caster') {
      const hoverY = this.spawnY + Math.sin(time / 420) * 14;
      this.setFlipX(dx < 0);
      if (dist <= this.aggroRadius && dy <= 160) {
        const angle = Phaser.Math.Angle.Between(this.x, this.y, playerX, playerY - 14);
        const speed = this.kind === 'bat' ? 92 : 42;
        this.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
        if (time >= this.nextShotAt && this.onFireProjectile) {
          this.nextShotAt = time + (this.kind === 'bat' ? 2300 : 1900);
          const pSpeed = 210;
          this.onFireProjectile(
            this.x,
            this.y - 14,
            Math.cos(angle) * pSpeed,
            Math.sin(angle) * pSpeed,
            this.kind === 'bat' ? 9 : 13,
            this.kind === 'bat' ? 'fx_lightning' : 'fx_fire',
          );
        }
      } else {
        const backX = this.spawnX + Math.sin(time / 900) * 48 - this.x;
        this.setVelocity(Phaser.Math.Clamp(backX, -55, 55), (hoverY - this.y) * 2);
      }
      return;
    }

    // Dragon Boss flame-breath AI
    if (this.kind === 'dragon_boss') {
      this.setFlipX(dx > 0); // Sprite faces left by default
      this.setVelocityX(0);
      if (dist <= 320 && dy <= 130 && time >= this.nextShotAt && this.onFireProjectile) {
        this.nextShotAt = time + 2200;
        const dir = dx < 0 ? -1 : 1;
        for (let i = 0; i < 3; i++) {
          this.scene.time.delayedCall(i * 120, () => {
            if (!this.active || !this.onFireProjectile) return;
            this.onFireProjectile(
              this.x + dir * 48,
              this.y - 36,
              dir * (240 + i * 25),
              Phaser.Math.Between(-15, 15),
              16,
              'fx_fire',
            );
          });
        }
      }
      return;
    }

    // Armored Knight Boss dash attack with dust plume
    if (this.kind === 'knight_boss' && dist <= 185 && dy <= 55 && time >= this.attackLungeAt) {
      this.aiState = 'attack';
      this.attackLungeAt = time + 1900;
      const dir = dx < 0 ? -1 : 1;
      this.setFlipX(dir < 0);
      this.setVelocityX(dir * 260);
      for (let i = 0; i < 4; i++) {
        const dust = this.scene.add
          .circle(this.x - dir * (10 + i * 8), this.y - 4, 6 - i, 0xf1f5f9, 0.8)
          .setDepth(440);
        this.scene.tweens.add({
          targets: dust,
          y: dust.y - 12,
          alpha: 0,
          duration: 320,
          onComplete: () => dust.destroy(),
        });
      }
      return;
    }

    if (dist <= 44 && dy <= 42 && time >= this.attackLungeAt) {
      this.aiState = 'attack';
      this.attackLungeAt = time + 1200;
      const dir = dx < 0 ? -1 : 1;
      this.setFlipX(dir < 0);
      this.setVelocityX(dir * (this.chaseSpeed + 55));
      if (body.blocked.down) this.setVelocityY(-140);
      return;
    }

    if (dist <= this.aggroRadius && dy <= 96 && distHome <= 260) {
      this.aiState = 'chase';
      const dir = dx < 0 ? -1 : 1;
      this.setFlipX(dir < 0);
      this.setVelocityX(dir * this.chaseSpeed);
      return;
    }

    if (distHome > 130) {
      this.aiState = 'return';
      const dir = this.spawnX < this.x ? -1 : 1;
      this.setFlipX(dir < 0);
      this.setVelocityX(dir * this.patrolSpeed);
      return;
    }

    if (this.aiState === 'idle') {
      this.setVelocityX(0);
      if (time >= this.nextPatrolAt) {
        this.aiState = 'patrol';
        this.nextPatrolAt = time + Phaser.Math.Between(1800, 3200);
      }
      return;
    }

    this.aiState = 'patrol';
    if (body.blocked.left) this.patrolDir = 1;
    else if (body.blocked.right) this.patrolDir = -1;
    else if (this.x > this.spawnX + 88) this.patrolDir = -1;
    else if (this.x < this.spawnX - 88) this.patrolDir = 1;

    this.setFlipX(this.patrolDir < 0);
    this.setVelocityX(this.patrolDir * this.patrolSpeed);
    if (time >= this.nextPatrolAt) {
      this.aiState = 'idle';
      this.nextPatrolAt = time + Phaser.Math.Between(900, 1800);
    }
  }

  override destroy(fromScene?: boolean): void {
    this.hpBarBg.destroy();
    this.hpBarFill.destroy();
    super.destroy(fromScene);
  }
}
