import Phaser from 'phaser';
import { performExplorationCheck } from '../../services/api';
import { TILE_SIZE } from '../textures/PixelArtGenerator';
import { EventBus, GameEvents } from '../EventBus';
import type {
  HeroClassId,
  LandmarkConfig,
  LanguageCode,
  PortalConfig,
  PuzzleAltarConfig,
  SecretDoorConfig,
} from '../../types/game';
import type { Player } from '../entities/Player';

export function buildTerrainSample(
  grid: number[][],
  mapCode: (code: number) => number,
): number[][] {
  const sample: number[][] = [];
  for (let r = 0; r < grid.length; r += 2) {
    const row: number[] = [];
    for (let c = 0; c < grid[r].length; c += 2) {
      row.push(mapCode(grid[r][c]));
    }
    sample.push(row);
  }
  return sample;
}

export function renderBakedGround(
  scene: Phaser.Scene,
  grid: number[][],
  tileKeyMap: Record<number, string>,
  blockingCodes: Set<number>,
  obstacleColliders: Phaser.Physics.Arcade.StaticGroup,
): Phaser.GameObjects.RenderTexture {
  const rows = grid.length;
  const cols = grid[0]?.length || 1;
  const rt = scene.add
    .renderTexture(0, 0, cols * TILE_SIZE, rows * TILE_SIZE)
    .setOrigin(0, 0)
    .setDepth(0);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const code = grid[r][c];
      const key = tileKeyMap[code] || tileKeyMap[0];
      const wx = c * TILE_SIZE;
      const wy = r * TILE_SIZE;
      rt.drawFrame(key, undefined, wx, wy);

      if (blockingCodes.has(code)) {
        const block = scene.add.zone(
          wx + TILE_SIZE / 2,
          wy + TILE_SIZE / 2,
          TILE_SIZE,
          TILE_SIZE,
        );
        scene.physics.add.existing(block, true);
        obstacleColliders.add(block);
      }
    }
  }

  return rt;
}

interface DoorInstance {
  config: SecretDoorConfig;
  sprite: Phaser.GameObjects.Image;
  collider: Phaser.GameObjects.Zone;
  opened: boolean;
}

interface PuzzleInstance {
  config: PuzzleAltarConfig;
  sprite: Phaser.GameObjects.Image;
  solved: boolean;
}

interface PortalInstance {
  config: PortalConfig;
  sprite: Phaser.GameObjects.Image;
}

export class ExplorationSystem {
  private scene: Phaser.Scene;
  private landmarks: LandmarkConfig[];
  private discoveredLandmarks = new Set<string>();
  private doors: DoorInstance[] = [];
  private puzzles: PuzzleInstance[] = [];
  private portals: PortalInstance[] = [];
  private checkInFlight = false;

  constructor(
    scene: Phaser.Scene,
    obstacleColliders: Phaser.Physics.Arcade.StaticGroup,
    options: {
      landmarks?: LandmarkConfig[];
      doors?: SecretDoorConfig[];
      puzzles?: PuzzleAltarConfig[];
      portals?: PortalConfig[];
      initialDiscovered?: string[];
      initialOpenedDoors?: string[];
      initialSolvedPuzzles?: string[];
    },
  ) {
    this.scene = scene;
    this.landmarks = options.landmarks || [];
    (options.initialDiscovered || []).forEach((id) =>
      this.discoveredLandmarks.add(id),
    );
    const openedSet = new Set(options.initialOpenedDoors || []);
    const solvedSet = new Set(options.initialSolvedPuzzles || []);

    for (const lm of this.landmarks) {
      const wx = lm.tileX * TILE_SIZE + TILE_SIZE / 2;
      const wy = lm.tileY * TILE_SIZE + TILE_SIZE / 2;
      const sprite = scene.add.image(wx, wy, 'prop_landmark');
      sprite.setDepth(wy + 12);
    }

    for (const door of options.doors || []) {
      const isOpened = openedSet.has(door.id);
      const wx = door.tileX * TILE_SIZE + TILE_SIZE / 2;
      const wy = door.tileY * TILE_SIZE + TILE_SIZE / 2;
      const tex =
        door.kind === 'locked_door' ? 'prop_locked_door' : 'prop_secret_door';
      const sprite = scene.add.image(wx, wy, tex);
      sprite.setDepth(wy + 14);
      sprite.setVisible(!isOpened);

      const collider = scene.add.zone(
        wx,
        wy,
        door.width || TILE_SIZE + 8,
        door.height || TILE_SIZE + 8,
      );
      scene.physics.add.existing(collider, true);
      if (!isOpened) {
        obstacleColliders.add(collider);
      }

      this.doors.push({ config: door, sprite, collider, opened: isOpened });
    }

    for (const puzzle of options.puzzles || []) {
      const isSolved = solvedSet.has(puzzle.id);
      const wx = puzzle.tileX * TILE_SIZE + TILE_SIZE / 2;
      const wy = puzzle.tileY * TILE_SIZE + TILE_SIZE / 2;
      const sprite = scene.add.image(wx, wy, 'prop_shrine');
      sprite.setDepth(wy + 14);
      if (isSolved) {
        sprite.setTint(0x86efac);
      }
      this.puzzles.push({ config: puzzle, sprite, solved: isSolved });
    }

    for (const portal of options.portals || []) {
      const wx = portal.fromTileX * TILE_SIZE + TILE_SIZE / 2;
      const wy = portal.fromTileY * TILE_SIZE + TILE_SIZE / 2;
      const sprite = scene.add.image(wx, wy, 'prop_cave_entrance');
      sprite.setDepth(wy + 10);
      this.portals.push({ config: portal, sprite });
    }
  }

  getDiscoveredLandmarks(): string[] {
    return Array.from(this.discoveredLandmarks);
  }

  updateLandmarks(player: Player): void {
    for (const lm of this.landmarks) {
      if (this.discoveredLandmarks.has(lm.id)) continue;
      const wx = lm.tileX * TILE_SIZE + TILE_SIZE / 2;
      const wy = lm.tileY * TILE_SIZE + TILE_SIZE / 2;
      const dist = Phaser.Math.Distance.Between(player.x, player.y, wx, wy);
      if (dist <= 72) {
        this.discoveredLandmarks.add(lm.id);
        const xp = lm.xpReward ?? 25;
        EventBus.emitTyped(GameEvents.LANDMARK_DISCOVERED, {
          id: lm.id,
          name: lm.name,
          description: lm.description,
          xpReward: xp,
        });
        EventBus.emitTyped(GameEvents.XP_GAINED, {
          amount: xp,
          source: `Discovered ${lm.name}`,
        });
        EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
          text: `Landmark Discovered: ${lm.name} (+${xp} XP)`,
          tone: 'crit',
        });
      }
    }
  }

  getNearestPrompt(player: Player): string | null {
    for (const p of this.portals) {
      const dist = Phaser.Math.Distance.Between(
        player.x,
        player.y,
        p.sprite.x,
        p.sprite.y,
      );
      if (dist <= 56) {
        return `Press E to enter ${p.config.label}`;
      }
    }

    for (const d of this.doors) {
      if (d.opened) continue;
      const dist = Phaser.Math.Distance.Between(
        player.x,
        player.y,
        d.sprite.x,
        d.sprite.y,
      );
      if (dist <= 60) {
        return `Press E to inspect ${d.config.name} (${d.config.skill.toUpperCase()} DC ${d.config.dc})`;
      }
    }

    for (const pz of this.puzzles) {
      if (pz.solved) continue;
      const dist = Phaser.Math.Distance.Between(
        player.x,
        player.y,
        pz.sprite.x,
        pz.sprite.y,
      );
      if (dist <= 64) {
        return `Press E to examine ${pz.config.name} (${pz.config.skill.toUpperCase()} DC ${pz.config.dc})`;
      }
    }

    return null;
  }

  async tryInteract(
    player: Player,
    heroClass: HeroClassId,
    language: LanguageCode,
    activeCompanionId?: string | null,
  ): Promise<boolean> {
    if (this.checkInFlight) return false;

    for (const p of this.portals) {
      const dist = Phaser.Math.Distance.Between(
        player.x,
        player.y,
        p.sprite.x,
        p.sprite.y,
      );
      if (dist <= 56) {
        const destX = p.config.toTileX * TILE_SIZE + TILE_SIZE / 2;
        const destY = p.config.toTileY * TILE_SIZE + TILE_SIZE / 2;
        this.scene.cameras.main.fadeOut(180, 0, 0, 0);
        this.scene.time.delayedCall(190, () => {
          player.setPosition(destX, destY);
          this.scene.cameras.main.fadeIn(200, 0, 0, 0);
          EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
            text: `Entered ${p.config.label}.`,
            tone: 'info',
          });
        });
        return true;
      }
    }

    for (const d of this.doors) {
      if (d.opened) continue;
      const dist = Phaser.Math.Distance.Between(
        player.x,
        player.y,
        d.sprite.x,
        d.sprite.y,
      );
      if (dist <= 60) {
        if (
          d.config.requiredCompanionId &&
          activeCompanionId === d.config.requiredCompanionId
        ) {
          d.opened = true;
          d.sprite.setVisible(false);
          const body = d.collider.body as Phaser.Physics.Arcade.StaticBody;
          if (body) body.enable = false;
          EventBus.emitTyped(GameEvents.EXPLORATION_DOOR_OPENED, {
            doorId: d.config.id,
            name: d.config.name,
          });
          EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
            text: `Your companion revealed ${d.config.name}!`,
            tone: 'crit',
          });
          return true;
        }
        this.checkInFlight = true;
        try {
          const result = await performExplorationCheck({
            targetName: d.config.name,
            skill: d.config.skill,
            dc: d.config.dc,
            heroClass,
            language,
          });
          EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
            text: `[d20=${result.d20}+${result.modifier}=${result.total} vs DC ${result.dc}] ${result.narration}`,
            tone: result.success ? 'crit' : 'warn',
          });
          if (result.success) {
            d.opened = true;
            d.sprite.setVisible(false);
            const body = d.collider.body as Phaser.Physics.Arcade.StaticBody;
            if (body) body.enable = false;
            EventBus.emitTyped(GameEvents.EXPLORATION_DOOR_OPENED, {
              doorId: d.config.id,
              name: d.config.name,
            });
            EventBus.emitTyped(GameEvents.XP_GAINED, {
              amount: 20,
              source: `Unlocked ${d.config.name}`,
            });
          }
        } finally {
          this.checkInFlight = false;
        }
        return true;
      }
    }

    for (const pz of this.puzzles) {
      if (pz.solved) continue;
      const dist = Phaser.Math.Distance.Between(
        player.x,
        player.y,
        pz.sprite.x,
        pz.sprite.y,
      );
      if (dist <= 64) {
        this.checkInFlight = true;
        try {
          const result = await performExplorationCheck({
            targetName: pz.config.name,
            skill: pz.config.skill,
            dc: pz.config.dc,
            heroClass,
            language,
          });
          EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
            text: `[d20=${result.d20}+${result.modifier}=${result.total} vs DC ${result.dc}] ${result.narration}`,
            tone: result.success ? 'crit' : 'warn',
          });
          if (result.success) {
            pz.solved = true;
            pz.sprite.setTint(0x86efac);
            EventBus.emitTyped(GameEvents.EXPLORATION_PUZZLE_SOLVED, {
              puzzleId: pz.config.id,
              name: pz.config.name,
              rewardCoins: pz.config.rewardCoins,
              rewardXp: pz.config.rewardXp,
            });
            EventBus.emitTyped(GameEvents.COLLECTIBLE_PICKED, {
              kind: 'coin',
              amount: pz.config.rewardCoins,
            });
            EventBus.emitTyped(GameEvents.XP_GAINED, {
              amount: pz.config.rewardXp,
              source: `Solved ${pz.config.name}`,
            });
          }
        } finally {
          this.checkInFlight = false;
        }
        return true;
      }
    }

    return false;
  }
}
