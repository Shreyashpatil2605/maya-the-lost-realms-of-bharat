interface GameOverModalProps {
  coins: number;
  onRespawn: () => void;
}

export function GameOverModal({ coins, onRespawn }: GameOverModalProps) {
  return (
    <div className="dialogue-backdrop" role="alertdialog" aria-modal="true">
      <div className="gameover-modal">
        <h2 className="gameover-title">Fallen in the Realm</h2>
        <p className="dialogue-text">
          The shadows overwhelmed you, traveler. Elder Aranya’s blessing
          restores your spirit at the village square.
        </p>
        <p className="dialogue-npc-title" style={{ marginTop: 8 }}>
          Coins carried: {coins}
        </p>
        <button
          type="button"
          className="dialogue-continue-btn"
          style={{ marginTop: 14 }}
          onClick={onRespawn}
        >
          Respawn in Forgotten Village
        </button>
      </div>
    </div>
  );
}
