import type { DamageElement } from "@/engine/constants/elements";
import type { GeneratedCharacterData } from "@/engine/types/character-data";
import type { GeneratedWeaponData } from "@/engine/types/weapon-data";
import type { CharacterCalculationState, CharacterStatComponents } from "@/engine/types/core";
import { typedEntries } from "@/util/typed-entries";

export type ArtifactStats = {
  stats: Partial<CharacterStatComponents>;
  damageBonusesByElement: Partial<Record<DamageElement, number>>;
};

export function resolveCharacterProgression(
  character: GeneratedCharacterData,
  level: number,
  ascension: number,
): CharacterCalculationState {
  const promotion = character.ascensions[ascension];

  if (!promotion) {
    throw new Error(`Missing character ascension ${ascension}`);
  }

  const isExtendedA6Level = ascension === 6 && (level === 95 || level === 100);
  const minLevel = ascension === 0 ? 1 : character.ascensions[ascension - 1].normalMaxLevel;
  if (level < minLevel || (level > promotion.normalMaxLevel && !isExtendedA6Level)) {
    throw new Error(`Invalid character level ${level} at ascension level ${ascension}`);
  }

  const stats: CharacterStatComponents = {
    baseHp: character.base.hp * character.curves.hp[level] + promotion.base.hp,
    flatHp: 0,
    hpPercent: 0,
    baseAtk: character.base.atk * character.curves.atk[level] + promotion.base.atk,
    flatAtk: 0,
    atkPercent: 0,
    baseDef: character.base.def * character.curves.def[level] + promotion.base.def,
    flatDef: 0,
    defPercent: 0,
    em: character.inherent.em,
    critRate: character.inherent.critRate,
    critDamage: character.inherent.critDamage,
    energyRecharge: character.inherent.energyRecharge,
    healingBonus: 0,
  };

  const damageBonusesByElement: Partial<Record<DamageElement, number>> = {};
  const bonus = promotion.bonusStat;

  if (bonus.type === "stat") {
    stats[bonus.stat] += bonus.value;
  } else {
    damageBonusesByElement[bonus.element] =
      (damageBonusesByElement[bonus.element] ?? 0) + bonus.value;
  }

  return {
    stats,
    damageBonusesByElement,
  };
}

export function applyArtifactStats(
  calculation: CharacterCalculationState,
  artifacts: ArtifactStats,
): CharacterCalculationState {
  for (const [stat, value] of typedEntries(artifacts.stats)) {
    calculation.stats[stat] += value;
  }

  for (const [element, value] of typedEntries(artifacts.damageBonusesByElement)) {
    calculation.damageBonusesByElement[element] =
      (calculation.damageBonusesByElement[element] ?? 0) + value;
  }

  return calculation;
}

export function applyWeaponStats(
  calculation: CharacterCalculationState,
  weapon: GeneratedWeaponData,
  level: number,
  ascension: number,
): CharacterCalculationState {
  const promotion = weapon.ascensions[ascension];

  if (!promotion) {
    throw new Error(`Missing weapon ascension ${ascension}`);
  }

  const minLevel = ascension === 0 ? 1 : weapon.ascensions[ascension - 1].normalMaxLevel;
  if (level < minLevel || level > promotion.normalMaxLevel) {
    throw new Error(`Invalid weapon level ${level} at ascension level ${ascension}`);
  }

  calculation.stats.baseAtk +=
    weapon.baseAtk.base * weapon.baseAtk.curve[level] + promotion.baseAtk;

  const secondary = weapon.secondaryStat;
  if (secondary === null) return calculation;

  const value = secondary.base * secondary.curve[level];

  if (secondary.target.type === "stat") {
    calculation.stats[secondary.target.stat] += value;
  } else {
    const element = secondary.target.element;
    calculation.damageBonusesByElement[element] =
      (calculation.damageBonusesByElement[element] ?? 0) + value;
  }

  return calculation;
}
