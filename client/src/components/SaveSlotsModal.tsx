import { useState } from 'react';
import { HERO_CLASSES, REGIONS, type HeroClassId, type RegionId } from '../types/game';

export interface SaveSlotSummary {
  id: string;
  name: string;
  updatedAt: number;
  heroClass?: HeroClassId;
  regionId?: RegionId;
  level?: number;
  coins?: number;
}

interface SaveSlotsModalProps {
  slots: SaveSlotSummary[];
  activeSlotId: string;
  cloudAccountId: string;
  cloudStatus: string | null;
  onSelectSlot: (slotId: string) => void;
  onCreateSlot: (name: string) => void;
  onRenameSlot: (slotId: string, newName: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onCloudAccountChange: (accountId: string) => void;
  onPushCloud: (slotId: string) => void;
  onPullCloud: () => void;
  onClose: () => void;
}

export function SaveSlotsModal({
  slots,
  activeSlotId,
  cloudAccountId,
  cloudStatus,
  onSelectSlot,
  onCreateSlot,
  onRenameSlot,
  onDeleteSlot,
  onCloudAccountChange,
  onPushCloud,
  onPullCloud,
  onClose,
}: SaveSlotsModalProps) {
  const [newName, setNewName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');

  return (
    <div className="dialogue-backdrop" role="dialog" aria-modal="true">
      <div className="journal-modal" style={{ maxWidth: 640 }}>
        <div className="dialogue-header">
          <div>
            <h2 className="dialogue-npc-name">Save Slots &amp; Cloud Sync</h2>
            <p className="dialogue-npc-title">
              Manage multiple adventures or sync progress to the MĀYĀ backend
            </p>
          </div>
          <button type="button" className="dialogue-close-btn" onClick={onClose}>
            Close [ESC]
          </button>
        </div>

        <div className="journal-item" style={{ marginBottom: 10 }}>
          <div className="journal-item-top">
            <span className="journal-item-title">Cloud Profile ID</span>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input
                type="text"
                className="dialogue-input"
                style={{ width: 150, padding: '4px 8px', fontSize: 11 }}
                placeholder="e.g. hero_arjun"
                value={cloudAccountId}
                onChange={(e) => onCloudAccountChange(e.target.value)}
              />
              <button type="button" className="dialogue-chip" onClick={onPullCloud}>
                Pull Cloud
              </button>
            </div>
          </div>
          {cloudStatus && (
            <p className="journal-item-desc" style={{ color: '#38bdf8' }}>
              {cloudStatus}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
          <input
            type="text"
            className="dialogue-input"
            placeholder="New save slot name (e.g. Rishi Run)..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button
            type="button"
            className="dialogue-send-btn"
            disabled={slots.length >= 4}
            onClick={() => {
              onCreateSlot(newName.trim() || `Slot ${slots.length + 1}`);
              setNewName('');
            }}
          >
            + New Slot
          </button>
        </div>

        <div className="journal-list">
          {slots.map((slot) => {
            const isActive = slot.id === activeSlotId;
            const clsName = slot.heroClass ? HERO_CLASSES[slot.heroClass]?.name : 'Yodha';
            const regName = slot.regionId ? REGIONS[slot.regionId]?.name : 'Forgotten Village';
            return (
              <div
                key={slot.id}
                className="journal-item"
                style={{ borderColor: isActive ? '#fbbf24' : undefined }}
              >
                <div className="journal-item-top">
                  {renamingId === slot.id ? (
                    <div style={{ display: 'flex', gap: 4 }}>
                      <input
                        type="text"
                        className="dialogue-input"
                        style={{ padding: '2px 6px', fontSize: 11 }}
                        value={renameText}
                        onChange={(e) => setRenameText(e.target.value)}
                      />
                      <button
                        type="button"
                        className="dialogue-chip"
                        onClick={() => {
                          if (renameText.trim()) onRenameSlot(slot.id, renameText.trim());
                          setRenamingId(null);
                        }}
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <span className="journal-item-title">
                      {slot.name} {isActive ? '(Active)' : ''}
                    </span>
                  )}
                  <span className="journal-reward">
                    {clsName} Lv.{slot.level || 1} · {slot.coins || 0}c
                  </span>
                </div>
                <p className="journal-item-desc">
                  Realm: {regName} · Updated {new Date(slot.updatedAt).toLocaleString()}
                </p>
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`dialogue-chip ${isActive ? 'is-selected-lang' : ''}`}
                    onClick={() => onSelectSlot(slot.id)}
                  >
                    Load Slot
                  </button>
                  <button
                    type="button"
                    className="dialogue-chip"
                    onClick={() => onPushCloud(slot.id)}
                  >
                    Sync to Cloud
                  </button>
                  <button
                    type="button"
                    className="dialogue-chip"
                    onClick={() => {
                      setRenamingId(slot.id);
                      setRenameText(slot.name);
                    }}
                  >
                    Rename
                  </button>
                  {slots.length > 1 && (
                    <button
                      type="button"
                      className="dialogue-chip"
                      style={{ borderColor: '#ef4444', color: '#fca5a5' }}
                      onClick={() => onDeleteSlot(slot.id)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
