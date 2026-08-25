import type {
  DirectSpecialReactionDamageInputs,
  EvaluationContext,
  ResolvedContribution,
} from "@/engine/types/core";

import { resolveSpecialReactionCoefficient } from "@/engine/calculation/util/special-reaction-helpers";
import { resolveAttackBaseDamage } from "@/engine/calculation/util/attack-damage-helpers";
import {
  resolveResistanceMultiplier,
  resolveSpecialDefenseMultiplier,
  sumContributions,
} from "@/engine/calculation/util/calculation-helpers";
import { createStatResolver, type StatResolver } from "./stat-resolver";

export function buildDirectSpecialReactionDamageInputs(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver = createStatResolver(evaluation),
): DirectSpecialReactionDamageInputs {
  const { enemy, instance: occurrence } = evaluation;
  if (!("damage" in occurrence)) throw new Error(`Expected character-owned damage instance`);
  const instance = occurrence.damage;

  if (instance.type !== "attack") {
    throw new Error(`Expected attack damage instance, got ${instance.type}`);
  }

  const formula = instance.definition.damageFormula;

  if (formula.type !== "direct-special") {
    throw new Error(`Expected direct-special damage formula, got ${formula.type}`);
  }

  const reaction = formula.reaction;
  const attacker = occurrence.owner;
  const em = stats.read(attacker, "em");

  return {
    baseDamage: resolveAttackBaseDamage(evaluation, instance, contributions, stats),
    reactionCoefficient: resolveSpecialReactionCoefficient(reaction, "direct", contributions),
    emBonus: (6 * em) / (em + 2000),
    reactionBonus: sumContributions(contributions, "reactionBonus"),
    reactionBaseDamageBonus: sumContributions(contributions, "specialReactionBaseDamageBonus"),
    reactionAdditiveBaseDamage: sumContributions(contributions, "reactionAdditiveBaseDamage"),
    elevation: 1 + sumContributions(contributions, "elevation"),
    critRate: stats.read(attacker, "critRate") + sumContributions(contributions, "critRate"),
    critDamage: stats.read(attacker, "critDamage") + sumContributions(contributions, "critDamage"),
    defenseMultiplier: resolveSpecialDefenseMultiplier(enemy, contributions),
    resistanceMultiplier: resolveResistanceMultiplier(enemy, instance.element, contributions),
  };
}
