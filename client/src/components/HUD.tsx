import { LANGUAGES, UI_STRINGS } from '../i18n/translations';
import {
  HERO_CLASSES,
  type InteractionPromptPayload,
  type LanguageCode,
  type MinimapSnapshot,
  type PlayerHudSnapshot,
} from '../types/game';
import { Minimap } from './Minimap';

export interface AdventureLogEntry {
  text: string;
  tone?: 'info' | 'crit' | 'warn';
}

interface HUDProps {
  hud: PlayerHudSnapshot;
  coins: number;
  completedQuests: number;
  totalQuests: number;
  unspentPoints: number;
  language: LanguageCode;
  adventureLog: AdventureLogEntry[];
  proximityPrompt: InteractionPromptPayload | null;
  bannerMessage: string | null;
  minimap: MinimapSnapshot | null;
  bossHud?: { name: string; hp: number; maxHp: number; enraged: boolean } | null;
  onToggleTutorial?: () => void;
  onLanguageChange: (lang: LanguageCode) => void;
  onOpenQuests: () => void;
  onOpenInventory: () => void;
  onOpenCompanions: () => void;
  onOpenAchievements: () => void;
  onOpenSheet: () => void;
  onOpenRelationships: () => void;
  onOpenPause: () => void;
}

export function HUD({
  hud,
  coins,
  completedQuests,
  totalQuests,
  unspentPoints,
  language,
  adventureLog,
  proximityPrompt,
  bannerMessage,
  minimap,
  bossHud,
  onToggleTutorial,
  onLanguageChange,
  onOpenQuests,
  onOpenInventory,
  onOpenCompanions,
  onOpenAchievements,
  onOpenSheet,
  onOpenRelationships,
  onOpenPause,
}: HUDProps) {
  const strings = UI_STRINGS[language] || UI_STRINGS.en;
  const healthPct = Math.max(
    0,
    Math.min(100, (hud.health / hud.maxHealth) * 100),
  );
  const xpPct = Math.max(0, Math.min(100, (hud.xp / hud.xpToNext) * 100));
  const clsName = HERO_CLASSES[hud.heroClass]?.name || 'Yodha';

  return (
    <div className="hud-layer">
      <div className="hud-top">
        <div className="hud-card hud-stats">
          <div className="hud-title-row">
            <span className="hud-badge">
              {clsName} Lv.{hud.level}
            </span>
            <span className="hud-region">{hud.regionName}</span>
          </div>
          <div className="hud-bar-row">
            <span className="hud-label">HP</span>
            <div className="hud-health-track">
              <div
                className="hud-health-fill"
                style={{ width: `${healthPct}%` }}
              />
            </div>
            <span className="hud-value">
              {hud.health}/{hud.maxHealth}
            </span>
          </div>
          <div className="hud-bar-row" style={{ marginTop: 4 }}>
            <span className="hud-label">XP</span>
            <div className="hud-health-track" style={{ height: 6 }}>
              <div
                className="hud-xp-fill"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <span className="hud-value">
              {hud.xp}/{hud.xpToNext}
            </span>
          </div>
          <div className="hud-meta-row">
            <span>AC: {hud.ac}</span>
            <span>
              {strings.coinsLabel}: {coins}
            </span>
            <span>
              {strings.questsLabel}: {completedQuests}/{totalQuests}
            </span>
          </div>
        </div>

        <div className="hud-right-stack">
          <div className="hud-card hud-controls">
            <div>
              <kbd>A/D</kbd> Move &nbsp; <kbd>W/K</kbd> Jump/2xJump &nbsp; <kbd>E</kbd> Talk
            </div>
            <div>
              <kbd>F/Space</kbd> Sword (d20) &nbsp; <kbd>Q</kbd> Chakra Wave
            </div>
          </div>
          <div className="hud-btn-row">
            <select
              className="hud-lang-select"
              aria-label="Select language"
              value={language}
              onChange={(e) => {
                onLanguageChange(e.target.value as LanguageCode);
                e.currentTarget.blur();
              }}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeLabel}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="hud-action-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSheet();
              }}
            >
              Hero [C]{unspentPoints > 0 ? ` (+${unspentPoints})` : ''}
            </button>
            <button
              type="button"
              className="hud-action-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenQuests();
              }}
            >
              {strings.questsBtn}
            </button>
            <button
              type="button"
              className="hud-action-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenInventory();
              }}
            >
              {strings.bagBtn}
            </button>
            <button
              type="button"
              className="hud-action-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenCompanions();
              }}
            >
              Pets [B]
            </button>
            <button
              type="button"
              className="hud-action-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenAchievements();
              }}
            >
              Trophies
            </button>
            <button
              type="button"
              className="hud-action-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenRelationships();
              }}
            >
              Trust [R]
            </button>
            <button
              type="button"
              className="hud-action-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenPause();
              }}
            >
              Pause [P]
            </button>
            {onToggleTutorial && (
              <button
                type="button"
                className="hud-action-btn"
                title="Toggle Quick Guide"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleTutorial();
                }}
              >
                Guide
              </button>
            )}
            <button
              type="button"
              className="hud-action-btn"
              title="Toggle Fullscreen"
              onClick={(e) => {
                e.currentTarget.blur();
                if (!document.fullscreenElement) {
                  void document.documentElement.requestFullscreen?.();
                } else {
                  void document.exitFullscreen?.();
                }
              }}
            >
              Full
            </button>
          </div>
        </div>
      </div>

      {bossHud && bossHud.hp > 0 && (
        <div className="hud-card boss-hud-bar">
          <div className="boss-hud-title">
            <span>{bossHud.name}</span>
            <span style={{ color: bossHud.enraged ? '#f87171' : '#fde047' }}>
              {bossHud.enraged ? 'ENRAGED PHASE II · ' : ''}
              {bossHud.hp}/{bossHud.maxHp}
            </span>
          </div>
          <div className="boss-hud-track">
            <div
              className="boss-hud-fill"
              style={{
                width: `${Math.max(0, Math.min(100, (bossHud.hp / bossHud.maxHp) * 100))}%`,
                background: bossHud.enraged
                  ? 'linear-gradient(90deg, #dc2626, #f97316)'
                  : 'linear-gradient(90deg, #9333ea, #c084fc)',
              }}
            />
          </div>
        </div>
      )}

      {bannerMessage && (
        <div className="hud-banner" role="status">
          {bannerMessage}
        </div>
      )}

      <div className="hud-bottom-row">
        {adventureLog.length > 0 && (
          <div className="hud-card hud-log">
            {adventureLog.map((entry, idx) => (
              <div
                key={idx}
                className={`hud-log-line is-${entry.tone || 'info'}`}
              >
                {entry.text}
              </div>
            ))}
          </div>
        )}

        {proximityPrompt && (
          <div className="hud-prompt" role="status">
            <span className="hud-prompt-dot" />
            <span>{proximityPrompt.promptText}</span>
          </div>
        )}

        <Minimap snapshot={minimap} />
      </div>
    </div>
  );
}
