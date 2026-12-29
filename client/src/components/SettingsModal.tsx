import { LANGUAGES } from '../i18n/translations';
import type { ControlSettings, LanguageCode } from '../types/game';

interface SettingsModalProps {
  musicEnabled: boolean;
  musicVolume: number;
  sfxEnabled: boolean;
  language: LanguageCode;
  controlSettings: ControlSettings;
  onToggleMusic: () => void;
  onMusicVolumeChange: (volume: number) => void;
  onToggleSfx: () => void;
  onSelectLanguage: (lang: LanguageCode) => void;
  onControlSettingsChange: (next: ControlSettings) => void;
  onClose: () => void;
}

export function SettingsModal({
  musicEnabled,
  musicVolume,
  sfxEnabled,
  language,
  controlSettings,
  onToggleMusic,
  onMusicVolumeChange,
  onToggleSfx,
  onSelectLanguage,
  onControlSettingsChange,
  onClose,
}: SettingsModalProps) {
  return (
    <div className="dialogue-backdrop" role="dialog" aria-modal="true">
      <div className="journal-modal" style={{ maxWidth: 460 }}>
        <div className="dialogue-header">
          <div>
            <h2 className="dialogue-npc-name">Settings</h2>
            <p className="dialogue-npc-title">Audio & Language Preferences</p>
          </div>
          <button
            type="button"
            className="dialogue-close-btn"
            onClick={onClose}
          >
            Close [ESC]
          </button>
        </div>

        <div className="settings-list">
          <div className="settings-row">
            <span>Background Music (Realm Ragas)</span>
            <button
              type="button"
              className={`dialogue-tab-btn ${musicEnabled ? 'is-active' : ''}`}
              onClick={onToggleMusic}
            >
              {musicEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="settings-row">
            <span>Music Volume ({Math.round(musicVolume * 100)}%)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(musicVolume * 100)}
              onChange={(e) => onMusicVolumeChange(Number(e.target.value) / 100)}
              style={{ width: 130, accentColor: '#f59e0b' }}
            />
          </div>

          <div className="settings-row">
            <span>Sound Effects (Combat & Coins)</span>
            <button
              type="button"
              className={`dialogue-tab-btn ${sfxEnabled ? 'is-active' : ''}`}
              onClick={onToggleSfx}
            >
              {sfxEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="settings-row">
            <span>Language</span>
            <select
              className="hud-lang-select"
              value={language}
              onChange={(e) => onSelectLanguage(e.target.value as LanguageCode)}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label} ({lang.nativeLabel})
                </option>
              ))}
            </select>
          </div>

          <div className="settings-row">
            <span>Touch Controls</span>
            <select
              className="hud-lang-select"
              value={controlSettings.touchMode}
              onChange={(e) =>
                onControlSettingsChange({
                  ...controlSettings,
                  touchMode: e.target.value as ControlSettings['touchMode'],
                })
              }
            >
              <option value="auto">Auto (Mobile)</option>
              <option value="on">Always ON</option>
              <option value="off">OFF</option>
            </select>
          </div>

          <div className="settings-row">
            <span>Touch Layout</span>
            <select
              className="hud-lang-select"
              value={controlSettings.touchLayout}
              onChange={(e) =>
                onControlSettingsChange({
                  ...controlSettings,
                  touchLayout: e.target.value as ControlSettings['touchLayout'],
                })
              }
            >
              <option value="classic">Classic</option>
              <option value="compact">Compact</option>
              <option value="mirrored">Mirrored (Left-Handed)</option>
            </select>
          </div>

          <div className="settings-row">
            <span>Touch Button Size ({Math.round(controlSettings.buttonScale * 100)}%)</span>
            <input
              type="range"
              min={80}
              max={135}
              value={Math.round(controlSettings.buttonScale * 100)}
              onChange={(e) =>
                onControlSettingsChange({
                  ...controlSettings,
                  buttonScale: Number(e.target.value) / 100,
                })
              }
              style={{ width: 120, accentColor: '#f59e0b' }}
            />
          </div>

          <div className="settings-row">
            <span>Swap Attack / Jump Buttons</span>
            <button
              type="button"
              className={`dialogue-tab-btn ${controlSettings.swapAttackJump ? 'is-active' : ''}`}
              onClick={() =>
                onControlSettingsChange({
                  ...controlSettings,
                  swapAttackJump: !controlSettings.swapAttackJump,
                })
              }
            >
              {controlSettings.swapAttackJump ? 'SWAPPED' : 'DEFAULT'}
            </button>
          </div>

          <div className="settings-row">
            <span>Gamepad Support</span>
            <button
              type="button"
              className={`dialogue-tab-btn ${controlSettings.gamepadEnabled ? 'is-active' : ''}`}
              onClick={() =>
                onControlSettingsChange({
                  ...controlSettings,
                  gamepadEnabled: !controlSettings.gamepadEnabled,
                })
              }
            >
              {controlSettings.gamepadEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
