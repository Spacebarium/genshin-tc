import type { GeneratedCharacterData } from "@/engine/types/character-data";
import type { GeneratedWeaponData } from "@/engine/types/weapon-data";
import type { ArtifactStats, CharacterPropertyKey, ResolvedCharacter } from "@/engine/types/core";
import { typedEntries } from "@/util/typed-entries";

export function addCharacterProperty(
  properties: ResolvedCharacter["properties"],
  property: CharacterPropertyKey,
  value: number,
): void {
  properties[property] += value;
}

export function resolveCharacterProgression(
  character: GeneratedCharacterData,
  level: number,
  ascension: number,
): ResolvedCharacter["properties"] {
  const promotion = character.ascensions[ascension];

  if (!promotion) {
    throw new Error(`Missing character ascension ${ascension}`);
  }

  const isExtendedA6Level = ascension === 6 && (level === 95 || level === 100);
  const minLevel = ascension === 0 ? 1 : character.ascensions[ascension - 1].normalMaxLevel;
  if (level < minLevel || (level > promotion.normalMaxLevel && !isExtendedA6Level)) {
    throw new Error(`Invalid character level ${level} at ascension level ${ascension}`);
  }

  const properties: Record<CharacterPropertyKey, number> = {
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
    allDamageBonus: 0,
    physicalDamageBonus: 0,
    anemoDamageBonus: 0,
    cryoDamageBonus: 0,
    dendroDamageBonus: 0,
    electroDamageBonus: 0,
    geoDamageBonus: 0,
    hydroDamageBonus: 0,
    pyroDamageBonus: 0,
  };

  const bonus = promotion.bonusStat;

  addCharacterProperty(properties, bonus.property, bonus.value);

  return properties;
}

export function applyArtifactStats(
  properties: ResolvedCharacter["properties"],
  artifacts: ArtifactStats,
): ResolvedCharacter["properties"] {
  for (const [property, value] of typedEntries(artifacts.properties)) {
    addCharacterProperty(properties, property, value);
  }

  return properties;
}

export function applyWeaponStats(
  properties: ResolvedCharacter["properties"],
  weapon: GeneratedWeaponData,
  level: number,
  ascension: number,
): ResolvedCharacter["properties"] {
  const promotion = weapon.ascensions[ascension];

  if (!promotion) {
    throw new Error(`Missing weapon ascension ${ascension}`);
  }

  const minLevel = ascension === 0 ? 1 : weapon.ascensions[ascension - 1].normalMaxLevel;
  if (level < minLevel || level > promotion.normalMaxLevel) {
    throw new Error(`Invalid weapon level ${level} at ascension level ${ascension}`);
  }

  addCharacterProperty(
    properties,
    "baseAtk",
    weapon.baseAtk.base * weapon.baseAtk.curve[level] + promotion.baseAtk,
  );

  const secondary = weapon.secondaryStat;
  if (secondary === null) return properties;

  addCharacterProperty(properties, secondary.property, secondary.base * secondary.curve[level]);

  return properties;
}
