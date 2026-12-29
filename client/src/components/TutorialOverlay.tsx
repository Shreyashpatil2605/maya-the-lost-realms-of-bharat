export interface TutorialProgress {
  moved: boolean;
  talked: boolean;
  attacked: boolean;
  specialUsed: boolean;
}

interface TutorialOverlayProps {
  progress: TutorialProgress;
  onDismiss: () => void;
}

export function TutorialOverlay({
  progress,
  onDismiss,
}: TutorialOverlayProps) {
  const allDone =
    progress.moved &&
    progress.talked &&
    progress.attacked &&
    progress.specialUsed;

  return (
    <div className="hud-card tutorial-card" role="region" aria-label="Adventure Tutorial">
      <div className="tutorial-header">
        <span>Quick Guide {allDone ? '· Ready!' : ''}</span>
        <button
          type="button"
          className="tutorial-close-btn"
          onClick={(e) => {
            e.currentTarget.blur();
            onDismiss();
          }}
        >
          Hide
        </button>
      </div>
      <div className="tutorial-list">
        <div className={`tutorial-item ${progress.moved ? 'is-done' : ''}`}>
          <span>{progress.moved ? '✓' : '○'}</span>
          <span>
            Run &amp; Jump: <kbd>A/D</kbd> + <kbd>W/K</kbd> (2x Jump)
          </span>
        </div>
        <div className={`tutorial-item ${progress.talked ? 'is-done' : ''}`}>
          <span>{progress.talked ? '✓' : '○'}</span>
          <span>
            Talk / Inspect Doors: <kbd>E</kbd> near NPCs
          </span>
        </div>
        <div className={`tutorial-item ${progress.attacked ? 'is-done' : ''}`}>
          <span>{progress.attacked ? '✓' : '○'}</span>
          <span>
            Sword Slash: <kbd>F</kbd> or <kbd>Space</kbd> (d20)
          </span>
        </div>
        <div className={`tutorial-item ${progress.specialUsed ? 'is-done' : ''}`}>
          <span>{progress.specialUsed ? '✓' : '○'}</span>
          <span>
            Chakra Wave: <kbd>Q</kbd> (AoE ability)
          </span>
        </div>
      </div>
      <div className="tutorial-foot">
        Menus: <kbd>C</kbd> Hero · <kbd>J</kbd> Quests · <kbd>I</kbd> Bag ·{' '}
        <kbd>R</kbd> Trust
      </div>
    </div>
  );
}
