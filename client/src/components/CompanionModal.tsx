import { COMPANION_CATALOG } from '../game/data/companions';
import type { CompanionId, CompanionProgress } from '../types/game';

interface CompanionModalProps {
  coins: number;
  companions: Record<CompanionId, CompanionProgress>;
  activeCompanionId: CompanionId | null;
  onSelectCompanion: (id: CompanionId | null) => void;
  onUnlockCompanion: (id: CompanionId, cost: number) => void;
  onClose: () => void;
}

export function CompanionModal({
  coins,
  companions,
  activeCompanionId,
  onSelectCompanion,
  onUnlockCompanion,
  onClose,
}: CompanionModalProps) {
  const list = Object.values(COMPANION_CATALOG);

  return (
    <div className="dialogue-backdrop" role="dialog" aria-modal="true">
      <div className="journal-modal" style={{ maxWidth: 560 }}>
        <div className="dialogue-header">
          <div>
            <h2 className="dialogue-npc-name">Magical Companions</h2>
            <p className="dialogue-npc-title">
              Equip one companion to assist you in battle, healing, or exploration · Coins: {coins}
            </p>
          </div>
          <button type="button" className="dialogue-close-btn" onClick={onClose}>
            Close [ESC]
          </button>
        </div>

        <div className="journal-list">
          {list.map((def) => {
            const prog = companions[def.id];
            const isActive = activeCompanionId === def.id;
            return (
              <div
                key={def.id}
                className="journal-item"
                style={{ borderColor: isActive ? def.accentColor : undefined }}
              >
                <div className="journal-item-top">
                  <span className="journal-item-title" style={{ color: def.accentColor }}>
                    {def.name} · {def.title}
                  </span>
                  <span className="journal-reward">
                    {prog?.unlocked ? `Lv.${prog.level} (${prog.xp}/${prog.xpToNext} XP)` : `${def.unlockCostCoins} Coins`}
                  </span>
                </div>
                <p className="journal-item-desc">
                  <strong>{def.abilityName}:</strong> {def.abilityDesc}
                </p>
                <p className="journal-item-desc" style={{ opacity: prog && prog.level >= 2 ? 1 : 0.65 }}>
                  <strong>{def.lv2AbilityName}:</strong> {def.lv2AbilityDesc}
                </p>
                <div style={{ marginTop: 8 }}>
                  {prog?.unlocked ? (
                    <button
                      type="button"
                      className={`dialogue-chip ${isActive ? 'is-selected-lang' : ''}`}
                      onClick={() => onSelectCompanion(isActive ? null : def.id)}
                    >
                      {isActive ? 'Dismiss Companion' : 'Summon Companion'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="dialogue-chip"
                      disabled={coins < def.unlockCostCoins}
                      onClick={() => onUnlockCompanion(def.id, def.unlockCostCoins)}
                    >
                      Unlock ({def.unlockCostCoins} Coins)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
