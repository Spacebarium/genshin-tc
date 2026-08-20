import type {
  EvaluationContext,
  ResolvedContribution,
  TransformativeReaction,
  TransformativeReactionDamageInputs,
} from "@/engine/types/core";

import {
  resolveResistanceMultiplier,
  resolveSpecialDefenseMultiplier,
  sumContributions,
} from "@/engine/calculation/util/calculation-helpers";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import { readCharacterStat } from "./read-character-stat";

const REACTION_COEFFICIENTS: Readonly<Record<TransformativeReaction, number>> = {
  burning: 0.25,
  swirl: 0.6,
  superconduct: 1.5,
  "electro-charged": 2,
  bloom: 2,
  overloaded: 2.75,
  burgeon: 3,
  hyperbloom: 3,
  shatter: 3,
};

export function buildTransformativeReactionDamageInputs(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
): TransformativeReactionDamageInputs {
  const { attacker, enemy, instance } = evaluation;

  if (instance.type !== "transformative-reaction") {
    throw new Error("Expected transformative reaction damage context");
  }

  const em = readCharacterStat(attacker.calculation, "em");

  return {
    levelMultiplier: getReactionLevelMultiplier(attacker.level),
    reactionCoefficient: REACTION_COEFFICIENTS[instance.reaction],
    emBonus: (16 * em) / (em + 2000),
    reactionBonus: sumContributions(contributions, "reaction-bonus"),
    reactionAdditiveBaseDamage: sumContributions(contributions, "reaction-additive-base-damage"),
    critRate: sumContributions(contributions, "transformative-reaction-crit-rate"),
    critDamage: sumContributions(contributions, "transformative-reaction-crit-damage"),
    defenseMultiplier: resolveSpecialDefenseMultiplier(enemy, contributions),
    resistanceMultiplier: resolveResistanceMultiplier(
      enemy,
      instance.element,
      contributions,
    ),
  };
}
