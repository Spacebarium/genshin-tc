import type {
  AttackDamageInstance,
  ResolvedContribution,
  ValueResolutionContext,
} from "@/engine/types/core";

import { multiplyContributions } from "@/engine/calculation/util/calculation-helpers";
import { resolveValue } from "../resolve-value";
import type { StatResolver } from "../stat-resolver";

export function createAttackValueContext(
  instance: AttackDamageInstance,
  stats: StatResolver,
): ValueResolutionContext {
  const owner = instance.owner;
  return {
    damageOwner: owner,
    recipient: owner,
    inputs: instance.inputs,
    stats,
  };
}

export function resolveAttackScalingBaseDamage(
  instance: AttackDamageInstance,
  stats: StatResolver,
): number {
  const context = createAttackValueContext(instance, stats);
  const owner = instance.owner;

  return instance.definition.baseDamageScalings.reduce(
    (sum, scaling) =>
      sum + stats.read(owner, scaling.stat) * resolveValue(scaling.multiplier, context),
    0,
  );
}

export function resolveAttackBaseDamageMultiplier(
  instance: AttackDamageInstance,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver,
): number {
  const context = createAttackValueContext(instance, stats);
  const expression = instance.definition.formulaModifiers?.baseDamageMultiplier;
  const intrinsic = expression === undefined ? 1 : resolveValue(expression, context);
  const contextual = multiplyContributions(contributions, "baseDamageMultiplier");

  return intrinsic * contextual;
}

export function resolveAttackBaseDamage(
  instance: AttackDamageInstance,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver,
): number {
  return (
    resolveAttackScalingBaseDamage(instance, stats) *
    resolveAttackBaseDamageMultiplier(instance, contributions, stats)
  );
}
