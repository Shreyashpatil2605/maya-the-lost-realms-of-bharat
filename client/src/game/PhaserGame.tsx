import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import type {
  EquippedGear,
  HeroAttributes,
  HeroClassId,
  TacticalEncounterId,
} from '../types/game';
import { BootScene } from './scenes/BootScene';
import { EndlessArenaScene } from './scenes/EndlessArenaScene';
import { ForgottenVillageScene } from './scenes/ForgottenVillageScene';
import {
  DesertKingdomScene,
  SkyCitadelScene,
  TempleOfEchoesScene,
} from './scenes/RealmScene';
import { TacticalArenaScene } from './scenes/TacticalArenaScene';

export type InitialSceneKey =
  | 'ForgottenVillageScene'
  | 'TempleOfEchoesScene'
  | 'DesertKingdomScene'
  | 'SkyCitadelScene'
  | 'TacticalArenaScene'
  | 'EndlessArenaScene';

interface PhaserGameProps {
  heroClass: HeroClassId;
  equippedGear?: EquippedGear;
  bonusAttributes?: Partial<HeroAttributes>;
  worldFlags?: Record<string, boolean>;
  discoveredLandmarks?: string[];
  openedDoors?: string[];
  solvedPuzzles?: string[];
  activeCompanion?: { id: import('../types/game').CompanionId; level: number } | null;
  challengeMode?: import('../types/game').ChallengeModeId;
  savedPlayerState?: {
    regionId?: string;
    tileX?: number;
    tileY?: number;
    level?: number;
    xp?: number;
    xpToNext?: number;
    health?: number;
  };
  tacticalEncounter?: TacticalEncounterId;
  initialScene?: InitialSceneKey;
}

export function PhaserGame({
  heroClass,
  equippedGear = {},
  bonusAttributes = {},
  worldFlags = {},
  discoveredLandmarks = [],
  openedDoors = [],
  solvedPuzzles = [],
  activeCompanion = null,
  challengeMode = 'endless',
  savedPlayerState,
  tacticalEncounter = 'agni_wyrm',
  initialScene = 'ForgottenVillageScene',
}: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: containerRef.current.clientWidth || window.innerWidth,
      height: containerRef.current.clientHeight || window.innerHeight,
      backgroundColor: '#0f172a',
      pixelArt: true,
      roundPixels: true,
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false,
        },
      },
      scene: [
        BootScene,
        ForgottenVillageScene,
        TempleOfEchoesScene,
        DesertKingdomScene,
        SkyCitadelScene,
        TacticalArenaScene,
        EndlessArenaScene,
      ],
    };

    const game = new Phaser.Game(config);
    game.registry.set('heroClass', heroClass);
    game.registry.set('equippedGear', equippedGear);
    game.registry.set('bonusAttributes', bonusAttributes);
    game.registry.set('worldFlags', worldFlags);
    game.registry.set('discoveredLandmarks', discoveredLandmarks);
    game.registry.set('openedDoors', openedDoors);
    game.registry.set('solvedPuzzles', solvedPuzzles);
    game.registry.set('activeCompanion', activeCompanion);
    game.registry.set('challengeMode', challengeMode);
    game.registry.set('savedPlayerState', savedPlayerState || null);
    game.registry.set('tacticalEncounter', tacticalEncounter);
    game.registry.set('initialScene', initialScene);
    gameRef.current = game;

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heroClass, initialScene]);

  return (
    <div
      ref={containerRef}
      className="phaser-viewport"
      aria-label="MĀYĀ Game Canvas"
    />
  );
}
