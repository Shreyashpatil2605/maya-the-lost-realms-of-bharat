import { sumEquipmentBonuses } from '../game/data/equipment';
import { formatModifier, getClassDerivedStats } from '../game/systems/d20Rules';
import {
  HERO_CLASSES,
  type AbilityKey,
  type EquippedGear,
  type HeroAttributes,
  type HeroClassId,
  type WorldState,
} from '../types/game';

interface CharacterSheetModalProps {
  heroClass: HeroClassId;
  equipped: EquippedGear;
  bonusAttributes: Partial<HeroAttributes>;
  unspentPoints: number;
  worldState?: WorldState;
  level: number;
  xp: number;
  xpToNext: number;
  health: number;
  maxHealth: number;
  coins: number;
  onSpendPoint: (key: AbilityKey) => void;
  onClose: () => void;
}

const ABILITY_LABELS: Array<{ key: AbilityKey; label: string }> = [
  { key: 'str', label: 'STR' },
  { key: 'dex', label: 'DEX' },
  { key: 'con', label: 'CON' },
  { key: 'int', label: 'INT' },
  { key: 'wis', label: 'WIS' },
  { key: 'cha', label: 'CHA' },
];

export function CharacterSheetModal({
  heroClass,
  equipped,
  bonusAttributes,
  unspentPoints,
  worldState,
  level,
  xp,
  xpToNext,
  health,
  maxHealth,
  coins,
  onSpendPoint,
  onClose,
}: CharacterSheetModalProps) {
  const cls = HERO_CLASSES[heroClass];
  const derived = getClassDerivedStats(heroClass, level, bonusAttributes);
  const gear = sumEquipmentBonuses(equipped);

  return (
    <div className="dialogue-backdrop" role="dialog" aria-modal="true">
      <div className="journal-modal" style={{ maxWidth: 560 }}>
        <div className="dialogue-header">
          <div>
            <h2 className="dialogue-npc-name">
              {cls.name} — Level {level}
            </h2>
            <p className="dialogue-npc-title">{cls.archetype}</p>
          </div>
          <button
            type="button"
            className="dialogue-close-btn"
            onClick={onClose}
          >
            Close [ESC]
          </button>
        </div>

        <p className="dialogue-text" style={{ marginBottom: 10 }}>
          {cls.description}
        </p>

        {unspentPoints > 0 && (
          <p className="riddle-feedback is-success" style={{ marginBottom: 10 }}>
            Level-Up Bonus! You have <strong>{unspentPoints}</strong> unspent
            attribute point(s). Click <strong>+1</strong> below to upgrade!
          </p>
        )}

        <div className="dnd-stat-grid">
          {ABILITY_LABELS.map(({ key, label }) => (
            <div key={key} className="dnd-stat-box">
              <span className="dnd-stat-label">{label}</span>
              <span className="dnd-stat-val">
                {formatModifier(derived.mods[key])}
              </span>
              <span className="dnd-stat-score">
                {derived.effectiveAttrs[key]}
              </span>
              {unspentPoints > 0 && (
                <button
                  type="button"
                  className="dialogue-chip"
                  style={{ marginTop: 4, padding: '2px 8px', fontSize: 10 }}
                  onClick={() => onSpendPoint(key)}
                >
                  +1
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="settings-list" style={{ marginTop: 12 }}>
          <div className="settings-row">
            <span>Reputation Title</span>
            <strong style={{ color: '#fbbf24' }}>
              {worldState?.title || 'Unknown Wanderer'}
            </strong>
          </div>
          <div className="settings-row">
            <span>Deeds (Heroic / Compassionate / Betrayals)</span>
            <strong>
              {worldState?.reputation.heroicActions || 0} /{' '}
              {worldState?.reputation.compassionateChoices || 0} /{' '}
              {worldState?.reputation.betrayals || 0}
            </strong>
          </div>
          <div className="settings-row">
            <span>Armor Class (AC)</span>
            <strong>
              {derived.ac + gear.acBonus}
              {gear.acBonus > 0 ? ` (+${gear.acBonus} gear)` : ''}
            </strong>
          </div>
          <div className="settings-row">
            <span>Proficiency / Attack Bonus</span>
            <strong>
              +{derived.proficiencyBonus} / +
              {derived.attackBonus + gear.attackBonus} to hit
            </strong>
          </div>
          <div className="settings-row">
            <span>Hit Points</span>
            <strong>
              {health} / {maxHealth}
            </strong>
          </div>
          <div className="settings-row">
            <span>Experience (XP)</span>
            <strong>
              {xp} / {xpToNext}
            </strong>
          </div>
          <div className="settings-row">
            <span>Melee / Chakra Damage</span>
            <strong>
              {derived.meleeDamage + gear.damageBonus} /{' '}
              {derived.specialDamage + gear.damageBonus} (Crit ×2 on{' '}
              {heroClass === 'vanara_scout' ? '19–20' : '20'})
            </strong>
          </div>
          <div className="settings-row">
            <span>Gold / Mudra Coins</span>
            <strong>{coins}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
