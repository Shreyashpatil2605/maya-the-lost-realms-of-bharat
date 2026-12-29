import { EventBus, GameEvents, type TacticalHudSnapshot } from '../game/EventBus';
import type { AdventureLogEntry } from './HUD';

interface TacticalHudProps {
  state: TacticalHudSnapshot;
  herbCount: number;
  adventureLog: AdventureLogEntry[];
  onExitArena: (victory: boolean) => void;
}

export function TacticalHud({
  state,
  herbCount,
  adventureLog,
  onExitArena,
}: TacticalHudProps) {
  return (
    <div className="hud-layer">
      <div className="tactical-top-stack">
        <div className="tactical-top-bar">
          <div className="tactical-orb-pill">
            <span className="tactical-skull" title="Enemies Remaining">
              💀 {state.enemiesRemaining}
            </span>
            <div className="tactical-orbs">
              {Array.from({ length: state.maxOrbs }, (_, idx) => (
                <span
                  key={idx}
                  className={`tactical-orb ${
                    idx < state.actionOrbs ? 'is-full' : 'is-empty'
                  }`}
                />
              ))}
            </div>
            <span className="tactical-turn-tag">
              {state.turn === 'player'
                ? `${state.selectedUnitName}'s Turn`
                : `${state.selectedUnitName} (Enemy)`}
            </span>
          </div>

          <button
            type="button"
            className="hud-action-btn"
            onClick={() => onExitArena(false)}
          >
            Exit Arena
          </button>
        </div>

        {state.initiativeOrder.length > 0 && (
          <div className="tactical-init-bar">
            {state.initiativeOrder.map((unit) => (
              <span
                key={unit.id}
                className={`tactical-init-chip is-${unit.team} ${
                  unit.isCurrent ? 'is-current' : ''
                }`}
              >
                {unit.name} ({unit.initiative})
                {unit.statuses.length > 0 ? ` [${unit.statuses.join(',')}]` : ''}
              </span>
            ))}
          </div>
        )}
      </div>

      {state.outcome !== 'ongoing' && (
        <div className="dialogue-backdrop">
          <div
            className="gameover-modal"
            style={{
              borderColor:
                state.outcome === 'victory' ? '#22c55e' : '#ef4444',
            }}
          >
            <h2
              className="dialogue-npc-name"
              style={{
                color: state.outcome === 'victory' ? '#86efac' : '#f87171',
                fontSize: 22,
              }}
            >
              {state.outcome === 'victory'
                ? 'Agni Wyrm Defeated!'
                : 'Party Fallen'}
            </h2>
            <p className="dialogue-text" style={{ marginTop: 8 }}>
              {state.outcome === 'victory'
                ? 'Victory on the isometric battlefield! (+50 Coins & +60 XP)'
                : 'The Agni Wyrm’s flames overwhelmed your squad. Regroup and strike again!'}
            </p>
            <button
              type="button"
              className="menu-btn is-primary"
              style={{ marginTop: 14 }}
              onClick={() => onExitArena(state.outcome === 'victory')}
            >
              Return
            </button>
          </div>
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

        <div className="tactical-action-bar">
          <span className="tactical-unit-info">
            {state.selectedUnitName} ({state.selectedUnitHp}/
            {state.selectedUnitMaxHp} HP • AC {state.selectedUnitAc})
          </span>
          <button
            type="button"
            className={`dialogue-tab-btn ${
              state.actionMode === 'move' ? 'is-active' : ''
            }`}
            disabled={state.turn !== 'player'}
            onClick={() =>
              EventBus.emitTyped(GameEvents.TACTICAL_ACTION_MODE, {
                mode: 'move',
              })
            }
          >
            Move (1)
          </button>
          <button
            type="button"
            className={`dialogue-tab-btn ${
              state.actionMode === 'attack' ? 'is-active' : ''
            }`}
            disabled={state.turn !== 'player'}
            onClick={() =>
              EventBus.emitTyped(GameEvents.TACTICAL_ACTION_MODE, {
                mode: 'attack',
              })
            }
          >
            Strike (1)
          </button>
          <button
            type="button"
            className={`dialogue-tab-btn ${
              state.actionMode === 'special' ? 'is-active' : ''
            }`}
            disabled={state.turn !== 'player'}
            onClick={() =>
              EventBus.emitTyped(GameEvents.TACTICAL_ACTION_MODE, {
                mode: 'special',
              })
            }
          >
            {state.specialLabel} (2)
          </button>
          <button
            type="button"
            className="dialogue-tab-btn"
            style={{ borderColor: '#22c55e', color: '#86efac' }}
            disabled={
              state.turn !== 'player' ||
              herbCount <= 0 ||
              state.actionOrbs < 1 ||
              state.selectedUnitHp >= state.selectedUnitMaxHp
            }
            onClick={() => EventBus.emitTyped(GameEvents.TACTICAL_USE_HERB)}
          >
            Herb ×{herbCount} (1)
          </button>
          <button
            type="button"
            className="dialogue-continue-btn"
            disabled={state.turn !== 'player'}
            onClick={() => EventBus.emitTyped(GameEvents.TACTICAL_END_TURN)}
          >
            End Turn
          </button>
        </div>
      </div>
    </div>
  );
}
