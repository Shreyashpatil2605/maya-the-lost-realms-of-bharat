import { useState } from 'react';
import type { StoryEnding } from '../types/game';

interface VictoryModalProps {
  ending: StoryEnding | null;
  reputationTitle: string;
  coins: number;
  completedQuests: number;
  totalQuests: number;
  landmarksDiscovered?: number;
  onContinueExploring: () => void;
  onMainMenu: () => void;
}

export function VictoryModal({
  ending,
  reputationTitle,
  coins,
  completedQuests,
  totalQuests,
  landmarksDiscovered = 0,
  onContinueExploring,
  onMainMenu,
}: VictoryModalProps) {
  const [act, setAct] = useState<'climax' | 'epilogue'>('climax');
  const title = ending?.title || 'The Lost Realms Restored';
  const subtitle = ending?.subtitle || 'Journey Complete';
  const summary =
    ending?.summary ||
    'You defeated the Sky Guardian and shaped the fate of Bharat.';
  const accent = ending?.accentColor || '#86efac';

  const epilogueText =
    ending?.endingId === 'heroic'
      ? 'Across the Forgotten Village, Temple of Echoes, Desert Kingdom, and Sky Citadel, diyas burn bright once more. Bards sing of your mercy and valor, and the Veil of MĀYĀ shines whole.'
      : ending?.endingId === 'fallen'
        ? 'The Sky Guardian falls, yet whispers of your ruthless choices echo through the four realms. Power is yours—though the villages watch the horizon with cautious eyes.'
        : 'Through hard compromises and steady courage, balance returns to Bharat. Neither pure light nor shadow claims the throne, and the realms endure.';

  return (
    <div className="dialogue-backdrop" role="dialog" aria-modal="true">
      <div
        className="gameover-modal"
        style={{ borderColor: accent, maxWidth: 540 }}
      >
        <div className="intro-act" style={{ color: accent, marginBottom: 6 }}>
          {act === 'climax' ? 'FINALE · SKY CITADEL CROWN' : 'EPILOGUE · CHRONICLE OF BHARAT'}
        </div>
        <h2
          className="dialogue-npc-name"
          style={{ fontSize: 20, color: accent }}
        >
          {title}
        </h2>
        <p className="dialogue-npc-title" style={{ marginTop: 4 }}>
          {subtitle} • Title Earned: <strong>{reputationTitle}</strong>
        </p>
        <p className="dialogue-text" style={{ marginTop: 10 }}>
          {act === 'climax' ? summary : epilogueText}
        </p>
        <div className="victory-stats">
          <span>Coins: {coins}</span>
          <span>
            Quests: {completedQuests}/{totalQuests}
          </span>
          <span>Landmarks: {landmarksDiscovered}</span>
        </div>
        <div className="menu-actions" style={{ marginTop: 14 }}>
          {act === 'climax' ? (
            <button
              type="button"
              className="menu-btn is-primary"
              onClick={() => setAct('epilogue')}
            >
              Read Final Epilogue -&gt;
            </button>
          ) : (
            <button
              type="button"
              className="menu-btn is-primary"
              onClick={onContinueExploring}
            >
              Continue Exploring
            </button>
          )}
          <button type="button" className="menu-btn" onClick={onMainMenu}>
            Return to Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
