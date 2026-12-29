import type {
  NpcMemoryRecord,
  NpcRelationshipRecord,
  QuestEntry,
  RelationshipLevel,
} from '../types/game';

interface NpcDirectoryEntry {
  id: string;
  name: string;
  title: string;
  realm: string;
  glyph: string;
  accent: string;
}

const NPC_DIRECTORY: NpcDirectoryEntry[] = [
  {
    id: 'elder_aranya',
    name: 'Elder Aranya',
    title: 'Keeper of the Forgotten Village',
    realm: 'Forgotten Village',
    glyph: 'EA',
    accent: '#ea580c',
  },
  {
    id: 'kavi_mira',
    name: 'Kavi Mira',
    title: 'Folklore Weaver & Herbalist',
    realm: 'Forgotten Village',
    glyph: 'KM',
    accent: '#9333ea',
  },
  {
    id: 'lohar_vikram',
    name: 'Lohar Vikram',
    title: 'Master Village Blacksmith',
    realm: 'Forgotten Village',
    glyph: 'LV',
    accent: '#b45309',
  },
  {
    id: 'jyotishi_tara',
    name: 'Jyotishi Tara',
    title: 'Star-Gazer & Seer of Omens',
    realm: 'Forgotten Village',
    glyph: 'JT',
    accent: '#0e7490',
  },
  {
    id: 'sage_veda',
    name: 'Sage Veda',
    title: 'Oracle of the Temple of Echoes',
    realm: 'Temple of Echoes',
    glyph: 'SV',
    accent: '#4f46e5',
  },
  {
    id: 'merchant_kael',
    name: 'Merchant Kael',
    title: 'Echoing Relic Peddler',
    realm: 'Temple of Echoes',
    glyph: 'MK',
    accent: '#0284c7',
  },
  {
    id: 'nomad_tariq',
    name: 'Nomad Tariq',
    title: 'Desert Wayfinder',
    realm: 'Desert Kingdom',
    glyph: 'NT',
    accent: '#d97706',
  },
  {
    id: 'mirage_zoya',
    name: 'Mirage Weaver Zoya',
    title: 'Illusionist of the Golden Dunes',
    realm: 'Desert Kingdom',
    glyph: 'MZ',
    accent: '#db2777',
  },
  {
    id: 'herald_indra',
    name: 'Fallen Herald Indra',
    title: 'Last Sentinel of the Sky Citadel',
    realm: 'Sky Citadel',
    glyph: 'HI',
    accent: '#7c3aed',
  },
  { id: 'farmer_hari', name: 'Farmer Hari', title: 'Tiller of Golden Fields', realm: 'Forgotten Village', glyph: 'FH', accent: '#65a30d' },
  { id: 'herbalist_tulsi', name: 'Herbalist Tulsi', title: 'Healer of the West Quarter', realm: 'Forgotten Village', glyph: 'HT', accent: '#16a34a' },
  { id: 'guard_rana', name: 'Guard Rana', title: 'Watchman of the North Bridge', realm: 'Forgotten Village', glyph: 'GR', accent: '#64748b' },
  { id: 'merchant_devika', name: 'Merchant Devika', title: 'Silk & Spice Trader', realm: 'Forgotten Village', glyph: 'MD', accent: '#d97706' },
  { id: 'bard_rohan', name: 'Bard Rohan', title: 'Travelling Balladeer', realm: 'Forgotten Village', glyph: 'BR', accent: '#db2777' },
  { id: 'woodcutter_bhim', name: 'Woodcutter Bhim', title: 'Banyan Grove Forester', realm: 'Forgotten Village', glyph: 'WB', accent: '#854d0e' },
  { id: 'hermit_ananya', name: 'Hermit Ananya', title: 'Sage of the Whispering Woods', realm: 'Forgotten Village', glyph: 'HA', accent: '#ea580c' },
  { id: 'historian_dev', name: 'Historian Dev', title: 'Chronicler of Ancient Ruins', realm: 'Forgotten Village', glyph: 'HD', accent: '#2563eb' },
  { id: 'scout_kavya', name: 'Scout Kavya', title: 'Outskirts Pathfinder', realm: 'Forgotten Village', glyph: 'SK', accent: '#b45309' },
  { id: 'scholar_raghav', name: 'Scholar Raghav', title: 'Subterranean Relic Seeker', realm: 'Forgotten Village', glyph: 'SR', accent: '#0284c7' },
  // Temple of Echoes (9 new)
  { id: 'archivist_nalini', name: 'Archivist Nalini', title: 'Keeper of the Ancient Library', realm: 'Temple of Echoes', glyph: 'AN', accent: '#0284c7' },
  { id: 'monk_ashoka', name: 'Monk Ashoka', title: 'Watcher of the Meditation Garden', realm: 'Temple of Echoes', glyph: 'MA', accent: '#ea580c' },
  { id: 'sculptor_kiran', name: 'Sculptor Kiran', title: 'Stone-Carver of the West Hall', realm: 'Temple of Echoes', glyph: 'SK', accent: '#64748b' },
  { id: 'explorer_aarav', name: 'Explorer Aarav', title: 'Dungeon Pathfinder', realm: 'Temple of Echoes', glyph: 'EA', accent: '#d97706' },
  { id: 'spirit_meera', name: 'Echo Spirit Meera', title: 'Whisper of the Hidden Chamber', realm: 'Temple of Echoes', glyph: 'EM', accent: '#38bdf8' },
  { id: 'oracle_divya', name: 'Oracle Divya', title: 'Seer of the Forgotten Shrine', realm: 'Temple of Echoes', glyph: 'OD', accent: '#9333ea' },
  { id: 'warden_bhairav', name: 'Warden Bhairav', title: 'Sentries Captain of Echoes', realm: 'Temple of Echoes', glyph: 'WB', accent: '#dc2626' },
  { id: 'scribe_pranav', name: 'Scribe Pranav', title: 'Scroll Restorer', realm: 'Temple of Echoes', glyph: 'SP', accent: '#2563eb' },
  { id: 'caretaker_sita', name: 'Caretaker Sita', title: 'Tender of Temple Lotus', realm: 'Temple of Echoes', glyph: 'CS', accent: '#16a34a' },
  // Desert Kingdom (12 new)
  { id: 'vizier_farhan', name: 'Royal Vizier Farhan', title: 'Counselor of the Sun Palace', realm: 'Desert Kingdom', glyph: 'VF', accent: '#7c3aed' },
  { id: 'healer_amira', name: 'Oasis Healer Amira', title: 'Keeper of the Desert Spring', realm: 'Desert Kingdom', glyph: 'HA', accent: '#16a34a' },
  { id: 'trader_salim', name: 'Caravan Master Salim', title: 'Spice & Relic Broker', realm: 'Desert Kingdom', glyph: 'TS', accent: '#d97706' },
  { id: 'guard_imran', name: 'Palace Guard Imran', title: 'Sentinel of the Sun Gate', realm: 'Desert Kingdom', glyph: 'GI', accent: '#dc2626' },
  { id: 'archaeologist_leela', name: 'Scholar Leela', title: 'Pyramidal Ruins Explorer', realm: 'Desert Kingdom', glyph: 'SL', accent: '#2563eb' },
  { id: 'scout_zaid', name: 'Dune Scout Zaid', title: 'Outrider of the Nomad Camp', realm: 'Desert Kingdom', glyph: 'SZ', accent: '#b45309' },
  { id: 'astrologer_nadia', name: 'Astrologer Nadia', title: 'Star-Reader of the Dunes', realm: 'Desert Kingdom', glyph: 'AN', accent: '#0e7490' },
  { id: 'blacksmith_rehan', name: 'Forgemaster Rehan', title: 'Sun-Steel Armorer', realm: 'Desert Kingdom', glyph: 'FR', accent: '#9a3412' },
  { id: 'storyteller_yusuf', name: 'Bard Yusuf', title: 'Singer of Caravan Tales', realm: 'Desert Kingdom', glyph: 'BY', accent: '#db2777' },
  { id: 'waterkeeper_sana', name: 'Waterkeeper Sana', title: 'Guardian of Oasis Wells', realm: 'Desert Kingdom', glyph: 'WS', accent: '#0284c7' },
  { id: 'tomb_keeper_kabir', name: 'Tomb Keeper Kabir', title: 'Warden of the Buried Vault', realm: 'Desert Kingdom', glyph: 'TK', accent: '#ea580c' },
  { id: 'dancer_leila', name: 'Dancer Leila', title: 'Performer of the Desert Bazaar', realm: 'Desert Kingdom', glyph: 'DL', accent: '#be185d' },
  // Sky Citadel (10 new)
  { id: 'windsmith_arjun', name: 'Windsmith Arjun', title: 'Artisan of the Sky Village', realm: 'Sky Citadel', glyph: 'WA', accent: '#b45309' },
  { id: 'navigator_tara', name: 'Navigator Tara', title: 'Pilot of Cloud Vessels', realm: 'Sky Citadel', glyph: 'NT', accent: '#0284c7' },
  { id: 'skyguard_vikas', name: 'Skyguard Vikas', title: 'Defender of the Citadel Bridge', realm: 'Sky Citadel', glyph: 'SV', accent: '#38bdf8' },
  { id: 'cloud_archivist_maya', name: 'Archivist Kavita', title: 'Keeper of the Sky Library', realm: 'Sky Citadel', glyph: 'AK', accent: '#2563eb' },
  { id: 'exiled_scholar_om', name: 'Scholar Om', title: 'Historian of the Celestial Fall', realm: 'Sky Citadel', glyph: 'SO', accent: '#475569' },
  { id: 'shrine_keeper_uma', name: 'Shrine Keeper Uma', title: 'Guardian of the West Sanctuary', realm: 'Sky Citadel', glyph: 'SU', accent: '#ea580c' },
  { id: 'weaver_kriti', name: 'Cloud Weaver Kriti', title: 'Silk-Spinner of the Sky Village', realm: 'Sky Citadel', glyph: 'WK', accent: '#db2777' },
  { id: 'sentinel_rudra', name: 'Sentinel Rudra', title: 'Warden of the East Sanctuary', realm: 'Sky Citadel', glyph: 'SR', accent: '#0284c7' },
  { id: 'bard_neel', name: 'Sky Bard Neel', title: 'Chanter of Starlight Hymns', realm: 'Sky Citadel', glyph: 'BN', accent: '#be185d' },
  { id: 'seer_kalyani', name: 'Seer Kalyani', title: 'Oracle of the Royal Citadel', realm: 'Sky Citadel', glyph: 'SK', accent: '#9333ea' },
];

const LEVEL_DESCRIPTIONS: Record<RelationshipLevel, string> = {
  Hostile: 'Openly hostile; refuses favors and remembers past betrayals.',
  Distrustful: 'Guarded and skeptical; requires honest deeds to earn trust.',
  Neutral: 'Polite acquaintance; still learning your character.',
  Friendly: 'Warm ally who greets you gladly and shares helpful counsel.',
  Trusted: 'Close confidant who reveals hidden lore and secret quests.',
  Loyal: 'Unwavering bond; stands with you against the Veil of Maya.',
};

function getLevelColor(level: RelationshipLevel): string {
  switch (level) {
    case 'Hostile':
      return '#ef4444';
    case 'Distrustful':
      return '#f97316';
    case 'Neutral':
      return '#94a3b8';
    case 'Friendly':
      return '#22c55e';
    case 'Trusted':
      return '#38bdf8';
    case 'Loyal':
      return '#fbbf24';
  }
}

interface RelationshipsModalProps {
  relationships: Record<string, NpcRelationshipRecord>;
  npcMemories: Record<string, NpcMemoryRecord>;
  quests: QuestEntry[];
  onClose: () => void;
}

export function RelationshipsModal({
  relationships,
  npcMemories,
  quests,
  onClose,
}: RelationshipsModalProps) {
  return (
    <div className="dialogue-backdrop" role="dialog" aria-modal="true">
      <div className="journal-modal" style={{ maxWidth: 680 }}>
        <div className="dialogue-header">
          <div>
            <h2 className="dialogue-npc-name">NPC Relationships & Trust</h2>
            <p className="dialogue-npc-title">
              Reputation across the 4 Lost Realms (-100 Hostile to +100 Loyal)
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

        <div className="journal-list">
          {NPC_DIRECTORY.map((npc) => {
            const rel = relationships[npc.id];
            const score = rel?.score ?? 0;
            const level: RelationshipLevel = rel?.level ?? 'Neutral';
            const mem = npcMemories[npc.id];
            const pct = Math.max(0, Math.min(100, ((score + 100) / 200) * 100));
            const levelColor = getLevelColor(level);
            const unlocked = quests.filter(
              (q) =>
                q.npcId === npc.id &&
                (q.isHidden || rel?.unlockedQuests?.includes(q.id)),
            );

            return (
              <div key={npc.id} className="journal-item rel-card">
                <div className="rel-top">
                  <div
                    className="rel-portrait"
                    style={{ borderColor: npc.accent, background: '#1c140e' }}
                  >
                    {npc.glyph}
                  </div>
                  <div className="rel-head-info">
                    <div className="journal-item-top">
                      <span className="journal-item-title">
                        {npc.name}{' '}
                        <span className="rel-realm-tag">• {npc.realm}</span>
                      </span>
                      <span
                        className="rel-level-badge"
                        style={{ color: levelColor, borderColor: levelColor }}
                      >
                        {level} ({score >= 0 ? `+${score}` : score})
                      </span>
                    </div>
                    <p className="journal-item-desc">{npc.title}</p>
                  </div>
                </div>

                <div className="rel-bar-track" title={`Trust: ${score}/100`}>
                  <div className="rel-bar-midline" />
                  <div
                    className="rel-bar-fill"
                    style={{ width: `${pct}%`, background: levelColor }}
                  />
                </div>

                <p className="journal-item-desc">
                  {LEVEL_DESCRIPTIONS[level]}
                </p>

                {rel?.decisions && rel.decisions.length > 0 && (
                  <p className="journal-item-desc" style={{ color: '#fde68a' }}>
                    Decisions: {rel.decisions.slice(-3).join(' • ')}
                  </p>
                )}

                {mem?.summary && (
                  <p className="journal-item-desc" style={{ color: '#cbd5e1' }}>
                    Memory ({mem.interactions}x): {mem.summary}
                  </p>
                )}

                {unlocked.length > 0 && (
                  <div className="rel-unlocks">
                    {unlocked.map((q) => (
                      <span key={q.id} className="journal-relic-pill">
                        Secret Quest: {q.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
