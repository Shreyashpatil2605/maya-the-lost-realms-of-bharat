import type { InitialSceneKey } from '../game/PhaserGame';
import { LANGUAGES } from '../i18n/translations';
import {
  HERO_CLASSES,
  REGIONS,
  type ChallengeModeId,
  type HeroClassId,
  type LanguageCode,
  type RegionId,
} from '../types/game';

interface MainMenuProps {
  hasSavedGame: boolean;
  language: LanguageCode;
  heroClass: HeroClassId;
  onSelectLanguage: (lang: LanguageCode) => void;
  onSelectClass: (cls: HeroClassId) => void;
  onNewGame: (startScene?: InitialSceneKey) => void;
  onContinueGame: () => void;
  onStartTacticalArena: () => void;
  onStartChallengeMode: (mode: ChallengeModeId) => void;
  onOpenAchievements: () => void;
  onOpenSaveSlots: () => void;
  onOpenSettings: () => void;
  onOpenShowcase: () => void;
}

export function MainMenu({
  hasSavedGame,
  language,
  heroClass,
  onSelectLanguage,
  onSelectClass,
  onNewGame,
  onContinueGame,
  onStartTacticalArena,
  onStartChallengeMode,
  onOpenAchievements,
  onOpenSaveSlots,
  onOpenSettings,
  onOpenShowcase,
}: MainMenuProps) {
  return (
    <div className="menu-overlay">
      <div className="menu-card">
        <span className="menu-eyebrow">SARVAM AI D&D ADVENTURE</span>
        <h1 className="menu-title">MĀYĀ</h1>
        <p className="menu-subtitle">The Lost Realms of Bharat</p>
        <p className="menu-desc">
          Choose your hero class, roll d20 skill checks with an AI Dungeon
          Master, battle Shadow Imps, and unseal the Northern Gate.
        </p>

        <div className="menu-class-grid">
          {(Object.keys(HERO_CLASSES) as HeroClassId[]).map((id) => {
            const cls = HERO_CLASSES[id];
            const selected = heroClass === id;
            const conMod = Math.floor((cls.attributes.con - 10) / 2);
            const dexMod = Math.floor((cls.attributes.dex - 10) / 2);
            const hp = cls.baseHealth + conMod * 8;
            const ac = cls.baseAc + dexMod;
            return (
              <button
                key={id}
                type="button"
                className={`menu-class-card ${selected ? 'is-selected' : ''}`}
                onClick={() => onSelectClass(id)}
              >
                <div className="menu-class-name">{cls.name}</div>
                <div className="menu-class-role">{cls.archetype}</div>
                <div className="menu-class-stats">
                  HP {hp} • AC {ac} • STR {cls.attributes.str} DEX {cls.attributes.dex} WIS {cls.attributes.wis}
                </div>
              </button>
            );
          })}
        </div>

        <div className="menu-actions">
          {hasSavedGame && (
            <button
              type="button"
              className="menu-btn is-primary"
              onClick={onContinueGame}
            >
              Continue Adventure
            </button>
          )}
          <button
            type="button"
            className={`menu-btn ${!hasSavedGame ? 'is-primary' : ''}`}
            onClick={() => onNewGame('ForgottenVillageScene')}
          >
            New Game (Forgotten Village)
          </button>
          <button
            type="button"
            className="menu-btn is-tactical"
            onClick={onStartTacticalArena}
          >
            2.5D Tactical Arena (Dragon Boss)
          </button>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <button
              type="button"
              className="menu-btn"
              style={{ borderColor: '#f59e0b', color: '#fde047' }}
              onClick={() => onStartChallengeMode('endless')}
            >
              Endless Adventure
            </button>
            <button
              type="button"
              className="menu-btn"
              style={{ borderColor: '#a855f7', color: '#e9d5ff' }}
              onClick={() => onStartChallengeMode('boss_rush')}
            >
              Challenge: Boss Rush
            </button>
            <button
              type="button"
              className="menu-btn"
              onClick={() => onStartChallengeMode('time_trial')}
            >
              Time Trial (90s)
            </button>
            <button
              type="button"
              className="menu-btn"
              onClick={() => onStartChallengeMode('no_damage')}
            >
              No-Damage Trial
            </button>
          </div>
          <button
            type="button"
            className="menu-btn"
            style={{ borderColor: '#86efac', color: '#bbf7d0' }}
            onClick={onOpenAchievements}
          >
            Achievements &amp; Leaderboards
          </button>
          <button type="button" className="menu-btn" onClick={onOpenSaveSlots}>
            Save Slots &amp; Cloud Sync
          </button>
          <button
            type="button"
            className="menu-btn"
            style={{ borderColor: '#38bdf8', color: '#bae6fd' }}
            onClick={onOpenShowcase}
          >
            Sarvam AI Showcase (NPC + Voice Demo)
          </button>
          <button type="button" className="menu-btn" onClick={onOpenSettings}>
            Settings & Audio
          </button>
        </div>

        <div className="menu-lang-section">
          <span className="menu-lang-label">Select Language</span>
          <div className="menu-lang-pills">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                className={`dialogue-chip ${
                  language === lang.code ? 'is-selected-lang' : ''
                }`}
                onClick={() => onSelectLanguage(lang.code)}
              >
                {lang.nativeLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="menu-realms-footer">
          {(Object.keys(REGIONS) as RegionId[]).map((rId, idx) => {
            const reg = REGIONS[rId];
            return (
              <button
                key={rId}
                type="button"
                className="dialogue-chip"
                style={{ fontSize: 10, padding: '3px 8px' }}
                onClick={() => onNewGame(reg.sceneKey as InitialSceneKey)}
              >
                {idx + 1}. {reg.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
