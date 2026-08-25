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
import { createStatResolver, type StatResolver } from "./stat-resolver";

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
  stats: StatResolver = createStatResolver(evaluation),
): TransformativeReactionDamageInputs {
  const { enemy, instance: occurrence } = evaluation;
  if (!("damage" in occurrence)) throw new Error(`Expected character-owned damage instance`);
  const instance = occurrence.damage;

  if (instance.type !== "transformative-reaction") {
    throw new Error("Expected transformative reaction damage context");
  }

  const attacker = occurrence.owner;
  const em = stats.read(attacker, "em");

  return {
    levelMultiplier: getReactionLevelMultiplier(attacker.character.character.level),
    reactionCoefficient: REACTION_COEFFICIENTS[instance.reaction],
    emBonus: (16 * em) / (em + 2000),
    reactionBonus: sumContributions(contributions, "reactionBonus"),
    reactionAdditiveBaseDamage: sumContributions(contributions, "reactionAdditiveBaseDamage"),
    critRate: sumContributions(contributions, "critRate"),
    critDamage: sumContributions(contributions, "critDamage"),
    defenseMultiplier: resolveSpecialDefenseMultiplier(enemy, contributions),
    resistanceMultiplier: resolveResistanceMultiplier(enemy, instance.element, contributions),
  };
}
