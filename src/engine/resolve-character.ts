import { SPECIAL_REACTION_COEFFICIENTS } from "@/engine/constants/reactions";
import { BASE_STAT_KEYS } from "@/engine/constants/stats";
import type { GeneratedCharacterData } from "@/engine/types/character-data";
import type { GeneratedWeaponData } from "@/engine/types/weapon-data";
import type {
  ArtifactStats,
  BaseStatKey,
  BasicStats,
  CharacterStatKey,
  DamageBonuses,
  Elevation,
  ResolvedCharacterStats,
  SpecialReactionStats,
} from "@/engine/types/core";
import { typedEntries } from "@/util/typed-entries";

function initDamageBonuses(): DamageBonuses {
  return {
    all: 0,
    byElement: {},
    byCategory: {},
  };
}

function initSpecialReactionStats(): SpecialReactionStats {
  return {
    reactionCoefficients: { ...SPECIAL_REACTION_COEFFICIENTS },
    baseDamageBonuses: {},
    reactionBonuses: {},
    additiveBaseDamage: {},
  };
}

function initElevation(): Elevation {
  return {
    all: 0,
    byReaction: {},
  };
}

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
): ResolvedCharacterStats {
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

  const damageBonuses = initDamageBonuses();

  // ascension stat stuff
  const bonus = promotion.bonusStat;
  if (bonus.type === "stat") basic[bonus.stat] += bonus.value;
  if (bonus.type === "damage-bonus") damageBonuses.byElement[bonus.element] = bonus.value;

  return {
    basic,
    damageBonuses,
    specialReactions: initSpecialReactionStats(),
    elevation: initElevation(),
  };
}

export function applyArtifactStats(
  stats: ResolvedCharacterStats,
  artifacts: ArtifactStats,
): ResolvedCharacterStats {
  for (const [stat, value] of typedEntries(artifacts.basic ?? {})) {
    stats.basic[stat] += value;
  }

  for (const [element, value] of typedEntries(artifacts.damageBonus ?? {})) {
    stats.damageBonuses.byElement[element] = (stats.damageBonuses.byElement[element] ?? 0) + value;
  }

  return stats;
}

export function applyWeaponStats(
  stats: ResolvedCharacterStats,
  weapon: GeneratedWeaponData,
  level: number,
  ascension: number,
): ResolvedCharacterStats {
  const promotion = weapon.ascensions[ascension];

  const minLevel = ascension === 0 ? 1 : weapon.ascensions[ascension - 1].normalMaxLevel;
  if (level < minLevel || level > promotion.normalMaxLevel) {
    throw new Error(`Invalid weapon level ${level} at ascension level ${ascension}`);
  }

  stats.basic.baseAtk += weapon.baseAtk.base * weapon.baseAtk.curve[level] + promotion.baseAtk;

  const secondary = weapon.secondaryStat;
  if (secondary !== null) {
    const value = secondary.base * secondary.curve[level];

    if (secondary.type === "stat") {
      stats.basic[secondary.stat] += value;
    } else {
      stats.damageBonuses.byElement[secondary.element] =
        (stats.damageBonuses.byElement[secondary.element] ?? 0) + value;
    }
  }

  return stats;
}
