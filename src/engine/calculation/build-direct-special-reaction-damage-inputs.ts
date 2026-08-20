import type {
  DirectSpecialReactionDamageInputs,
  EvaluationContext,
  ResolvedContribution
} from "@/engine/types/core";

import { resolveSpecialReactionCoefficient } from "@/engine/calculation/util/special-reaction-helpers";
import { resolveAttackBaseDamage } from "@/engine/calculation/util/attack-damage-helpers";
import {
  resolveResistanceMultiplier,
  resolveSpecialDefenseMultiplier,
  sumContributions,
} from "@/engine/calculation/util/calculation-helpers";
import { readCharacterStat } from "./read-character-stat";

export function buildDirectSpecialReactionDamageInputs(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
): DirectSpecialReactionDamageInputs {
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
    baseDamage: resolveAttackBaseDamage(attacker, instance, contributions),
    reactionCoefficient: resolveSpecialReactionCoefficient(reaction, "direct", contributions),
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
