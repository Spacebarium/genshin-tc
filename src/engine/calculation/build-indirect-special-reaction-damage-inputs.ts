import type {
  EvaluationContext,
  IndirectSpecialReactionDamageInputs,
  ResolvedContribution,
} from "@/engine/types/core";

import {
  resolveResistanceMultiplier,
  resolveSpecialDefenseMultiplier,
  sumContributions,
} from "@/engine/calculation/util/calculation-helpers";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import { readCharacterStat } from "./read-character-stat";
import { resolveSpecialReactionCoefficient } from "./util/special-reaction-helpers";

export function buildIndirectSpecialReactionDamageInputs(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
): IndirectSpecialReactionDamageInputs {
  const { attacker, enemy, instance } = evaluation;

  if (instance.type !== "indirect-special-reaction") {
    throw new Error(`Expected indirect special reaction damage instance, got ${instance.type}`);
  }

  const em = readCharacterStat(attacker.calculation, "em");

  return {
    levelMultiplier: getReactionLevelMultiplier(attacker.level),
    reactionCoefficient: resolveSpecialReactionCoefficient(
      instance.reaction,
      "indirect",
      contributions,
    ),
    emBonus: (6 * em) / (em + 2000),
    reactionBonus: sumContributions(contributions, "reaction-bonus"),
    reactionBaseDamageBonus: sumContributions(contributions, "special-reaction-base-damage-bonus"),
    reactionAdditiveBaseDamage: sumContributions(contributions, "reaction-additive-base-damage"),
    elevation: 1 + sumContributions(contributions, "elevation"),
    critRate:
      readCharacterStat(attacker.calculation, "critRate") +
      sumContributions(contributions, "crit-rate"),
    critDamage:
      readCharacterStat(attacker.calculation, "critDamage") +
      sumContributions(contributions, "crit-damage"),
    defenseMultiplier: resolveSpecialDefenseMultiplier(enemy, contributions),
    resistanceMultiplier: resolveResistanceMultiplier(enemy, instance.element, contributions),
  };
}
