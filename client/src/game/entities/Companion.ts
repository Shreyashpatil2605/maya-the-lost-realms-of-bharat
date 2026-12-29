import Phaser from 'phaser';
import type { CompanionId } from '../../types/game';
import { COMPANION_CATALOG } from '../data/companions';

export class Companion extends Phaser.GameObjects.Sprite {
  readonly companionId: CompanionId;
  level: number;
  private nextActionAt = 0;

  constructor(
    scene: Phaser.Scene,
    id: CompanionId,
    level: number,
    x: number,
    y: number,
  ) {
    const def = COMPANION_CATALOG[id];
    super(scene, x, y, def.spriteKey, 0);
    this.companionId = id;
    this.level = level;

    scene.add.existing(this);
    this.setDepth(490);

    const animKey = `${def.spriteKey}_anim`;
    if (!scene.anims.exists(animKey)) {
      scene.anims.create({
        key: animKey,
        frames: scene.anims.generateFrameNumbers(def.spriteKey, {
          start: 0,
          end: 1,
        }),
        frameRate: def.movementStyle === 'fly' ? 6 : 4,
        repeat: -1,
      });
    }
    this.anims.play(animKey);
  }

  updateFollow(
    time: number,
    playerX: number,
    playerY: number,
    facingLeft: boolean,
  ): boolean {
    const def = COMPANION_CATALOG[this.companionId];
    const offsetX = facingLeft ? 30 : -30;
    const offsetY =
      def.movementStyle === 'fly'
        ? -26 + Math.sin(time / 280) * 5
        : -10;

    const tx = playerX + offsetX;
    const ty = playerY + offsetY;
    this.x = Phaser.Math.Linear(this.x, tx, 0.09);
    this.y = Phaser.Math.Linear(this.y, ty, 0.1);
    this.setFlipX(facingLeft);

    if (time >= this.nextActionAt) {
      this.nextActionAt =
        time + (this.companionId === 'agni_cub' ? 3800 : 6500);
      return true;
    }
    return false;
  }
}
