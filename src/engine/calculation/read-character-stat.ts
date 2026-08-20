import type { CharacterCalculationState, CharacterStatKey } from "@/engine/types/core";

import { assertNever } from "@/engine/calculation/util/resolver-helpers";

export function readCharacterStat(
  state: CharacterCalculationState,
  stat: CharacterStatKey,
): number {
  switch (stat) {
    case "baseHp":
    case "baseAtk":
    case "baseDef":
    case "em":
    case "critRate":
    case "critDamage":
    case "energyRecharge":
    case "healingBonus":
      return state.stats[stat];

    case "hp":
      return state.stats.baseHp * (1 + state.stats.hpPercent) + state.stats.flatHp;

    case "atk":
      return state.stats.baseAtk * (1 + state.stats.atkPercent) + state.stats.flatAtk;

    case "def":
      return state.stats.baseDef * (1 + state.stats.defPercent) + state.stats.flatDef;
  }

  return assertNever(stat);
}
