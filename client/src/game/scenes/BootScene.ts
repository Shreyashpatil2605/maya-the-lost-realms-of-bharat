import Phaser from 'phaser';
import { generateVillageTextures } from '../textures/PixelArtGenerator';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    generateVillageTextures(this);
    const targetScene =
      (this.game.registry.get('initialScene') as string | undefined) ||
      'ForgottenVillageScene';
    this.scene.start(targetScene);
  }
}
