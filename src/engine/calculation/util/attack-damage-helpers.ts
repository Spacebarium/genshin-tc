import type {
  AttackDamageInstance,
  EvaluationContext,
  ResolvedContribution,
  ValueResolutionContext,
} from "@/engine/types/core";

import { multiplyContributions } from "@/engine/calculation/util/calculation-helpers";
import { resolveValue } from "../resolve-value";
import type { StatResolver } from "../stat-resolver";

export function createAttackValueContext(
  evaluation: EvaluationContext,
  instance: AttackDamageInstance,
  stats: StatResolver,
): ValueResolutionContext {
  if (!("damage" in evaluation.instance)) {
    throw new Error(`Attack value resolution requires a character-owned damage instance`);
  }
  const owner = evaluation.instance.owner;
  return {
    damageOwner: owner,
    recipient: owner,
    inputs: instance.inputs,
    stats,
  };
}

export function resolveAttackScalingBaseDamage(
  evaluation: EvaluationContext,
  instance: AttackDamageInstance,
  stats: StatResolver,
): number {
  const context = createAttackValueContext(evaluation, instance, stats);
  if (!("damage" in evaluation.instance)) {
    throw new Error(`Attack scaling requires a character-owned damage instance`);
  }
  const owner = evaluation.instance.owner;

  return instance.definition.baseDamageScalings.reduce(
    (sum, scaling) =>
      sum + stats.read(owner, scaling.stat) * resolveValue(scaling.multiplier, context),
    0,
  );
}

export function resolveAttackBaseDamageMultiplier(
  evaluation: EvaluationContext,
  instance: AttackDamageInstance,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver,
): number {
  const context = createAttackValueContext(evaluation, instance, stats);
  const expression = instance.definition.formulaModifiers?.baseDamageMultiplier;
  const intrinsic = expression === undefined ? 1 : resolveValue(expression, context);
  const contextual = multiplyContributions(contributions, "baseDamageMultiplier");

  return intrinsic * contextual;
}

export function resolveAttackBaseDamage(
  evaluation: EvaluationContext,
  instance: AttackDamageInstance,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver,
): number {
  return (
    resolveAttackScalingBaseDamage(evaluation, instance, stats) *
    resolveAttackBaseDamageMultiplier(evaluation, instance, contributions, stats)
  );
}
