interface LoadingScreenProps {
  realmTitle?: string;
  subtitle?: string;
}

export function LoadingScreen({
  realmTitle = 'The Lost Realms of Bharat',
  subtitle = 'Weaving pixel realms, ancient shrines, and Sarvam AI...',
}: LoadingScreenProps) {
  return (
    <div className="loading-backdrop" role="status" aria-live="polite">
      <div className="loading-card">
        <div className="loading-eyebrow">MĀYĀ</div>
        <h2 className="loading-title">Entering {realmTitle}</h2>
        <p className="loading-subtitle">{subtitle}</p>
        <div className="loading-bar-track">
          <div className="loading-bar-fill" />
        </div>
        <div className="loading-tip">
          Tip: Press <kbd>E</kbd> to talk or inspect doors, and use <kbd>+</kbd> / <kbd>-</kbd> on the minimap to zoom.
        </div>
      </div>
    </div>
  );
}
