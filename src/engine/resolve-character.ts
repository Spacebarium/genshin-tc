import { BASE_STAT_KEYS } from "@/engine/constants/stats";
import type { GeneratedCharacterData } from "@/engine/types/character-data";
import type {
  ArtifactStats,
  BaseStatKey,
  BasicStats,
  CharacterStatKey,
  DamageBonuses,
  ResolvedCharacterProgression,
} from "@/engine/types/core";
import { typedEntries } from "@/util/typedEntries";

/**
 * Resolves the final value of a (possibly composed) character stat from its
 * component parts. HP/ATK/DEF are composed base*(1+%)+flat; everything else
 * (em, crit, ER, healing bonus, ...) is a plain additive value.
 */
export function resolveBasicStat(stats: BasicStats, stat: CharacterStatKey): number {
  if (stat in BASE_STAT_KEYS) {
    const keys = BASE_STAT_KEYS[stat as BaseStatKey];
    return stats[keys.base] * (1 + stats[keys.percent]) + stats[stat];
  }

  return stats[stat];
}

export function resolveCharacterProgression(
  character: GeneratedCharacterData,
  level: number,
  ascension: number,
): ResolvedCharacterProgression {
  const promotion = character.ascensions[ascension];

  const isExtendedA6Level = ascension === 6 && (level === 95 || level === 100);

  const minLevel = ascension === 0 ? 1 : character.ascensions[ascension - 1].normalMaxLevel;
  if (level < minLevel || (level > promotion.normalMaxLevel && !isExtendedA6Level)) {
    throw new Error(`Invalid character level ${level} at ascension level ${ascension}`);
  }

  const basic: BasicStats = {
    baseHp: character.base.hp * character.curves.hp[level] + promotion.base.hp,
    hp: 0,
    hpPercent: 0,
    baseAtk: character.base.atk * character.curves.atk[level] + promotion.base.atk,
    atk: 0,
    atkPercent: 0,
    baseDef: character.base.def * character.curves.def[level] + promotion.base.def,
    def: 0,
    defPercent: 0,
    em: character.inherent.em,
    critRate: character.inherent.critRate,
    critDamage: character.inherent.critDamage,
    energyRecharge: character.inherent.energyRecharge,
    healingBonus: 0,
  };

  const damageBonuses: DamageBonuses = {
    all: 0,
    byElement: {},
    byCategory: {},
  };

  // ascension stat stuff
  const bonus = promotion.bonusStat;
  if (bonus.type === "stat") basic[bonus.stat] += bonus.value;
  if (bonus.type === "damage-bonus") damageBonuses.byElement[bonus.element] = bonus.value;

  return { basic, damageBonuses };
}

export function applyArtifactStats(
  progression: ResolvedCharacterProgression,
  artifacts: ArtifactStats,
): ResolvedCharacterProgression {
  const result = structuredClone(progression);

  for (const [stat, value] of typedEntries(artifacts.basic ?? {})) {
    result.basic[stat] += value;
  }

  for (const [element, value] of typedEntries(artifacts.damageBonus ?? {})) {
    result.damageBonuses.byElement[element] =
      (result.damageBonuses.byElement[element] ?? 0) + value;
  }

  return result;
}
