import type {
  AttackDamageInstance,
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
  instanceOrContributions: AttackDamageInstance | readonly ResolvedContribution[],
  contributionsOrStats?: readonly ResolvedContribution[] | StatResolver,
  maybeStats?: StatResolver,
): DirectSpecialReactionDamageInputs {
  const { enemy } = evaluation;
  const instance = (
    Array.isArray(instanceOrContributions) ? evaluation.instance : instanceOrContributions
  ) as AttackDamageInstance;

  if (instance.type !== "attack") {
    throw new Error(`Expected attack damage instance, got ${instance.type}`);
  }

  const contributions = Array.isArray(instanceOrContributions)
    ? instanceOrContributions
    : (contributionsOrStats as readonly ResolvedContribution[]);
  const stats =
    maybeStats ??
    (!Array.isArray(instanceOrContributions) && !Array.isArray(contributionsOrStats)
      ? (contributionsOrStats as StatResolver)
      : undefined) ??
    createStatResolver(evaluation, instance.owner);

  const formula = instance.definition.damageFormula;

  if (formula.type !== "direct-special") {
    throw new Error(`Expected direct-special damage formula, got ${formula.type}`);
  }

  const reaction = formula.reaction;
  const attacker = instance.owner;
  const em = stats.read(attacker, "em");

  return {
    baseDamage: resolveAttackBaseDamage(instance, contributions, stats),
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
