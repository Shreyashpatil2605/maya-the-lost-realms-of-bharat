import Phaser from 'phaser';
import type { NpcProfile } from '../../types/game';

type NpcMovementRole = 'guard' | 'merchant' | 'quest' | 'farmer' | 'wanderer';

function resolveNpcRole(id: string): NpcMovementRole {
  if (
    id === 'elder_aranya' ||
    id === 'kavi_mira' ||
    id === 'lohar_vikram' ||
    id === 'sage_veda' ||
    id === 'nomad_tariq' ||
    id === 'mirage_zoya' ||
    id === 'herald_indra'
  ) {
    return 'quest';
  }
  if (
    id.startsWith('guard_') ||
    id.startsWith('warden_') ||
    id.startsWith('skyguard_') ||
    id.startsWith('sentinel_')
  ) {
    return 'guard';
  }
  if (
    id.startsWith('merchant_') ||
    id.startsWith('trader_') ||
    id.startsWith('blacksmith_')
  ) {
    return 'merchant';
  }
  if (id.startsWith('farmer_') || id.startsWith('woodcutter_') || id.startsWith('herbalist_')) {
    return 'farmer';
  }
  return 'wanderer';
}

export class NPC extends Phaser.Physics.Arcade.Sprite {
  readonly profile: NpcProfile;
  private label: Phaser.GameObjects.Text;
  private indicator: Phaser.GameObjects.Text;
  private readonly homeX: number;
  private readonly homeY: number;
  private readonly role: NpcMovementRole;
  private readonly leashRadius: number;
  private readonly moveSpeed: number;
  private targetX: number;
  private targetY: number;
  private moveState: 'idle' | 'walk' = 'idle';
  private stateUntil = 0;
  private patrolDir = 1;
  private lastCheckX: number;
  private lastCheckY: number;
  private stuckCheckAt = 0;
  private platformerMode = false;

  constructor(scene: Phaser.Scene, profile: NpcProfile) {
    super(scene, profile.x, profile.y, profile.spriteKey, 0);
    this.profile = profile;
    this.homeX = profile.x;
    this.homeY = profile.y;
    this.targetX = profile.x;
    this.targetY = profile.y;
    this.lastCheckX = profile.x;
    this.lastCheckY = profile.y;
    this.role = resolveNpcRole(profile.id);

    this.leashRadius =
      this.role === 'guard'
        ? 92
        : this.role === 'farmer'
          ? 68
          : this.role === 'wanderer'
            ? 64
            : this.role === 'merchant'
              ? 36
              : 40;
    this.moveSpeed = this.role === 'guard' ? 42 : 34;

    scene.add.existing(this);
    scene.physics.add.existing(this, false);

    this.setOrigin(0.5, 1);
    this.setDepth(this.y);
    this.setCollideWorldBounds(true);
    this.setImmovable(true);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(18, 12);
    body.setOffset(7, 28);

    if (!scene.anims.exists(`${profile.spriteKey}_idle`)) {
      scene.anims.create({
        key: `${profile.spriteKey}_idle`,
        frames: scene.anims.generateFrameNumbers(profile.spriteKey, {
          start: 0,
          end: 1,
        }),
        frameRate: 2,
        repeat: -1,
      });
    }
    if (!scene.anims.exists(`${profile.spriteKey}_walk`)) {
      scene.anims.create({
        key: `${profile.spriteKey}_walk`,
        frames: scene.anims.generateFrameNumbers(profile.spriteKey, {
          start: 0,
          end: 1,
        }),
        frameRate: 6,
        repeat: -1,
      });
    }
    this.anims.play(`${profile.spriteKey}_idle`);
    this.stateUntil = scene.time.now + Phaser.Math.Between(900, 2600);

    this.label = scene.add
      .text(profile.x, profile.y - 44, profile.name, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#fef3c7',
        backgroundColor: 'rgba(15, 23, 42, 0.78)',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(9999);

    this.indicator = scene.add
      .text(profile.x, profile.y - 60, '[E] Talk', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#fde047',
        backgroundColor: 'rgba(124, 45, 18, 0.92)',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(10000)
      .setVisible(false);
  }

  private syncTextPositions(): void {
    this.label.setPosition(this.x, this.y - 44);
    this.indicator.setPosition(this.x, this.y - 60);
    this.setDepth(this.platformerMode ? 480 : this.y);
  }

  enablePlatformerMode(): void {
    this.platformerMode = true;
    this.setOrigin(0.5, 1);
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) {
      body.setGravityY(980);
      body.setSize(18, 30);
      body.setOffset(7, 10);
    }
  }

  private stopAndIdle(faceX?: number): void {
    if (this.body) {
      if (this.platformerMode) {
        this.setVelocityX(0);
      } else {
        this.setVelocity(0, 0);
      }
    }
    if (typeof faceX === 'number' && Math.abs(faceX - this.x) > 4) {
      this.setFlipX(faceX < this.x);
    }
    if (this.anims.currentAnim?.key !== `${this.profile.spriteKey}_idle`) {
      this.anims.play(`${this.profile.spriteKey}_idle`, true);
    }
  }

  updateAI(
    time: number,
    playerX: number,
    playerY: number,
    pausedForInteraction: boolean,
  ): void {
    if (!this.active || !this.body) return;
    this.syncTextPositions();

    if (pausedForInteraction) {
      this.stopAndIdle(playerX);
      return;
    }

    const distToPlayer = Phaser.Math.Distance.Between(
      this.x,
      this.y,
      playerX,
      playerY,
    );
    if (distToPlayer > 780) {
      this.stopAndIdle();
      return;
    }

    if (this.moveState === 'idle') {
      this.stopAndIdle();
      if (time >= this.stateUntil) {
        if (this.platformerMode || this.role === 'guard') {
          this.patrolDir *= -1;
          this.targetX = this.homeX + this.patrolDir * this.leashRadius;
          this.targetY = this.homeY;
        } else {
          const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
          const dist = Phaser.Math.FloatBetween(18, this.leashRadius);
          this.targetX = this.homeX + Math.cos(angle) * dist;
          this.targetY = this.homeY + Math.sin(angle) * dist;
        }
        this.moveState = 'walk';
        this.stateUntil = time + Phaser.Math.Between(1600, 3200);
        this.stuckCheckAt = time + 450;
        this.lastCheckX = this.x;
        this.lastCheckY = this.y;
      }
      return;
    }

    const distToTarget = this.platformerMode
      ? Math.abs(this.x - this.targetX)
      : Phaser.Math.Distance.Between(this.x, this.y, this.targetX, this.targetY);

    if (distToTarget <= 8 || time >= this.stateUntil) {
      this.moveState = 'idle';
      this.stateUntil = time + Phaser.Math.Between(1600, 3400);
      this.stopAndIdle();
      return;
    }

    if (time >= this.stuckCheckAt) {
      const moved = Phaser.Math.Distance.Between(
        this.x,
        this.y,
        this.lastCheckX,
        this.lastCheckY,
      );
      if (moved < 2) {
        this.moveState = 'idle';
        this.stateUntil = time + Phaser.Math.Between(1200, 2200);
        this.stopAndIdle();
        return;
      }
      this.lastCheckX = this.x;
      this.lastCheckY = this.y;
      this.stuckCheckAt = time + 450;
    }

    if (this.platformerMode) {
      const body = this.body as Phaser.Physics.Arcade.Body;
      if (body.blocked.left) this.targetX = this.homeX + this.leashRadius;
      else if (body.blocked.right) this.targetX = this.homeX - this.leashRadius;
      const vx = (this.targetX < this.x ? -1 : 1) * this.moveSpeed;
      this.setVelocityX(vx);
      this.setFlipX(vx < 0);
    } else {
      const angle = Phaser.Math.Angle.Between(
        this.x,
        this.y,
        this.targetX,
        this.targetY,
      );
      const vx = Math.cos(angle) * this.moveSpeed;
      const vy = Math.sin(angle) * this.moveSpeed;
      this.setVelocity(vx, vy);
      if (Math.abs(vx) > 2) {
        this.setFlipX(vx < 0);
      }
    }
    if (this.anims.currentAnim?.key !== `${this.profile.spriteKey}_walk`) {
      this.anims.play(`${this.profile.spriteKey}_walk`, true);
    }
  }

  setPromptVisible(visible: boolean): void {
    this.indicator.setVisible(visible);
    if (visible) {
      const floatY = this.y - 60 + Math.sin(this.scene.time.now / 220) * 2;
      this.indicator.setY(floatY);
    }
  }

  distanceTo(targetX: number, targetY: number): number {
    return Phaser.Math.Distance.Between(this.x, this.y, targetX, targetY);
  }

  override destroy(fromScene?: boolean): void {
    this.label.destroy();
    this.indicator.destroy();
    super.destroy(fromScene);
  }
}
