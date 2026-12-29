import Phaser from 'phaser';
import { SoundEngine } from '../../audio/SoundEngine';
import { TILE_SIZE } from '../textures/PixelArtGenerator';
import { rollSavingThrow } from './d20Rules';
import type { Enemy } from '../entities/Enemy';
import type { Player } from '../entities/Player';

export type EnvTrapKind =
  | 'fire'
  | 'falling_rock'
  | 'moving_platform'
  | 'crushing_wall'
  | 'poison'
  | 'rotating_blade'
  | 'collapsing_bridge'
  | 'lever'
  | 'lava'
  | 'lavafall'
  | 'pendulum'
  | 'wall_spike_left'
  | 'wall_spike_right';

export interface EnvTrapConfig {
  id: string;
  kind: EnvTrapKind;
  tileX: number;
  tileY: number;
  rangePx?: number;
  targetTrapId?: string;
}

export class TrapSystem {
  private movingPlatforms: Array<{
    sprite: Phaser.Physics.Arcade.Image;
    startX: number;
    rangePx: number;
    lastX: number;
  }> = [];
  private blades: Array<{
    sprite: Phaser.Physics.Arcade.Image;
    startX: number;
    rangePx: number;
  }> = [];
  private fireVents: Array<{
    id: string;
    sprite: Phaser.GameObjects.Image;
    flame: Phaser.GameObjects.Rectangle;
    activeUntil: number;
    warnUntil: number;
    nextCycleAt: number;
  }> = [];
  private fallingRocks: Array<{
    sprite: Phaser.Physics.Arcade.Image;
    startX: number;
    startY: number;
    state: 'idle' | 'warn' | 'fall' | 'reset';
    timerAt: number;
  }> = [];
  private crushingWalls: Array<{
    sprite: Phaser.Physics.Arcade.Image;
    startY: number;
    state: 'up' | 'warn' | 'down';
    timerAt: number;
  }> = [];
  private poisonPools: Phaser.GameObjects.Image[] = [];
  private bridges: Array<{
    sprite: Phaser.Physics.Arcade.Image;
    state: 'solid' | 'shaking' | 'gone';
    timerAt: number;
  }> = [];
  private levers: Array<{
    sprite: Phaser.GameObjects.Image;
    targetTrapId?: string;
    pulledAt: number;
  }> = [];
  private lavaPools: Array<{
    sprite: Phaser.GameObjects.TileSprite;
    widthPx: number;
  }> = [];
  private lavafalls: Phaser.GameObjects.Image[] = [];
  private pendulums: Phaser.GameObjects.Image[] = [];
  private wallSpikes: Phaser.GameObjects.Image[] = [];

  constructor(
    scene: Phaser.Scene,
    configs: EnvTrapConfig[],
    player: Player,
    enemies: Phaser.Physics.Arcade.Group,
    onDamagePlayer: (dmg: number, label: string) => void,
  ) {
    for (const cfg of configs) {
      const wx = cfg.tileX * TILE_SIZE + TILE_SIZE / 2;
      const wy = cfg.tileY * TILE_SIZE + TILE_SIZE / 2;

      if (cfg.kind === 'moving_platform') {
        const plat = scene.physics.add.image(wx, wy, 'tile_platform_stone');
        plat.setScale(2.5, 1);
        plat.setImmovable(true);
        (plat.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        plat.setDepth(40);
        scene.physics.add.collider(player, plat);
        this.movingPlatforms.push({
          sprite: plat,
          startX: wx,
          rangePx: cfg.rangePx || 96,
          lastX: wx,
        });
      } else if (cfg.kind === 'rotating_blade') {
        const blade = scene.physics.add.image(wx, wy, 'trap_blade');
        blade.setImmovable(true);
        (blade.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        blade.setDepth(65);
        this.blades.push({ sprite: blade, startX: wx, rangePx: cfg.rangePx || 80 });
      } else if (cfg.kind === 'fire') {
        const vent = scene.add.image(wx, wy + 8, 'trap_fire_vent').setDepth(60);
        const flame = scene.add
          .rectangle(wx, wy - 20, 22, 44, 0xf97316, 0.78)
          .setDepth(62)
          .setVisible(false);
        this.fireVents.push({
          id: cfg.id,
          sprite: vent,
          flame,
          activeUntil: 0,
          warnUntil: 0,
          nextCycleAt: scene.time.now + Phaser.Math.Between(1400, 3200),
        });
      } else if (cfg.kind === 'falling_rock') {
        const rock = scene.physics.add.image(wx, wy - 120, 'trap_rock');
        rock.setImmovable(true);
        (rock.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        rock.setDepth(65);
        this.fallingRocks.push({
          sprite: rock,
          startX: wx,
          startY: wy - 120,
          state: 'idle',
          timerAt: 0,
        });
      } else if (cfg.kind === 'crushing_wall') {
        const wall = scene.physics.add.image(wx, wy - 72, 'plat_temple_fill');
        wall.setScale(1.2, 2);
        wall.setImmovable(true);
        (wall.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        wall.setDepth(65);
        this.crushingWalls.push({
          sprite: wall,
          startY: wy - 72,
          state: 'up',
          timerAt: scene.time.now + 1800,
        });
      } else if (cfg.kind === 'poison') {
        const pool = scene.add.image(wx, wy + 8, 'trap_poison').setDepth(55);
        this.poisonPools.push(pool);
      } else if (cfg.kind === 'collapsing_bridge') {
        const br = scene.physics.add.image(wx, wy, 'trap_bridge');
        br.setScale(1.8, 1);
        br.setImmovable(true);
        (br.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        br.setDepth(45);
        const entry: {
          sprite: Phaser.Physics.Arcade.Image;
          state: 'solid' | 'shaking' | 'gone';
          timerAt: number;
        } = { sprite: br, state: 'solid', timerAt: 0 };
        this.bridges.push(entry);
        scene.physics.add.collider(player, br, () => {
          if (entry.state === 'solid') {
            entry.state = 'shaking';
            entry.timerAt = scene.time.now + 650;
          }
        });
      } else if (cfg.kind === 'lever') {
        const lv = scene.add.image(wx, wy + 2, 'trap_lever').setDepth(60);
        this.levers.push({ sprite: lv, targetTrapId: cfg.targetTrapId, pulledAt: 0 });
      } else if (cfg.kind === 'lava') {
        const wPx = cfg.rangePx || 96;
        const lava = scene.add.tileSprite(wx + wPx / 2 - TILE_SIZE / 2, wy + 6, wPx, 32, 'trap_lava_top').setDepth(58);
        this.lavaPools.push({ sprite: lava, widthPx: wPx });
      } else if (cfg.kind === 'lavafall') {
        const fall = scene.add.image(wx, wy, 'trap_lavafall').setDepth(56);
        this.lavafalls.push(fall);
      } else if (cfg.kind === 'pendulum') {
        const pend = scene.add.image(wx, wy - 20, 'trap_pendulum').setOrigin(0.5, 0).setDepth(66);
        this.pendulums.push(pend);
      } else if (cfg.kind === 'wall_spike_left' || cfg.kind === 'wall_spike_right') {
        const sp = scene.add.image(wx, wy, cfg.kind === 'wall_spike_left' ? 'trap_wall_spike_left' : 'trap_wall_spike_right').setDepth(60);
        this.wallSpikes.push(sp);
      }
    }

    // Store enemies ref via update parameter for clean hazard hits
    void enemies;
    void onDamagePlayer;
  }

  getNearestLeverPrompt(player: Player): string | null {
    for (const lv of this.levers) {
      if (Phaser.Math.Distance.Between(player.x, player.y, lv.sprite.x, lv.sprite.y) <= 52) {
        return 'Press [E] to trigger Strategic Trap Lever';
      }
    }
    return null;
  }

  tryTriggerLever(player: Player, time: number): boolean {
    for (const lv of this.levers) {
      if (
        time - lv.pulledAt > 2000 &&
        Phaser.Math.Distance.Between(player.x, player.y, lv.sprite.x, lv.sprite.y) <= 52
      ) {
        lv.pulledAt = time;
        lv.sprite.setFlipX(!lv.sprite.flipX);
        SoundEngine.playInteract();
        for (const fv of this.fireVents) {
          if (!lv.targetTrapId || fv.id === lv.targetTrapId) {
            fv.warnUntil = time + 250;
            fv.activeUntil = time + 2200;
            fv.nextCycleAt = time + 5000;
          }
        }
        return true;
      }
    }
    return false;
  }

  update(
    time: number,
    player: Player,
    enemies: Phaser.Physics.Arcade.Group,
    onDamagePlayer: (dmg: number, label: string) => void,
  ): void {
    const hurtEntity = (
      targetX: number,
      targetY: number,
      hitRadius: number,
      baseDmg: number,
      label: string,
    ) => {
      if (
        !player.isInputLocked() &&
        Phaser.Math.Distance.Between(player.x, player.y, targetX, targetY) <= hitRadius
      ) {
        const save = rollSavingThrow(player.dexMod, 12);
        onDamagePlayer(save.success ? Math.ceil(baseDmg / 2) : baseDmg, save.success ? `DEX SAVE ${label}` : label);
      }
      for (const child of enemies.getChildren()) {
        const enemy = child as Enemy;
        if (!enemy.active) continue;
        if (Phaser.Math.Distance.Between(enemy.x, enemy.y, targetX, targetY) <= hitRadius + 6) {
          enemy.takeDamage(baseDmg, targetX, targetY, 0.8);
        }
      }
    };

    // Moving platforms
    for (const mp of this.movingPlatforms) {
      const nextX = mp.startX + Math.sin(time / 950) * mp.rangePx;
      const dx = nextX - mp.lastX;
      mp.sprite.setX(nextX);
      mp.lastX = nextX;
      const pBody = player.body as Phaser.Physics.Arcade.Body;
      if (
        pBody?.blocked.down &&
        Math.abs(player.x - nextX) <= 44 &&
        Math.abs(player.y - (mp.sprite.y - 16)) <= 22
      ) {
        player.x += dx;
      }
    }

    // Rotating blades
    for (const bl of this.blades) {
      bl.sprite.setAngle((time * 0.35) % 360);
      bl.sprite.setX(bl.startX + Math.sin(time / 700) * bl.rangePx);
      hurtEntity(bl.sprite.x, bl.sprite.y, 26, 14, 'BLADE -14');
    }

    // Fire vents
    for (const fv of this.fireVents) {
      if (time >= fv.nextCycleAt) {
        fv.warnUntil = time + 650;
        fv.activeUntil = time + 2100;
        fv.nextCycleAt = time + 4600;
      }
      if (time < fv.warnUntil) {
        fv.sprite.setTint(0xfbbf24);
        fv.flame.setVisible(false);
      } else if (time < fv.activeUntil) {
        fv.sprite.clearTint();
        fv.flame.setVisible(true);
        hurtEntity(fv.flame.x, fv.flame.y, 28, 12, 'FIRE TRAP -12');
      } else {
        fv.sprite.clearTint();
        fv.flame.setVisible(false);
      }
    }

    // Falling rocks
    for (const rk of this.fallingRocks) {
      if (rk.state === 'idle') {
        if (Math.abs(player.x - rk.startX) <= 44 && player.y > rk.startY) {
          rk.state = 'warn';
          rk.timerAt = time + 450;
        }
      } else if (rk.state === 'warn') {
        rk.sprite.setX(rk.startX + (Math.sin(time * 0.08) * 3));
        if (time >= rk.timerAt) {
          rk.state = 'fall';
          rk.sprite.setX(rk.startX);
          (rk.sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(true);
          rk.timerAt = time + 1200;
        }
      } else if (rk.state === 'fall') {
        hurtEntity(rk.sprite.x, rk.sprite.y, 26, 16, 'BOULDER -16');
        if (time >= rk.timerAt) {
          rk.state = 'reset';
          (rk.sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
          rk.sprite.setVelocity(0, 0);
          rk.sprite.setPosition(rk.startX, rk.startY);
          rk.timerAt = time + 2200;
        }
      } else if (rk.state === 'reset' && time >= rk.timerAt) {
        rk.state = 'idle';
      }
    }

    // Crushing walls
    for (const cw of this.crushingWalls) {
      if (cw.state === 'up' && time >= cw.timerAt) {
        cw.state = 'warn';
        cw.timerAt = time + 550;
      } else if (cw.state === 'warn') {
        cw.sprite.setTint(0xf87171);
        if (time >= cw.timerAt) {
          cw.sprite.clearTint();
          cw.state = 'down';
          cw.sprite.setY(cw.startY + 64);
          cw.timerAt = time + 1100;
        }
      } else if (cw.state === 'down') {
        hurtEntity(cw.sprite.x, cw.sprite.y, 34, 18, 'CRUSH -18');
        if (time >= cw.timerAt) {
          cw.state = 'up';
          cw.sprite.setY(cw.startY);
          cw.timerAt = time + 1900;
        }
      }
    }

    // Poison pools
    for (const pool of this.poisonPools) {
      hurtEntity(pool.x, pool.y, 34, 8, 'POISON -8');
    }

    // Collapsing bridges
    for (const br of this.bridges) {
      const body = br.sprite.body as Phaser.Physics.Arcade.Body;
      if (br.state === 'shaking') {
        br.sprite.setAlpha(0.65);
        if (time >= br.timerAt) {
          br.state = 'gone';
          br.sprite.setVisible(false);
          body.enable = false;
          br.timerAt = time + 3200;
        }
      } else if (br.state === 'gone' && time >= br.timerAt) {
        br.state = 'solid';
        br.sprite.setVisible(true);
        br.sprite.setAlpha(1);
        body.enable = true;
      }
    }

    // Lava pools
    for (const lp of this.lavaPools) {
      lp.sprite.tilePositionX = (time * 0.03) % 32;
      const halfW = lp.widthPx / 2;
      if (
        !player.isInputLocked() &&
        Math.abs(player.x - lp.sprite.x) <= halfW &&
        Math.abs(player.y - lp.sprite.y) <= 22
      ) {
        onDamagePlayer(18, 'LAVA -18');
      }
      for (const child of enemies.getChildren()) {
        const enemy = child as Enemy;
        if (!enemy.active) continue;
        if (Math.abs(enemy.x - lp.sprite.x) <= halfW && Math.abs(enemy.y - lp.sprite.y) <= 24) {
          enemy.takeDamage(14, enemy.x, lp.sprite.y + 10, 0.7);
        }
      }
    }

    // Lavafalls
    for (const lf of this.lavafalls) {
      lf.setAlpha(0.82 + Math.sin(time * 0.01) * 0.14);
      hurtEntity(lf.x, lf.y, 24, 15, 'LAVAFALL -15');
    }

    // Swinging spiked pendulums
    for (const pend of this.pendulums) {
      const rad = Math.sin(time / 480) * 1.15;
      pend.setRotation(rad);
      const headX = pend.x - Math.sin(rad) * 50;
      const headY = pend.y + Math.cos(rad) * 50;
      hurtEntity(headX, headY, 22, 16, 'PENDULUM -16');
    }

    // Wall spikes
    for (const ws of this.wallSpikes) {
      hurtEntity(ws.x, ws.y, 22, 12, 'WALL SPIKE -12');
    }
  }
}
