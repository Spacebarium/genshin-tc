import type {
  EvaluationContext,
  ResolvedContribution,
  SpecialReaction,
  SpecialReactionDamageInputs,
} from "@/engine/types/core";

import { resolveAttackBaseDamage } from "./attack-damage-helpers";
import {
  resolveResistanceMultiplier,
  resolveSpecialDefenseMultiplier,
  sumContributions,
} from "./calculation-helpers";
import { readCharacterStat } from "./read-character-stat";

const REACTION_COEFFICIENTS: Readonly<Record<SpecialReaction, number>> = {
  "lunar-charged": 3,
  "lunar-bloom": 1,
  "lunar-crystallize": 1.6,
  "stellar-conduct": 1,
  "stellar-swirl": 1,
};

export function buildSpecialReactionDamageInputs(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
): SpecialReactionDamageInputs {
  const { attacker, enemy, instance } = evaluation;

  if (instance.type !== "attack") {
    throw new Error(`Expected attack damage instance, got ${instance.type}`);
  }

  const formula = instance.definition.damageFormula;

  if (formula.type !== "direct-special") {
    throw new Error(`Expected direct-special damage formula, got ${formula.type}`);
  }

  const reaction = formula.reaction;
  const em = readCharacterStat(attacker.calculation, "em");

  return {
    reaction,
    mode: "direct",
    baseDamage: resolveAttackBaseDamage(attacker, instance, contributions),
    reactionCoefficient: REACTION_COEFFICIENTS[reaction],
    emBonus: (6 * em) / (em + 2000),
    reactionBonus: sumContributions(contributions, "reaction-bonus"),
    reactionBaseDamageBonus: sumContributions(contributions, "special-reaction-base-damage-bonus"),
    reactionAdditiveBaseDamage: sumContributions(contributions, "reaction-additive-base-damage"),
    elevation: 1 + sumContributions(contributions, "elevation"),
    critRate: readCharacterStat(attacker.calculation, "critRate"),
    critDamage: readCharacterStat(attacker.calculation, "critDamage"),
    defenseMultiplier: resolveSpecialDefenseMultiplier(enemy, contributions),
    resistanceMultiplier: resolveResistanceMultiplier(enemy, instance.element, contributions),
  };
}
