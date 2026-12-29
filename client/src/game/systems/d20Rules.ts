import { HERO_CLASSES, type AbilityKey, type HeroAttributes, type HeroClassId } from '../../types/game';

export function getAbilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function formatModifier(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function getProficiencyBonus(level: number): number {
  return 2 + Math.floor((Math.max(1, level) - 1) / 4);
}

export function getClassDerivedStats(
  heroClass: HeroClassId,
  level: number,
  bonusAttributes: Partial<HeroAttributes> = {},
) {
  const def = HERO_CLASSES[heroClass];
  const prof = getProficiencyBonus(level);
  const effectiveAttrs: HeroAttributes = {
    str: def.attributes.str + (bonusAttributes.str || 0),
    dex: def.attributes.dex + (bonusAttributes.dex || 0),
    con: def.attributes.con + (bonusAttributes.con || 0),
    int: def.attributes.int + (bonusAttributes.int || 0),
    wis: def.attributes.wis + (bonusAttributes.wis || 0),
    cha: def.attributes.cha + (bonusAttributes.cha || 0),
  };
  const strMod = getAbilityModifier(effectiveAttrs.str);
  const dexMod = getAbilityModifier(effectiveAttrs.dex);
  const conMod = getAbilityModifier(effectiveAttrs.con);
  const intMod = getAbilityModifier(effectiveAttrs.int);
  const wisMod = getAbilityModifier(effectiveAttrs.wis);
  const chaMod = getAbilityModifier(effectiveAttrs.cha);

  const mods: Record<AbilityKey, number> = {
    str: strMod,
    dex: dexMod,
    con: conMod,
    int: intMod,
    wis: wisMod,
    cha: chaMod,
  };

  const maxHealth = def.baseHealth + conMod * 8 + (level - 1) * (10 + Math.max(1, conMod));
  const ac = def.baseAc + dexMod;
  const attackBonus = prof + mods[def.primaryAttackStat];
  const specialAttackBonus = prof + mods[def.specialStat];
  const meleeDamage = def.meleeDamage + Math.max(0, mods[def.primaryAttackStat]) + (level - 1) * 2;
  const specialDamage = def.specialDamage + Math.max(0, mods[def.specialStat]) + (level - 1) * 3;

  return {
    effectiveAttrs,
    proficiencyBonus: prof,
    mods,
    maxHealth,
    ac,
    attackBonus,
    specialAttackBonus,
    meleeDamage,
    specialDamage,
  };
}

export interface AttackRollResult {
  d20: number;
  attackMod: number;
  total: number;
  targetAc: number;
  hit: boolean;
  isCrit: boolean;
  isCritFail: boolean;
  damage: number;
}

export function rollD20Attack(params: {
  attackMod: number;
  targetAc: number;
  baseDamage: number;
  critThreshold?: number;
}): AttackRollResult {
  const d20 = Math.floor(Math.random() * 20) + 1;
  const total = d20 + params.attackMod;
  const critThreshold = params.critThreshold ?? 20;

  if (d20 === 1) {
    return {
      d20,
      attackMod: params.attackMod,
      total,
      targetAc: params.targetAc,
      hit: false,
      isCrit: false,
      isCritFail: true,
      damage: 0,
    };
  }

  const isCrit = d20 >= critThreshold;
  const hit = isCrit || total >= params.targetAc;

  return {
    d20,
    attackMod: params.attackMod,
    total,
    targetAc: params.targetAc,
    hit,
    isCrit,
    isCritFail: false,
    damage: hit ? (isCrit ? params.baseDamage * 2 : params.baseDamage) : 0,
  };
}

export interface SavingThrowResult {
  d20: number;
  saveMod: number;
  total: number;
  dc: number;
  success: boolean;
  isCritSuccess: boolean;
  isCritFail: boolean;
}

export function rollSavingThrow(saveMod: number, dc: number): SavingThrowResult {
  const d20 = Math.floor(Math.random() * 20) + 1;
  const total = d20 + saveMod;
  const isCritSuccess = d20 === 20;
  const isCritFail = d20 === 1;
  const success = isCritSuccess || (!isCritFail && total >= dc);

  return {
    d20,
    saveMod,
    total,
    dc,
    success,
    isCritSuccess,
    isCritFail,
  };
}
