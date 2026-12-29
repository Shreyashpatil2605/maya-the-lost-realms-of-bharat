interface PauseModalProps {
  onResume: () => void;
  onOpenSettings: () => void;
  onReturnToMenu: () => void;
}

export function PauseModal({
  onResume,
  onOpenSettings,
  onReturnToMenu,
}: PauseModalProps) {
  return (
    <div className="dialogue-backdrop" role="dialog" aria-modal="true">
      <div className="gameover-modal" style={{ borderColor: '#c98a3b' }}>
        <h2 className="dialogue-npc-name" style={{ fontSize: 20 }}>
          Game Paused
        </h2>
        <p className="dialogue-npc-title" style={{ marginTop: 4 }}>
          Forgotten Village
        </p>

        <div className="menu-actions" style={{ marginTop: 16 }}>
          <button
            type="button"
            className="menu-btn is-primary"
            onClick={onResume}
          >
            Resume [P]
          </button>
          <button type="button" className="menu-btn" onClick={onOpenSettings}>
            Settings & Audio
          </button>
          <button type="button" className="menu-btn" onClick={onReturnToMenu}>
            Save & Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
