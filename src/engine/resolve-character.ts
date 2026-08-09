import { BASE_STAT_KEYS } from "@/engine/constants/stats";
import type { GeneratedCharacterData } from "@/engine/types/character-data";
import type { BaseStatKey, BasicStats, CharacterStatKey } from "@/engine/types/core";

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
) {
  // ...
}
