import { REGIONS, type RegionId } from '../types/game';

interface RealmTransitionOverlayProps {
  targetRegionId: RegionId;
}

const REGION_LORE: Record<RegionId, string> = {
  forgotten_village: 'Where ancient folklore still lingers beside sunlit hearths.',
  temple_of_echoes: 'Every stone remembers the voices and riddles of ages past.',
  desert_kingdom: 'Golden dunes hide both shifting traps and oasis truths.',
  sky_citadel: 'Above the clouds awaits the Sky Guardian and the fate of Bharat.',
};

export function RealmTransitionOverlay({
  targetRegionId,
}: RealmTransitionOverlayProps) {
  const region = REGIONS[targetRegionId];

  return (
    <div className="realm-transition-backdrop" role="status" aria-live="polite">
      <div className="realm-transition-card">
        <div className="realm-transition-eyebrow">CROSSING THE VEIL</div>
        <h2 className="realm-transition-title">{region.name}</h2>
        <p className="realm-transition-sub">{region.subtitle}</p>
        <p className="realm-transition-lore">{REGION_LORE[targetRegionId]}</p>
      </div>
    </div>
  );
}
