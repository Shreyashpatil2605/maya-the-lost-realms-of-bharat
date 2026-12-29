import { useState } from 'react';
import { fetchDynamicSideQuest } from '../services/api';
import type {
  InventoryItem,
  LanguageCode,
  NpcMemoryRecord,
  QuestEntry,
  StoryFlags,
  WorldState,
} from '../types/game';

interface QuestJournalProps {
  quests: QuestEntry[];
  inventory: InventoryItem[];
  gateUnlocked: boolean;
  language: LanguageCode;
  npcMemories?: Record<string, NpcMemoryRecord>;
  storyFlags?: StoryFlags;
  worldState?: WorldState;
  onAddSideQuest: (quest: QuestEntry) => void;
  onClose: () => void;
}

export function QuestJournal({
  quests,
  inventory,
  gateUnlocked,
  language,
  npcMemories = {},
  storyFlags,
  worldState,
  onAddSideQuest,
  onClose,
}: QuestJournalProps) {
  const [generating, setGenerating] = useState(false);

  const handleGenerateSideQuest = async () => {
    if (generating) return;
    setGenerating(true);
    try {
      const sq = await fetchDynamicSideQuest('forgotten_village', language);
      onAddSideQuest({
        id: `side_${Date.now()}`,
        npcId: 'elder_aranya',
        title: sq.title,
        description: sq.description,
        objective: sq.objective,
        rewardCoins: sq.rewardCoins,
        completed: false,
        status: 'active',
        isSideQuest: true,
      });
    } catch {
      // Ignore if backend is offline
    } finally {
      setGenerating(false);
    }
  };

  const memoryEntries = Object.entries(npcMemories).filter(
    ([, mem]) => mem && mem.interactions > 0,
  );

  return (
    <div className="dialogue-backdrop" role="dialog" aria-modal="true">
      <div className="journal-modal">
        <div className="dialogue-header">
          <div>
            <h2 className="dialogue-npc-name">Quest Journal & Chronicle</h2>
            <p className="dialogue-npc-title">
              North Gate:{' '}
              <strong style={{ color: gateUnlocked ? '#86efac' : '#fdba74' }}>
                {gateUnlocked ? 'Unsealed' : 'Sealed'}
              </strong>
              {storyFlags?.oathChoice ? ` • Oath: ${storyFlags.oathChoice}` : ''}
              {storyFlags?.discoveredRegions?.length
                ? ` • Realms: ${storyFlags.discoveredRegions.length}/4`
                : ''}
            </p>
          </div>
          <button
            type="button"
            className="dialogue-close-btn"
            onClick={onClose}
          >
            Close [ESC]
          </button>
        </div>

        <div className="journal-section">
          <div className="journal-section-head">
            <h3>Active, Hidden & Resolved Quests</h3>
            <button
              type="button"
              className="dialogue-chip"
              disabled={generating}
              onClick={() => void handleGenerateSideQuest()}
            >
              {generating ? 'Summoning...' : '+ AI Side Quest'}
            </button>
          </div>
          <div className="journal-list">
            {quests.map((q) => {
              const status =
                q.status || (q.completed ? 'completed' : 'active');
              const icon =
                status === 'completed'
                  ? '✓ '
                  : status === 'failed'
                    ? '✕ '
                    : '○ ';
              return (
                <div
                  key={q.id}
                  className={`journal-item ${
                    status === 'completed'
                      ? 'is-done'
                      : status === 'failed'
                        ? 'is-failed'
                        : ''
                  }`}
                >
                  <div className="journal-item-top">
                    <span className="journal-item-title">
                      {icon}
                      {q.title}
                      {q.isHidden ? ' [HIDDEN]' : ''}
                    </span>
                    <span className="journal-reward">
                      +{q.rewardCoins} Coins
                      {q.rewardItemName ? ` • ${q.rewardItemName}` : ''}
                    </span>
                  </div>
                  <p className="journal-item-desc">{q.description}</p>
                  {q.objective && status === 'active' && (
                    <p className="journal-item-desc" style={{ color: '#fde68a' }}>
                      Objective: {q.objective}
                    </p>
                  )}
                  {q.outcomeText && (
                    <p
                      className="journal-item-desc"
                      style={{
                        color: status === 'failed' ? '#fca5a5' : '#86efac',
                      }}
                    >
                      Outcome: {q.outcomeText}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {memoryEntries.length > 0 && (
          <div className="journal-section">
            <h3>NPC Memories</h3>
            <div className="journal-list">
              {memoryEntries.map(([npcId, mem]) => (
                <div key={npcId} className="journal-item">
                  <div className="journal-item-top">
                    <span className="journal-item-title">{npcId}</span>
                    <span className="journal-reward">
                      {mem.interactions} conversation(s)
                    </span>
                  </div>
                  <p className="journal-item-desc">{mem.summary}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {worldState && (
          <div className="journal-section">
            <h3>
              World Status • Reputation:{' '}
              <span style={{ color: '#fde047' }}>{worldState.title}</span>
            </h3>
            <div className="journal-relics">
              <span className="journal-relic-pill">
                Village: {worldState.flags.village_saved ? 'Protected' : 'Quiet'}
              </span>
              <span className="journal-relic-pill">
                Temple:{' '}
                {worldState.flags.temple_purified
                  ? 'Purified'
                  : worldState.flags.temple_corrupted
                    ? 'Corrupted'
                    : 'Unresolved'}
              </span>
              <span className="journal-relic-pill">
                Desert:{' '}
                {worldState.flags.oasis_defended
                  ? 'Oasis Defended'
                  : worldState.flags.relic_cache_looted
                    ? 'Cache Looted'
                    : 'Unresolved'}
              </span>
              <span className="journal-relic-pill">
                Agni Wyrm: {worldState.flags.agni_wyrm_defeated ? 'Defeated' : 'Alive'}
              </span>
              <span className="journal-relic-pill">
                Sky Guardian:{' '}
                {worldState.flags.sky_guardian_defeated ? 'Restored' : 'Cursed'}
              </span>
            </div>
          </div>
        )}

        <div className="journal-section">
          <h3>Collected Keys & Relics</h3>
          {inventory.length === 0 ? (
            <p className="journal-empty">
              No relics yet. Solve village riddles to earn keys and charms.
            </p>
          ) : (
            <div className="journal-relics">
              {inventory.map((item) => (
                <span key={item.id} className="journal-relic-pill">
                  {item.name} ×{item.quantity}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
