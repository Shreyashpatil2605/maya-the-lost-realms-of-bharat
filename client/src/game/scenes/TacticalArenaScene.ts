import Phaser from 'phaser';
import { SoundEngine } from '../../audio/SoundEngine';
import {
  HERO_CLASSES,
  type EquippedGear,
  type HeroAttributes,
  type HeroClassId,
  type TacticalEncounterId,
} from '../../types/game';
import { sumEquipmentBonuses } from '../data/equipment';
import { EventBus, GameEvents, type TacticalInitiativeItem } from '../EventBus';
import {
  getClassDerivedStats,
  rollD20Attack,
  rollSavingThrow,
} from '../systems/d20Rules';

const GRID_SIZE = 8;
const TILE_W = 78;
const TILE_H = 39;
const ORIGIN_X = 480;
const ORIGIN_Y = 148;

interface StatusDurations {
  burned: number;
  stunned: number;
  shielded: number;
}

interface TacticalUnit {
  id: string;
  name: string;
  team: 'player' | 'enemy';
  heroClass?: HeroClassId;
  isBoss?: boolean;
  col: number;
  row: number;
  hp: number;
  maxHp: number;
  ac: number;
  dexMod: number;
  conMod: number;
  initiative: number;
  attackBonus: number;
  moveRange: number;
  attackRange: number;
  baseDamage: number;
  statuses: StatusDurations;
  sprite: Phaser.GameObjects.Image;
  hpBg: Phaser.GameObjects.Rectangle;
  hpFill: Phaser.GameObjects.Rectangle;
  selectRing: Phaser.GameObjects.Graphics;
}

export class TacticalArenaScene extends Phaser.Scene {
  private tileGraphics!: Phaser.GameObjects.Graphics;
  private highlightGraphics!: Phaser.GameObjects.Graphics;
  private units: TacticalUnit[] = [];
  private turnOrder: string[] = [];
  private turnIndex = 0;
  private blockedTiles = new Set<string>(['0,0', '7,0', '0,7', '7,7']);
  private dangerTiles: Array<{ col: number; row: number }> = [];

  private actionOrbs = 2;
  private readonly maxOrbs = 2;
  private actionMode: 'move' | 'attack' | 'special' = 'move';
  private outcome: 'ongoing' | 'victory' | 'defeat' = 'ongoing';

  constructor() {
    super({ key: 'TacticalArenaScene' });
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#090d14');
    this.cameras.main.resetFX();

    this.tileGraphics = this.add.graphics().setDepth(1);
    this.highlightGraphics = this.add.graphics().setDepth(5);

    this.drawIsometricBoard();
    this.spawnProps();
    this.spawnUnits();
    this.rollInitiative();
    this.refreshDragonTelegraph();
    this.beginCurrentUnitTurn();

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const current = this.getCurrentUnit();
      if (!current || current.team !== 'player' || this.outcome !== 'ongoing') {
        return;
      }
      const tile = this.screenToGrid(pointer.worldX, pointer.worldY);
      if (!tile) return;
      this.handleTileClick(tile.col, tile.row);
    });

    const onEndTurn = () => {
      const current = this.getCurrentUnit();
      if (current?.team === 'player' && this.outcome === 'ongoing') {
        this.advanceTurn();
      }
    };

    const onActionMode = ({ mode }: { mode: 'move' | 'attack' | 'special' }) => {
      this.actionMode = mode;
      this.redrawHighlights();
      this.emitState();
    };

    const onUseHerb = () => {
      const current = this.getCurrentUnit();
      if (
        !current ||
        current.team !== 'player' ||
        this.outcome !== 'ongoing' ||
        this.actionOrbs < 1 ||
        current.hp >= current.maxHp
      ) {
        return;
      }
      this.actionOrbs -= 1;
      current.hp = Math.min(current.maxHp, current.hp + 30);
      current.hpFill.width = 32 * (current.hp / current.maxHp);
      SoundEngine.playCoin();
      this.showPop(current, '+30 HP (HERB)', '#86efac');
      EventBus.emitTyped(GameEvents.TACTICAL_HERB_CONSUMED);
      EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
        text: `${current.name} used a Healing Herb (+30 HP).`,
        tone: 'info',
      });
      this.emitState();
    };

    EventBus.onTyped(GameEvents.TACTICAL_END_TURN, onEndTurn);
    EventBus.onTyped(GameEvents.TACTICAL_ACTION_MODE, onActionMode);
    EventBus.onTyped(GameEvents.TACTICAL_USE_HERB, onUseHerb);

    if (this.input.keyboard) {
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE).on('down', () =>
        onActionMode({ mode: 'move' }),
      );
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO).on('down', () =>
        onActionMode({ mode: 'attack' }),
      );
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.THREE).on('down', () =>
        onActionMode({ mode: 'special' }),
      );
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E).on('down', onEndTurn);
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER).on('down', onEndTurn);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      EventBus.offTyped(GameEvents.TACTICAL_END_TURN, onEndTurn);
      EventBus.offTyped(GameEvents.TACTICAL_ACTION_MODE, onActionMode);
      EventBus.offTyped(GameEvents.TACTICAL_USE_HERB, onUseHerb);
    });
  }

  private gridToScreen(col: number, row: number): { x: number; y: number } {
    return {
      x: ORIGIN_X + (col - row) * (TILE_W / 2),
      y: ORIGIN_Y + (col + row) * (TILE_H / 2),
    };
  }

  private screenToGrid(
    wx: number,
    wy: number,
  ): { col: number; row: number } | null {
    const dx = wx - ORIGIN_X;
    const dy = wy - ORIGIN_Y;
    const col = Math.floor((dx / (TILE_W / 2) + dy / (TILE_H / 2)) / 2);
    const row = Math.floor((dy / (TILE_H / 2) - dx / (TILE_W / 2)) / 2);
    if (col < 0 || col >= GRID_SIZE || row < 0 || row >= GRID_SIZE) {
      return null;
    }
    return { col, row };
  }

  private drawIsometricBoard(): void {
    const g = this.tileGraphics;
    g.clear();

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const { x, y } = this.gridToScreen(c, r);
        const isStone = (c + r) % 2 === 0;
        const topColor = isStone ? 0x4d8c4a : 0x437a40;

        g.fillStyle(topColor, 1);
        g.lineStyle(1, 0x2c522a, 0.85);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + TILE_W / 2, y + TILE_H / 2);
        g.lineTo(x, y + TILE_H);
        g.lineTo(x - TILE_W / 2, y + TILE_H / 2);
        g.closePath();
        g.fillPath();
        g.strokePath();

        const cliffH = 18;
        if (r === GRID_SIZE - 1) {
          g.fillStyle(0x5c3a21, 1);
          g.beginPath();
          g.moveTo(x - TILE_W / 2, y + TILE_H / 2);
          g.lineTo(x, y + TILE_H);
          g.lineTo(x, y + TILE_H + cliffH);
          g.lineTo(x - TILE_W / 2, y + TILE_H / 2 + cliffH);
          g.closePath();
          g.fillPath();
        }
        if (c === GRID_SIZE - 1) {
          g.fillStyle(0x452915, 1);
          g.beginPath();
          g.moveTo(x + TILE_W / 2, y + TILE_H / 2);
          g.lineTo(x, y + TILE_H);
          g.lineTo(x, y + TILE_H + cliffH);
          g.lineTo(x + TILE_W / 2, y + TILE_H / 2 + cliffH);
          g.closePath();
          g.fillPath();
        }
      }
    }
  }

  private spawnProps(): void {
    for (const key of this.blockedTiles) {
      const [c, r] = key.split(',').map(Number);
      const { x, y } = this.gridToScreen(c, r);
      this.add
        .image(x, y + TILE_H / 2 - 14, 'prop_banyan')
        .setScale(0.75)
        .setDepth(10 + c + r);
    }
  }

  private spawnUnits(): void {
    const heroClass =
      (this.registry.get('heroClass') as HeroClassId | undefined) || 'yodha';
    const equipped =
      (this.registry.get('equippedGear') as EquippedGear | undefined) || {};
    const bonusAttrs =
      (this.registry.get('bonusAttributes') as Partial<HeroAttributes> | undefined) || {};
    const encounter =
      (this.registry.get('tacticalEncounter') as TacticalEncounterId | undefined) ||
      'agni_wyrm';
    const clsDef = HERO_CLASSES[heroClass];
    const derived = getClassDerivedStats(heroClass, 1, bonusAttrs);
    const gear = sumEquipmentBonuses(equipped);

    const playerSquad: TacticalUnit[] = [
      this.createUnit({
        id: 'hero',
        name: clsDef.name,
        team: 'player',
        heroClass,
        col: 2,
        row: 6,
        hp: derived.maxHealth + gear.maxHpBonus,
        ac: derived.ac + gear.acBonus,
        dexMod: derived.mods.dex,
        conMod: derived.mods.con,
        attackBonus: derived.attackBonus + gear.attackBonus,
        moveRange: heroClass === 'vanara_scout' ? 4 : 3,
        attackRange: heroClass === 'rishi' ? 2 : 1,
        baseDamage: derived.meleeDamage + gear.damageBonus,
        texture: 'player_sheet',
      }),
      this.createUnit({
        id: 'archer',
        name: 'Village Archer',
        team: 'player',
        col: 5,
        row: 6,
        hp: 80,
        ac: 13,
        dexMod: 2,
        conMod: 1,
        attackBonus: 4,
        moveRange: 3,
        attackRange: 3,
        baseDamage: 16,
        texture: 'unit_archer',
      }),
    ];

    const enemySquad: TacticalUnit[] =
      encounter === 'temple_ambush'
        ? [
            this.createUnit({
              id: 'wisp_1',
              name: 'Maya Wisp A',
              team: 'enemy',
              col: 2,
              row: 2,
              hp: 36,
              ac: 13,
              dexMod: 3,
              conMod: 0,
              attackBonus: 4,
              moveRange: 3,
              attackRange: 2,
              baseDamage: 12,
              texture: 'enemy_wisp',
            }),
            this.createUnit({
              id: 'wisp_2',
              name: 'Maya Wisp B',
              team: 'enemy',
              col: 5,
              row: 2,
              hp: 36,
              ac: 13,
              dexMod: 3,
              conMod: 0,
              attackBonus: 4,
              moveRange: 3,
              attackRange: 2,
              baseDamage: 12,
              texture: 'enemy_wisp',
            }),
            this.createUnit({
              id: 'rakshasa_boss',
              name: 'Stone Rakshasa',
              team: 'enemy',
              col: 3,
              row: 1,
              hp: 95,
              ac: 14,
              dexMod: 0,
              conMod: 3,
              attackBonus: 5,
              moveRange: 2,
              attackRange: 1,
              baseDamage: 18,
              texture: 'enemy_rakshasa',
            }),
          ]
        : [
            this.createUnit({
              id: 'imp_1',
              name: 'Shadow Imp A',
              team: 'enemy',
              col: 2,
              row: 2,
              hp: 40,
              ac: 11,
              dexMod: 1,
              conMod: 0,
              attackBonus: 3,
              moveRange: 2,
              attackRange: 1,
              baseDamage: 12,
              texture: 'enemy_imp_sheet',
            }),
            this.createUnit({
              id: 'imp_2',
              name: 'Shadow Imp B',
              team: 'enemy',
              col: 5,
              row: 2,
              hp: 40,
              ac: 11,
              dexMod: 1,
              conMod: 0,
              attackBonus: 3,
              moveRange: 2,
              attackRange: 1,
              baseDamage: 12,
              texture: 'enemy_imp_sheet',
            }),
            this.createUnit({
              id: 'wyrm',
              name: 'Agni Wyrm',
              team: 'enemy',
              isBoss: true,
              col: 3,
              row: 1,
              hp: 120,
              ac: 15,
              dexMod: 2,
              conMod: 3,
              attackBonus: 6,
              moveRange: 1,
              attackRange: 3,
              baseDamage: 22,
              texture: 'boss_wyrm',
            }),
          ];

    this.units = [...playerSquad, ...enemySquad];
  }

  private createUnit(cfg: {
    id: string;
    name: string;
    team: 'player' | 'enemy';
    heroClass?: HeroClassId;
    isBoss?: boolean;
    col: number;
    row: number;
    hp: number;
    ac: number;
    dexMod: number;
    conMod: number;
    attackBonus: number;
    moveRange: number;
    attackRange: number;
    baseDamage: number;
    texture: string;
  }): TacticalUnit {
    const { x, y } = this.gridToScreen(cfg.col, cfg.row);
    const sprite = this.add
      .image(x, y + TILE_H / 2 - 10, cfg.texture, 0)
      .setDepth(20 + cfg.col + cfg.row);

    const hpBg = this.add
      .rectangle(x, y - 18, 34, 5, 0x0f172a)
      .setDepth(200);
    const hpFill = this.add
      .rectangle(
        x,
        y - 18,
        32,
        3,
        cfg.team === 'player' ? 0x22c55e : 0xf43f5e,
      )
      .setDepth(201);

    const selectRing = this.add.graphics().setDepth(8);

    return {
      ...cfg,
      maxHp: cfg.hp,
      initiative: 0,
      statuses: { burned: 0, stunned: 0, shielded: 0 },
      sprite,
      hpBg,
      hpFill,
      selectRing,
    };
  }

  private rollInitiative(): void {
    for (const u of this.units) {
      u.initiative = Phaser.Math.Between(1, 20) + u.dexMod;
    }
    this.turnOrder = [...this.units]
      .sort((a, b) => b.initiative - a.initiative)
      .map((u) => u.id);
    this.turnIndex = 0;

    EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
      text: `Initiative rolled! First: ${this.getCurrentUnit()?.name} (${this.getCurrentUnit()?.initiative}).`,
      tone: 'info',
    });
  }

  private getCurrentUnit(): TacticalUnit | undefined {
    const id = this.turnOrder[this.turnIndex];
    return this.units.find((u) => u.id === id && u.hp > 0);
  }

  private getEffectiveAc(unit: TacticalUnit): number {
    return unit.ac + (unit.statuses.shielded > 0 ? 3 : 0);
  }

  private getUnitAt(col: number, row: number): TacticalUnit | undefined {
    return this.units.find(
      (u) => u.hp > 0 && u.col === col && u.row === row,
    );
  }

  private manhattan(c1: number, r1: number, c2: number, r2: number): number {
    return Math.abs(c1 - c2) + Math.abs(r1 - r2);
  }

  private beginCurrentUnitTurn(): void {
    if (this.outcome !== 'ongoing') return;
    const unit = this.getCurrentUnit();
    if (!unit) {
      this.advanceTurn();
      return;
    }

    // Tick statuses at start of turn
    if (unit.statuses.shielded > 0) {
      unit.statuses.shielded -= 1;
    }

    if (unit.statuses.burned > 0) {
      unit.statuses.burned -= 1;
      this.applyDamage(unit, 6);
      this.showPop(unit, '-6 BURN', '#fb923c');
      EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
        text: `${unit.name} suffers 6 Burn damage!`,
        tone: 'warn',
      });
      this.checkOutcome();
      if (unit.hp <= 0 || this.outcome !== 'ongoing') {
        if (this.outcome === 'ongoing') this.advanceTurn();
        return;
      }
    }

    if (unit.statuses.stunned > 0) {
      unit.statuses.stunned -= 1;
      this.showPop(unit, 'STUNNED!', '#fde047');
      EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
        text: `${unit.name} is Stunned and loses their turn!`,
        tone: 'warn',
      });
      this.time.delayedCall(550, () => this.advanceTurn());
      return;
    }

    if (unit.team === 'player') {
      this.actionOrbs = this.maxOrbs;
      this.actionMode = 'move';
      this.redrawHighlights();
      this.emitState();
    } else {
      this.redrawHighlights();
      this.emitState();
      void this.executeSingleEnemyTurn(unit);
    }
  }

  private advanceTurn(): void {
    if (this.outcome !== 'ongoing') return;
    for (let step = 0; step < this.turnOrder.length; step++) {
      this.turnIndex = (this.turnIndex + 1) % this.turnOrder.length;
      const candidate = this.getCurrentUnit();
      if (candidate && candidate.hp > 0) {
        this.beginCurrentUnitTurn();
        return;
      }
    }
  }

  private refreshDragonTelegraph(): void {
    const wyrm = this.units.find((u) => u.id === 'wyrm' && u.hp > 0);
    if (!wyrm) {
      this.dangerTiles = [];
      return;
    }
    this.dangerTiles = [];
    for (let step = 1; step <= 3; step++) {
      const nr = wyrm.row + step;
      if (nr < GRID_SIZE) {
        this.dangerTiles.push({ col: wyrm.col, row: nr });
      }
    }
  }

  private redrawHighlights(): void {
    const g = this.highlightGraphics;
    g.clear();

    const current = this.getCurrentUnit();
    for (const u of this.units) {
      u.selectRing.clear();
      if (u.hp > 0 && u.id === current?.id) {
        const { x, y } = this.gridToScreen(u.col, u.row);
        u.selectRing.lineStyle(2, u.team === 'player' ? 0xfde047 : 0xf43f5e, 1);
        u.selectRing.strokeEllipse(x, y + TILE_H / 2 + 4, 34, 16);
      }
    }

    for (const dt of this.dangerTiles) {
      this.drawTileDiamond(g, dt.col, dt.row, 0xef4444, 0.35, 0xf87171);
    }

    if (!current || current.team !== 'player' || this.outcome !== 'ongoing') {
      return;
    }

    if (this.actionMode === 'move' && this.actionOrbs >= 1) {
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const dist = this.manhattan(current.col, current.row, c, r);
          if (
            dist > 0 &&
            dist <= current.moveRange &&
            !this.blockedTiles.has(`${c},${r}`) &&
            !this.getUnitAt(c, r)
          ) {
            this.drawTileDiamond(g, c, r, 0x22c55e, 0.28, 0x4ade80);
          }
        }
      }
    } else if (
      (this.actionMode === 'attack' && this.actionOrbs >= 1) ||
      (this.actionMode === 'special' && this.actionOrbs >= 2)
    ) {
      const range =
        this.actionMode === 'special'
          ? current.attackRange + 1
          : current.attackRange;
      for (const enemy of this.units) {
        if (enemy.team !== 'enemy' || enemy.hp <= 0) continue;
        if (
          this.manhattan(current.col, current.row, enemy.col, enemy.row) <=
          range
        ) {
          this.drawTileDiamond(g, enemy.col, enemy.row, 0xf97316, 0.42, 0xfde047);
        }
      }
    }
  }

  private drawTileDiamond(
    g: Phaser.GameObjects.Graphics,
    col: number,
    row: number,
    fillColor: number,
    alpha: number,
    strokeColor: number,
  ): void {
    const { x, y } = this.gridToScreen(col, row);
    g.fillStyle(fillColor, alpha);
    g.lineStyle(2, strokeColor, 0.95);
    g.beginPath();
    g.moveTo(x, y + 2);
    g.lineTo(x + TILE_W / 2 - 3, y + TILE_H / 2);
    g.lineTo(x, y + TILE_H - 2);
    g.lineTo(x - TILE_W / 2 + 3, y + TILE_H / 2);
    g.closePath();
    g.fillPath();
    g.strokePath();
  }

  private handleTileClick(col: number, row: number): void {
    const current = this.getCurrentUnit();
    if (!current || current.team !== 'player') return;

    const clickedUnit = this.getUnitAt(col, row);

    if (this.actionMode === 'move' && this.actionOrbs >= 1) {
      const dist = this.manhattan(current.col, current.row, col, row);
      if (
        dist > 0 &&
        dist <= current.moveRange &&
        !this.blockedTiles.has(`${col},${row}`) &&
        !clickedUnit
      ) {
        this.moveUnit(current, col, row);
        this.actionOrbs -= 1;
        this.redrawHighlights();
        this.emitState();
      }
      return;
    }

    const cost = this.actionMode === 'special' ? 2 : 1;
    const range =
      this.actionMode === 'special'
        ? current.attackRange + 1
        : current.attackRange;

    if (
      clickedUnit &&
      clickedUnit.team === 'enemy' &&
      this.actionOrbs >= cost &&
      this.manhattan(current.col, current.row, col, row) <= range
    ) {
      this.actionOrbs -= cost;
      if (this.actionMode === 'special') {
        this.performClassSpecial(current, clickedUnit);
      } else {
        this.performD20Attack(current, clickedUnit, current.baseDamage);
      }
      this.checkOutcome();
      this.redrawHighlights();
      this.emitState();
    }
  }

  private performClassSpecial(
    attacker: TacticalUnit,
    primaryTarget: TacticalUnit,
  ): void {
    if (attacker.heroClass === 'yodha') {
      // Shield Bash + Kavach Stance (+3 AC)
      attacker.statuses.shielded = 2;
      this.showPop(attacker, 'SHIELDED (+3 AC)', '#38bdf8');
      this.performD20Attack(attacker, primaryTarget, Math.round(attacker.baseDamage * 1.4));
      if (primaryTarget.hp > 0) {
        const save = rollSavingThrow(primaryTarget.conMod, 12);
        if (!save.success) {
          primaryTarget.statuses.stunned = 1;
          this.showPop(primaryTarget, 'STUNNED!', '#fde047');
        }
      }
      return;
    }

    if (attacker.heroClass === 'rishi') {
      // Agni Mantra: True AoE within 1 tile of target (DEX save DC 13)
      const targets = this.units.filter(
        (u) =>
          u.team === 'enemy' &&
          u.hp > 0 &&
          this.manhattan(primaryTarget.col, primaryTarget.row, u.col, u.row) <= 1,
      );
      for (const foe of targets) {
        const save = rollSavingThrow(foe.dexMod, 13);
        const rawDmg = Math.round(attacker.baseDamage * 1.5);
        const dmg = save.success ? Math.floor(rawDmg / 2) : rawDmg;
        this.applyDamage(foe, dmg);
        if (!save.success && foe.hp > 0) {
          foe.statuses.burned = 2;
        }
        this.showPop(
          foe,
          save.success ? `-${dmg} (SAVED)` : `-${dmg} BURNED!`,
          '#fb923c',
        );
      }
      SoundEngine.playSpecial();
      EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
        text: `Rishi casts Agni Mantra AoE hitting ${targets.length} foe(s)!`,
        tone: 'crit',
      });
      return;
    }

    // Vanara Scout or Village Archer: Precision / Pinning Shot (Stuns on failed DEX save)
    this.performD20Attack(
      attacker,
      primaryTarget,
      Math.round(attacker.baseDamage * 1.45),
    );
    if (primaryTarget.hp > 0) {
      const save = rollSavingThrow(primaryTarget.dexMod, 13);
      if (!save.success) {
        primaryTarget.statuses.stunned = 1;
        this.showPop(primaryTarget, 'PINNED!', '#fde047');
      }
    }
  }

  private moveUnit(unit: TacticalUnit, col: number, row: number): void {
    unit.col = col;
    unit.row = row;
    const { x, y } = this.gridToScreen(col, row);
    this.tweens.add({
      targets: unit.sprite,
      x,
      y: y + TILE_H / 2 - 10,
      duration: 180,
      ease: 'Quad.easeOut',
    });
    unit.sprite.setDepth(20 + col + row);
    unit.hpBg.setPosition(x, y - 18);
    unit.hpFill.setPosition(x, y - 18);
  }

  private applyDamage(target: TacticalUnit, dmg: number): void {
    target.hp = Math.max(0, target.hp - dmg);
    target.hpFill.width = 32 * (target.hp / target.maxHp);
    if (target.hp <= 0) {
      target.sprite.setVisible(false);
      target.hpBg.setVisible(false);
      target.hpFill.setVisible(false);
      target.selectRing.clear();
      if (target.id === 'wyrm') {
        this.dangerTiles = [];
      }
    }
  }

  private performD20Attack(
    attacker: TacticalUnit,
    target: TacticalUnit,
    baseDamage: number,
  ): void {
    const targetAc = this.getEffectiveAc(target);
    const critThreshold = attacker.heroClass === 'vanara_scout' ? 19 : 20;
    const roll = rollD20Attack({
      attackMod: attacker.attackBonus,
      targetAc,
      baseDamage,
      critThreshold,
    });

    if (!roll.hit) {
      this.showPop(
        target,
        roll.isCritFail ? 'NAT 1 MISS!' : `MISS (${roll.total} vs AC ${targetAc})`,
        '#94a3b8',
      );
      EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
        text: `${attacker.name} rolled ${roll.d20}+${roll.attackMod}=${roll.total} vs AC ${targetAc} — MISS!`,
        tone: 'warn',
      });
      return;
    }

    this.applyDamage(target, roll.damage);
    SoundEngine.playAttack();
    const { x, y } = this.gridToScreen(target.col, target.row);
    const fx = this.add.image(x, y + TILE_H / 2 - 8, 'fx_slash').setDepth(250);
    this.tweens.add({
      targets: fx,
      alpha: 0,
      scale: 1.3,
      duration: 200,
      onComplete: () => fx.destroy(),
    });

    this.showPop(
      target,
      roll.isCrit
        ? `CRIT -${roll.damage}! (${roll.total} vs AC ${targetAc})`
        : `-${roll.damage} (${roll.total} vs AC ${targetAc})`,
      roll.isCrit ? '#f43f5e' : '#fbbf24',
    );
    EventBus.emitTyped(GameEvents.ADVENTURE_LOG, {
      text: `${attacker.name} hits ${target.name} (${roll.total} vs AC ${targetAc}${roll.isCrit ? ' CRIT!' : ''}) for ${roll.damage} dmg.`,
      tone: roll.isCrit ? 'crit' : 'info',
    });
  }

  private async executeSingleEnemyTurn(enemy: TacticalUnit): Promise<void> {
    await this.waitMs(420);
    if (this.outcome !== 'ongoing' || enemy.hp <= 0) return;

    const players = this.units.filter((u) => u.team === 'player' && u.hp > 0);
    if (players.length === 0) return;

    if (enemy.id === 'wyrm') {
      for (const dt of this.dangerTiles) {
        const { x, y } = this.gridToScreen(dt.col, dt.row);
        const flame = this.add.image(x, y + TILE_H / 2 - 4, 'fx_fire').setDepth(260);
        this.tweens.add({
          targets: flame,
          alpha: 0,
          scale: 1.8,
          duration: 380,
          onComplete: () => flame.destroy(),
        });
        const victim = this.getUnitAt(dt.col, dt.row);
        if (victim && victim.team === 'player') {
          const save = rollSavingThrow(victim.dexMod, 13);
          const dmg = save.success ? Math.floor(enemy.baseDamage / 2) : enemy.baseDamage;
          this.applyDamage(victim, dmg);
          if (!save.success && victim.hp > 0) {
            victim.statuses.burned = 2;
          }
          this.showPop(
            victim,
            save.success ? `-${dmg} (DEX SAVE)` : `-${dmg} BURNED!`,
            '#fb923c',
          );
        }
      }
      const target = players[0];
      if (target && enemy.col !== target.col) {
        const nextCol = enemy.col + Math.sign(target.col - enemy.col);
        if (!this.getUnitAt(nextCol, enemy.row) && !this.blockedTiles.has(`${nextCol},${enemy.row}`)) {
          this.moveUnit(enemy, nextCol, enemy.row);
        }
      }
      this.refreshDragonTelegraph();
    } else {
      const target = players.reduce((best, p) =>
        this.manhattan(enemy.col, enemy.row, p.col, p.row) <
        this.manhattan(enemy.col, enemy.row, best.col, best.row)
          ? p
          : best,
      );
      const dist = this.manhattan(enemy.col, enemy.row, target.col, target.row);
      if (dist > 1) {
        const dc = Math.sign(target.col - enemy.col);
        const dr = Math.sign(target.row - enemy.row);
        const steps = dc !== 0 ? [{ c: enemy.col + dc, r: enemy.row }] : [];
        if (dr !== 0) steps.push({ c: enemy.col, r: enemy.row + dr });
        for (const step of steps) {
          if (
            step.c >= 0 &&
            step.c < GRID_SIZE &&
            step.r >= 0 &&
            step.r < GRID_SIZE &&
            !this.blockedTiles.has(`${step.c},${step.r}`) &&
            !this.getUnitAt(step.c, step.r)
          ) {
            this.moveUnit(enemy, step.c, step.r);
            break;
          }
        }
      }
      if (this.manhattan(enemy.col, enemy.row, target.col, target.row) <= enemy.attackRange) {
        this.performD20Attack(enemy, target, enemy.baseDamage);
      }
    }

    this.checkOutcome();
    if (this.outcome === 'ongoing') {
      this.advanceTurn();
    }
  }

  private waitMs(ms: number): Promise<void> {
    return new Promise((resolve) => {
      this.time.delayedCall(ms, resolve);
    });
  }

  private checkOutcome(): void {
    const aliveEnemies = this.units.filter((u) => u.team === 'enemy' && u.hp > 0);
    const alivePlayers = this.units.filter((u) => u.team === 'player' && u.hp > 0);

    if (aliveEnemies.length === 0) {
      this.outcome = 'victory';
      SoundEngine.playQuestComplete();
    } else if (alivePlayers.length === 0) {
      this.outcome = 'defeat';
    }
    this.emitState();
  }

  private showPop(unit: TacticalUnit, text: string, color: string): void {
    const { x, y } = this.gridToScreen(unit.col, unit.row);
    const lbl = this.add
      .text(x, y - 28, text, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color,
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(300);

    this.tweens.add({
      targets: lbl,
      y: y - 50,
      alpha: 0,
      duration: 850,
      onComplete: () => lbl.destroy(),
    });
  }

  private getSpecialLabel(unit?: TacticalUnit): string {
    if (!unit) return 'Special';
    if (unit.heroClass === 'yodha') return 'Shield Bash';
    if (unit.heroClass === 'rishi') return 'Agni Mantra AoE';
    if (unit.heroClass === 'vanara_scout') return 'Shadow Snare';
    return 'Pinning Shot';
  }

  private emitState(): void {
    const current = this.getCurrentUnit() || this.units[0];
    const enemiesRemaining = this.units.filter(
      (u) => u.team === 'enemy' && u.hp > 0,
    ).length;

    const initiativeOrder: TacticalInitiativeItem[] = this.turnOrder
      .map((id) => this.units.find((u) => u.id === id))
      .filter((u): u is TacticalUnit => Boolean(u && u.hp > 0))
      .map((u) => {
        const statuses: string[] = [];
        if (u.statuses.burned > 0) statuses.push('BURN');
        if (u.statuses.stunned > 0) statuses.push('STUN');
        if (u.statuses.shielded > 0) statuses.push('AC+3');
        return {
          id: u.id,
          name: u.name,
          team: u.team,
          initiative: u.initiative,
          isCurrent: u.id === current?.id,
          statuses,
        };
      });

    EventBus.emitTyped(GameEvents.TACTICAL_STATE_UPDATE, {
      turn: current?.team === 'enemy' ? 'enemy' : 'player',
      actionOrbs: this.actionOrbs,
      maxOrbs: this.maxOrbs,
      enemiesRemaining,
      selectedUnitName: current?.name || 'Hero',
      selectedUnitHp: current?.hp || 0,
      selectedUnitMaxHp: current?.maxHp || 100,
      selectedUnitAc: current ? this.getEffectiveAc(current) : 10,
      specialLabel: this.getSpecialLabel(current),
      actionMode: this.actionMode,
      outcome: this.outcome,
      initiativeOrder,
    });
  }
}
