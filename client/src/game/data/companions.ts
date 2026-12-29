import type { CompanionId } from '../../types/game';

export interface CompanionDefinition {
  id: CompanionId;
  name: string;
  title: string;
  spriteKey: string;
  movementStyle: 'walk' | 'fly';
  abilityName: string;
  abilityDesc: string;
  lv2AbilityName: string;
  lv2AbilityDesc: string;
  unlockCostCoins: number;
  accentColor: string;
}

export const COMPANION_CATALOG: Record<CompanionId, CompanionDefinition> = {
  agni_cub: {
    id: 'agni_cub',
    name: 'Agni Cub',
    title: 'Ember Tiger Spirit',
    spriteKey: 'comp_agni_cub',
    movementStyle: 'walk',
    abilityName: 'Ember Spark',
    abilityDesc: 'Launches a fire spark at nearby foes every 4s.',
    lv2AbilityName: 'Blazing Roar',
    lv2AbilityDesc: 'Lv.2+: Sparks deal +6 bonus fire damage.',
    unlockCostCoins: 0,
    accentColor: '#f97316',
  },
  vayu_bird: {
    id: 'vayu_bird',
    name: 'Vayu Bird',
    title: 'Wind-Winged Garuda',
    spriteKey: 'comp_vayu_bird',
    movementStyle: 'fly',
    abilityName: 'Skyward Sense',
    abilityDesc: 'Pings nearby hidden chests, secret doors, and landmarks.',
    lv2AbilityName: 'Gale Blessing',
    lv2AbilityDesc: 'Lv.2+: Grants +10% movement speed aura.',
    unlockCostCoins: 35,
    accentColor: '#38bdf8',
  },
  naga_spirit: {
    id: 'naga_spirit',
    name: 'Naga Spirit',
    title: 'Sacred Serpent Guardian',
    spriteKey: 'comp_naga_spirit',
    movementStyle: 'fly',
    abilityName: 'Scale Ward',
    abilityDesc: 'Grants +1 Armor Class (AC) while active.',
    lv2AbilityName: 'Aegis Coil',
    lv2AbilityDesc: 'Lv.2+: Grants +2 Armor Class (AC).',
    unlockCostCoins: 45,
    accentColor: '#a855f7',
  },
  lotus_fairy: {
    id: 'lotus_fairy',
    name: 'Lotus Fairy',
    title: 'Spirit of Amrita Dew',
    spriteKey: 'comp_lotus_fairy',
    movementStyle: 'fly',
    abilityName: 'Petal Mend',
    abilityDesc: 'Restores +4 HP every 7s when injured.',
    lv2AbilityName: 'Amrita Bloom',
    lv2AbilityDesc: 'Lv.2+: Restores +8 HP per pulse.',
    unlockCostCoins: 50,
    accentColor: '#4ade80',
  },
};
