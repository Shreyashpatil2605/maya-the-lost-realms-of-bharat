import { EventBus, GameEvents } from '../game/EventBus';
import type { ControlSettings } from '../types/game';

interface TouchControlsOverlayProps {
  settings: ControlSettings;
}

export function TouchControlsOverlay({ settings }: TouchControlsOverlayProps) {
  const isTouchDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const visible =
    settings.touchMode === 'on' || (settings.touchMode === 'auto' && isTouchDevice);

  if (!visible) return null;

  const setDir = (
    key: 'left' | 'right' | 'up' | 'down' | 'jump',
    down: boolean,
  ) => {
    EventBus.emitTyped(GameEvents.VIRTUAL_INPUT, { [key]: down });
  };

  const triggerAction = (action: 'attack' | 'special' | 'interact') => {
    EventBus.emitTyped(GameEvents.VIRTUAL_ACTION, { action });
  };

  const mirrored = settings.touchLayout === 'mirrored';
  const compactGap = settings.touchLayout === 'compact' ? 4 : 8;

  const dpad = (
    <div
      className="touch-cluster"
      style={{ transform: `scale(${settings.buttonScale})`, gap: compactGap }}
    >
      <button
        type="button"
        className="touch-btn"
        onPointerDown={() => setDir('left', true)}
        onPointerUp={() => setDir('left', false)}
        onPointerLeave={() => setDir('left', false)}
      >
        ◀
      </button>
      <div style={{ display: 'flex', flexDirection: 'column', gap: compactGap }}>
        <button
          type="button"
          className="touch-btn"
          onPointerDown={() => setDir('up', true)}
          onPointerUp={() => setDir('up', false)}
          onPointerLeave={() => setDir('up', false)}
        >
          ▲
        </button>
        <button
          type="button"
          className="touch-btn"
          onPointerDown={() => setDir('down', true)}
          onPointerUp={() => setDir('down', false)}
          onPointerLeave={() => setDir('down', false)}
        >
          ▼
        </button>
      </div>
      <button
        type="button"
        className="touch-btn"
        onPointerDown={() => setDir('right', true)}
        onPointerUp={() => setDir('right', false)}
        onPointerLeave={() => setDir('right', false)}
      >
        ▶
      </button>
    </div>
  );

  const jumpBtn = (
    <button
      key="jump"
      type="button"
      className="touch-btn is-jump"
      onPointerDown={() => setDir('jump', true)}
      onPointerUp={() => setDir('jump', false)}
      onPointerLeave={() => setDir('jump', false)}
    >
      JUMP
    </button>
  );

  const atkBtn = (
    <button
      key="atk"
      type="button"
      className="touch-btn is-attack"
      onPointerDown={() => triggerAction('attack')}
    >
      ATK
    </button>
  );

  const actions = (
    <div
      className="touch-cluster"
      style={{ transform: `scale(${settings.buttonScale})`, gap: compactGap }}
    >
      <button
        type="button"
        className="touch-btn"
        onPointerDown={() => triggerAction('interact')}
      >
        E
      </button>
      <button
        type="button"
        className="touch-btn"
        onPointerDown={() => triggerAction('special')}
      >
        Q
      </button>
      {settings.swapAttackJump ? [jumpBtn, atkBtn] : [atkBtn, jumpBtn]}
    </div>
  );

  return (
    <div className="touch-layer" aria-label="Touch Controls">
      {mirrored ? actions : dpad}
      {mirrored ? dpad : actions}
    </div>
  );
}
