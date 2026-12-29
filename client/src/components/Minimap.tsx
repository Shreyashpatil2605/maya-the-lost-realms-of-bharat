import { useEffect, useRef } from 'react';
import { EventBus, GameEvents } from '../game/EventBus';
import type { MinimapSnapshot } from '../types/game';

interface MinimapProps {
  snapshot: MinimapSnapshot | null;
}

const TERRAIN_COLORS: Record<number, string> = {
  0: '#161b26', // sky / air
  1: '#d97706', // elevated platform
  2: '#1e40af', // water / pit
  3: '#475569', // solid ground / wall
  4: '#78350f', // special
};

export function Minimap({ snapshot }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const exploredRef = useRef<Record<string, Set<string>>>({});

  useEffect(() => {
    if (!snapshot) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { regionId, cols, rows, playerTileX, playerTileY, markers, terrainSample } =
      snapshot;

    if (!exploredRef.current[regionId]) {
      exploredRef.current[regionId] = new Set<string>();
    }
    const explored = exploredRef.current[regionId];

    // Reveal fog-of-war in a 9-tile radius around the player
    const revealRadius = 9;
    for (let dy = -revealRadius; dy <= revealRadius; dy++) {
      for (let dx = -revealRadius; dx <= revealRadius; dx++) {
        if (dx * dx + dy * dy <= revealRadius * revealRadius) {
          const tx = Math.floor((playerTileX + dx) / 2);
          const ty = Math.floor((playerTileY + dy) / 2);
          explored.add(`${tx},${ty}`);
        }
      }
    }

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#090706';
    ctx.fillRect(0, 0, w, h);

    const sampleRows = terrainSample.length || 1;
    const sampleCols = terrainSample[0]?.length || 1;
    const cellW = w / sampleCols;
    const cellH = h / sampleRows;

    for (let sy = 0; sy < sampleRows; sy++) {
      for (let sx = 0; sx < sampleCols; sx++) {
        const isExplored = explored.has(`${sx},${sy}`);
        if (!isExplored) {
          ctx.fillStyle = '#120e0b';
          ctx.fillRect(sx * cellW, sy * cellH, Math.ceil(cellW), Math.ceil(cellH));
          continue;
        }
        const code = terrainSample[sy][sx] ?? 0;
        ctx.fillStyle = TERRAIN_COLORS[code] || '#2d5a34';
        ctx.fillRect(sx * cellW, sy * cellH, Math.ceil(cellW), Math.ceil(cellH));
      }
    }

    // Draw markers (landmarks, NPCs, gates, portals)
    for (const marker of markers) {
      const mx = (marker.tileX / Math.max(1, cols)) * w;
      const my = (marker.tileY / Math.max(1, rows)) * h;
      const sx = Math.floor(marker.tileX / 2);
      const sy = Math.floor(marker.tileY / 2);
      const isExplored = explored.has(`${sx},${sy}`);

      if (marker.kind === 'gate') {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(mx - 3, my - 3, 6, 6);
      } else if (marker.kind === 'landmark') {
        if (marker.discovered || isExplored) {
          ctx.fillStyle = marker.discovered ? '#38bdf8' : '#94a3b8';
          ctx.beginPath();
          ctx.arc(mx, my, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (marker.kind === 'portal' && isExplored) {
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(mx - 2, my - 2, 4, 4);
      } else if (marker.kind === 'npc' && isExplored) {
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
      }
    }

    // Draw player dot
    const px = (playerTileX / Math.max(1, cols)) * w;
    const py = (playerTileY / Math.max(1, rows)) * h;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }, [snapshot]);

  if (!snapshot) return null;

  return (
    <div className="hud-card hud-minimap-wrap">
      <div className="hud-minimap-header">
        <span>
          Map ({snapshot.playerTileX},{snapshot.playerTileY})
        </span>
        <div className="hud-zoom-row">
          <button
            type="button"
            className="hud-zoom-btn"
            title="Zoom Out (-)"
            onClick={(e) => {
              e.currentTarget.blur();
              EventBus.emitTyped(GameEvents.CAMERA_ZOOM, { delta: -0.2 });
            }}
          >
            -
          </button>
          <span className="hud-zoom-val">{snapshot.zoom.toFixed(1)}x</span>
          <button
            type="button"
            className="hud-zoom-btn"
            title="Zoom In (+)"
            onClick={(e) => {
              e.currentTarget.blur();
              EventBus.emitTyped(GameEvents.CAMERA_ZOOM, { delta: 0.2 });
            }}
          >
            +
          </button>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        width={152}
        height={112}
        className="hud-minimap-canvas"
      />
      <div className="hud-minimap-legend">
        <span><i style={{ background: '#4ade80' }} />NPC</span>
        <span><i style={{ background: '#38bdf8' }} />Landmark</span>
        <span><i style={{ background: '#fde047' }} />Gate</span>
      </div>
    </div>
  );
}
