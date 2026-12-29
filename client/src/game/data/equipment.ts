import type {
  EquipmentBonuses,
  EquipmentSlot,
  EquippedGear,
  HeroClassId,
  InventoryItem,
  ItemRarity,
  WeaponStyle,
} from '../../types/game';

export interface EquipmentDefinition {
  id: string;
  name: string;
  type: 'weapon' | 'armor' | 'relic' | 'material';
  slot?: EquipmentSlot;
  rarity: ItemRarity;
  weaponStyle?: WeaponStyle;
  allowedClasses?: HeroClassId[];
  bonuses: EquipmentBonuses;
  description: string;
  costCoins?: number;
}

export interface CraftingRecipe {
  id: string;
  outputItemId: string;
  costCoins: number;
  materials: Record<string, number>;
}

export const EQUIPMENT_CATALOG: Record<string, EquipmentDefinition> = {
  iron_talwar: {
    id: 'iron_talwar',
    name: 'Iron Talwar',
    type: 'weapon',
    slot: 'weapon',
    rarity: 'common',
    weaponStyle: 'sword',
    allowedClasses: ['yodha', 'rishi', 'vanara_scout'],
    bonuses: { attackBonus: 2, damageBonus: 4, range: 52, cooldownMs: 320, knockback: 1.0 },
    description: 'Balanced curved steel blade. +2 Attack, +4 Damage.',
    costCoins: 30,
  },
  dual_blades: {
    id: 'dual_blades',
    name: 'Twin Kalaripayattu Blades',
    type: 'weapon',
    slot: 'weapon',
    rarity: 'rare',
    weaponStyle: 'dual',
    allowedClasses: ['yodha', 'vanara_scout'],
    bonuses: { attackBonus: 3, damageBonus: 3, range: 46, cooldownMs: 190, critThreshold: 19, knockback: 0.7 },
    description: 'Rapid twin blades (Crit 19-20). +3 Attack, +3 Damage.',
    costCoins: 45,
  },
  heavy_sword: {
    id: 'heavy_sword',
    name: 'Khanda Greatsword',
    type: 'weapon',
    slot: 'weapon',
    rarity: 'rare',
    weaponStyle: 'heavy',
    allowedClasses: ['yodha'],
    bonuses: { attackBonus: 1, damageBonus: 10, range: 66, cooldownMs: 520, knockback: 1.8 },
    description: 'Massive two-handed Khanda with crushing knockback. +1 Attack, +10 Damage.',
    costCoins: 50,
  },
  bow_arrows: {
    id: 'bow_arrows',
    name: 'Vayu Recurve Bow',
    type: 'weapon',
    slot: 'weapon',
    rarity: 'rare',
    weaponStyle: 'bow',
    allowedClasses: ['vanara_scout', 'yodha'],
    bonuses: { attackBonus: 3, damageBonus: 5, range: 360, cooldownMs: 360, knockback: 0.8 },
    description: 'Fires swift arrows across platforms. +3 Attack, +5 Damage.',
    costCoins: 40,
  },
  agni_staff: {
    id: 'agni_staff',
    name: 'Agni Mantra Staff',
    type: 'weapon',
    slot: 'weapon',
    rarity: 'rare',
    weaponStyle: 'fire_staff',
    allowedClasses: ['rishi'],
    bonuses: { attackBonus: 2, damageBonus: 7, range: 320, cooldownMs: 420, knockback: 1.1 },
    description: 'Launches explosive Agni fireballs. +2 Attack, +7 Damage.',
    costCoins: 45,
  },
  thunder_staff: {
    id: 'thunder_staff',
    name: 'Vajra Thunder Staff',
    type: 'weapon',
    slot: 'weapon',
    rarity: 'epic',
    weaponStyle: 'thunder_staff',
    allowedClasses: ['rishi'],
    bonuses: { attackBonus: 3, damageBonus: 9, range: 380, cooldownMs: 400, critThreshold: 19, knockback: 1.4 },
    description: 'Channels high-velocity lightning bolts (Crit 19-20). +3 Attack, +9 Damage.',
    costCoins: 70,
  },
  surya_blade: {
    id: 'surya_blade',
    name: 'Surya Relic Blade',
    type: 'weapon',
    slot: 'weapon',
    rarity: 'legendary',
    weaponStyle: 'relic',
    allowedClasses: ['yodha', 'rishi', 'vanara_scout'],
    bonuses: { attackBonus: 4, damageBonus: 11, range: 68, cooldownMs: 280, critThreshold: 19, knockback: 1.5 },
    description: 'Legendary solar blade (Crit 19-20). +4 Attack, +11 Damage.',
    costCoins: 95,
  },
  indra_vajra: {
    id: 'indra_vajra',
    name: 'Ancient Vajra Halberd',
    type: 'weapon',
    slot: 'weapon',
    rarity: 'legendary',
    weaponStyle: 'relic',
    allowedClasses: ['yodha', 'rishi', 'vanara_scout'],
    bonuses: { attackBonus: 5, damageBonus: 13, range: 74, cooldownMs: 340, critThreshold: 18, knockback: 1.9 },
    description: 'Mythic Sky Citadel relic weapon (Crit 18-20). +5 Attack, +13 Damage.',
    costCoins: 120,
  },
  bronze_kavach: {
    id: 'bronze_kavach',
    name: 'Bronze Kavach',
    type: 'armor',
    slot: 'armor',
    rarity: 'common',
    bonuses: { acBonus: 2, maxHpBonus: 12 },
    description: 'Blessed breastplate. +2 AC, +12 Max HP.',
    costCoins: 35,
  },
  lotus_charm: {
    id: 'lotus_charm',
    name: 'Lotus Charm',
    type: 'relic',
    slot: 'relic',
    rarity: 'rare',
    bonuses: { acBonus: 1, maxHpBonus: 10 },
    description: 'Sacred pond relic. +1 AC, +10 Max HP.',
  },
  ember_crest: {
    id: 'ember_crest',
    name: 'Ember Crest',
    type: 'relic',
    slot: 'relic',
    rarity: 'rare',
    bonuses: { attackBonus: 1, damageBonus: 4 },
    description: 'Blacksmith’s crest. +1 Attack Roll, +4 Damage.',
  },
  echo_amulet: {
    id: 'echo_amulet',
    name: 'Echo Amulet',
    type: 'relic',
    slot: 'amulet',
    rarity: 'epic',
    bonuses: { acBonus: 2, maxHpBonus: 18 },
    description: 'Purified temple relic. +2 AC, +18 Max HP.',
    costCoins: 45,
  },
  brass_helm: {
    id: 'brass_helm',
    name: 'Brass Yodha Helm',
    type: 'armor',
    slot: 'helmet',
    rarity: 'common',
    bonuses: { acBonus: 1, maxHpBonus: 8 },
    description: 'Sturdy brass helmet. +1 AC, +8 Max HP.',
    costCoins: 25,
  },
  crown_of_indra: {
    id: 'crown_of_indra',
    name: 'Crown of Indra',
    type: 'armor',
    slot: 'helmet',
    rarity: 'epic',
    bonuses: { acBonus: 2, maxHpBonus: 18, attackBonus: 1 },
    description: 'Celestial circlet. +2 AC, +18 Max HP, +1 Attack.',
    costCoins: 65,
  },
  oak_buckler: {
    id: 'oak_buckler',
    name: 'Banyan Oak Buckler',
    type: 'armor',
    slot: 'shield',
    rarity: 'common',
    bonuses: { acBonus: 2 },
    description: 'Light wooden shield. +2 AC.',
    costCoins: 25,
  },
  aegis_shield: {
    id: 'aegis_shield',
    name: 'Sunstone Aegis Shield',
    type: 'armor',
    slot: 'shield',
    rarity: 'rare',
    bonuses: { acBonus: 3, maxHpBonus: 10 },
    description: 'Tempered shield. +3 AC, +10 Max HP.',
    costCoins: 50,
  },
  ruby_ring: {
    id: 'ruby_ring',
    name: 'Agni Ruby Ring',
    type: 'relic',
    slot: 'ring',
    rarity: 'rare',
    bonuses: { attackBonus: 1, damageBonus: 3 },
    description: 'Warm ember band. +1 Attack, +3 Damage.',
    costCoins: 40,
  },
  naga_ring: {
    id: 'naga_ring',
    name: 'Naga Jade Ring',
    type: 'relic',
    slot: 'ring',
    rarity: 'epic',
    bonuses: { acBonus: 2, damageBonus: 2, maxHpBonus: 8 },
    description: 'Serpent-carved ring. +2 AC, +2 Damage, +8 Max HP.',
    costCoins: 55,
  },
  iron_ore: {
    id: 'iron_ore',
    name: 'Iron Ore',
    type: 'material',
    rarity: 'common',
    bonuses: {},
    description: 'Forging material dropped by dungeon foes.',
  },
  sun_shard: {
    id: 'sun_shard',
    name: 'Sun Shard',
    type: 'material',
    rarity: 'rare',
    bonuses: {},
    description: 'Radiant crystal used for Epic & Legendary crafting.',
  },
  ether_dust: {
    id: 'ether_dust',
    name: 'Ether Dust',
    type: 'material',
    rarity: 'rare',
    bonuses: {},
    description: 'Arcane dust used to imbue staves and rings.',
  },
};

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  { id: 'craft_oak_buckler', outputItemId: 'oak_buckler', costCoins: 15, materials: { iron_ore: 2 } },
  { id: 'craft_brass_helm', outputItemId: 'brass_helm', costCoins: 15, materials: { iron_ore: 2 } },
  { id: 'craft_aegis_shield', outputItemId: 'aegis_shield', costCoins: 30, materials: { iron_ore: 3, sun_shard: 1 } },
  { id: 'craft_ruby_ring', outputItemId: 'ruby_ring', costCoins: 25, materials: { ether_dust: 2, sun_shard: 1 } },
  { id: 'craft_heavy_sword', outputItemId: 'heavy_sword', costCoins: 35, materials: { iron_ore: 4, sun_shard: 1 } },
  { id: 'craft_thunder_staff', outputItemId: 'thunder_staff', costCoins: 45, materials: { ether_dust: 3, sun_shard: 2 } },
];

export function sumEquipmentBonuses(
  equipped: EquippedGear,
  upgrades: Record<string, number> = {},
): Required<EquipmentBonuses> {
  const total: Required<EquipmentBonuses> = {
    acBonus: 0,
    attackBonus: 0,
    damageBonus: 0,
    maxHpBonus: 0,
    critThreshold: 20,
    range: 48,
    cooldownMs: 320,
    knockback: 1.0,
  };

  for (const itemId of Object.values(equipped)) {
    if (!itemId) continue;
    const def = EQUIPMENT_CATALOG[itemId];
    if (!def) continue;
    const upg = upgrades[itemId] || 0;
    total.acBonus += (def.bonuses.acBonus || 0) + (def.slot !== 'weapon' ? upg : 0);
    total.attackBonus += (def.bonuses.attackBonus || 0) + (def.slot === 'weapon' ? upg : 0);
    total.damageBonus += (def.bonuses.damageBonus || 0) + (def.slot === 'weapon' ? upg * 2 : 0);
    total.maxHpBonus += (def.bonuses.maxHpBonus || 0) + (def.slot !== 'weapon' ? upg * 5 : 0);
    if (def.bonuses.critThreshold) {
      total.critThreshold = Math.min(total.critThreshold, def.bonuses.critThreshold);
    }
    if (def.slot === 'weapon') {
      total.range = def.bonuses.range || 52;
      total.cooldownMs = def.bonuses.cooldownMs || 320;
      total.knockback = def.bonuses.knockback || 1.0;
    }
  }

  return total;
}

export function getWeaponCombatProfile(
  equipped: EquippedGear,
): {
  style: WeaponStyle;
  range: number;
  cooldownMs: number;
  critThreshold: number;
  knockback: number;
  rarity: ItemRarity;
} {
  const weaponId = equipped.weapon;
  const def = weaponId ? EQUIPMENT_CATALOG[weaponId] : undefined;
  return {
    style: def?.weaponStyle || 'sword',
    range: def?.bonuses.range || 48,
    cooldownMs: def?.bonuses.cooldownMs || 320,
    critThreshold: def?.bonuses.critThreshold || 20,
    knockback: def?.bonuses.knockback || 1.0,
    rarity: def?.rarity || 'common',
  };
}

export function enrichInventoryItem(
  item: Omit<InventoryItem, 'quantity'>,
): Omit<InventoryItem, 'quantity'> {
  const def = EQUIPMENT_CATALOG[item.id];
  if (!def) return item;
  return {
    ...item,
    type: def.type,
    slot: def.slot,
    rarity: def.rarity,
    weaponStyle: def.weaponStyle,
    allowedClasses: def.allowedClasses,
    bonuses: def.bonuses,
    description: def.description,
  };
}
