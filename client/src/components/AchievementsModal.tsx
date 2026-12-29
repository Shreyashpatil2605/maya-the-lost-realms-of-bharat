import { useEffect, useState } from 'react';
import { apiUrl } from '../services/api';

const ACHIEVEMENTS_LIST = [
  { id: 'first_blood', title: 'First Blood', description: 'Defeat your first enemy in combat.', xp: 20 },
  { id: 'treasure_hunter', title: 'Treasure Hunter', description: 'Open 3 or more treasure chests.', xp: 30 },
  { id: 'realm_explorer', title: 'Realm Explorer', description: 'Discover 3 or more landmarks across Bharat.', xp: 35 },
  { id: 'dragon_slayer', title: 'Dragon Slayer', description: 'Conquer the Agni Wyrm in the 2.5D Tactical Arena.', xp: 60 },
  { id: 'legendary_guardian', title: 'Legendary Guardian', description: 'Defeat the Sky Guardian and complete the campaign.', xp: 100 },
  { id: 'master_of_secrets', title: 'Master of Secrets', description: 'Unlock a secret door or hidden dungeon puzzle.', xp: 45 },
  { id: 'companion_keeper', title: 'Companion Keeper', description: 'Unlock or level up a magical companion.', xp: 30 },
];

interface LeaderboardRow {
  playerName: string;
  heroClass: string;
  wavesCleared?: number;
  kills?: number;
  score: number;
  durationSec?: number;
  challengeId?: string;
}

interface AchievementsModalProps {
  unlockedIds: string[];
  bestEndlessScore: number;
  onClose: () => void;
}

export function AchievementsModal({
  unlockedIds,
  bestEndlessScore,
  onClose,
}: AchievementsModalProps) {
  const [tab, setTab] = useState<'achievements' | 'leaderboards'>('achievements');
  const [endlessRows, setEndlessRows] = useState<LeaderboardRow[]>([]);
  const [challengeRows, setChallengeRows] = useState<LeaderboardRow[]>([]);

  useEffect(() => {
    if (tab !== 'leaderboards') return;
    fetch(apiUrl('/api/progression/leaderboards'))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setEndlessRows(data.endless || []);
          setChallengeRows(data.challenge || []);
        }
      })
      .catch(() => {
        // Offline
      });
  }, [tab]);

  return (
    <div className="dialogue-backdrop" role="dialog" aria-modal="true">
      <div className="journal-modal" style={{ maxWidth: 620 }}>
        <div className="dialogue-header">
          <div>
            <h2 className="dialogue-npc-name">Achievements &amp; Leaderboards</h2>
            <p className="dialogue-npc-title">
              Unlocked: {unlockedIds.length}/{ACHIEVEMENTS_LIST.length} • Best Endless Score: {bestEndlessScore}
            </p>
          </div>
          <div className="dialogue-header-actions">
            <button
              type="button"
              className={`dialogue-tab-btn ${tab === 'achievements' ? 'is-active' : ''}`}
              onClick={() => setTab('achievements')}
            >
              Achievements
            </button>
            <button
              type="button"
              className={`dialogue-tab-btn ${tab === 'leaderboards' ? 'is-active' : ''}`}
              onClick={() => setTab('leaderboards')}
            >
              Leaderboards
            </button>
            <button type="button" className="dialogue-close-btn" onClick={onClose}>
              Close [ESC]
            </button>
          </div>
        </div>

        {tab === 'achievements' ? (
          <div className="journal-list">
            {ACHIEVEMENTS_LIST.map((ach) => {
              const unlocked = unlockedIds.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className="journal-item"
                  style={{ borderColor: unlocked ? '#86efac' : undefined }}
                >
                  <div className="journal-item-top">
                    <span className="journal-item-title">
                      {unlocked ? '★ ' : '○ '}
                      {ach.title}
                    </span>
                    <span
                      className="journal-reward"
                      style={{ color: unlocked ? '#86efac' : '#94a3b8' }}
                    >
                      {unlocked ? 'UNLOCKED' : `+${ach.xp} XP`}
                    </span>
                  </div>
                  <p className="journal-item-desc">{ach.description}</p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="journal-list">
            <div className="journal-item">
              <div className="journal-item-top">
                <span className="journal-item-title">Endless Adventure Top Scores</span>
              </div>
              {endlessRows.length === 0 ? (
                <p className="journal-item-desc">No Endless runs recorded yet.</p>
              ) : (
                endlessRows.map((r, i) => (
                  <p key={i} className="journal-item-desc">
                    #{i + 1} {r.playerName} ({r.heroClass}) — {r.score} pts (Wave {r.wavesCleared}, {r.kills} kills)
                  </p>
                ))
              )}
            </div>
            <div className="journal-item">
              <div className="journal-item-top">
                <span className="journal-item-title">Challenge Mode Fastest Runs</span>
              </div>
              {challengeRows.length === 0 ? (
                <p className="journal-item-desc">No Challenge runs recorded yet.</p>
              ) : (
                challengeRows.map((r, i) => (
                  <p key={i} className="journal-item-desc">
                    #{i + 1} {r.playerName} ({r.challengeId}) — {r.durationSec}s ({r.score} pts)
                  </p>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
