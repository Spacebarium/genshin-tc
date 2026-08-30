import type {
  AttackDamageInstance,
  ResolvedContribution,
  ValueResolutionContext,
  StatResolver,
} from "@/engine/types/core";

import { multiplyContributions } from "@/engine/calculation/util/calculation-helpers";
import { resolveValue } from "../resolve-value";

export function createAttackValueContext(
  instance: AttackDamageInstance,
  statResolver: StatResolver,
): ValueResolutionContext {
  return {
    damageOwner: instance.owner,
    inputs: instance.inputs,
    stats: statResolver,
  };
}

export function resolveAttackScalingBaseDamage(
  instance: AttackDamageInstance,
  attackStatResolver: StatResolver,
): number {
  const context = createAttackValueContext(instance, attackStatResolver);

  return instance.definition.baseDamageScalings.reduce(
    (sum, scaling) =>
      sum +
      attackStatResolver.read(instance.owner, scaling.stat) *
        resolveValue(scaling.multiplier, context),
    0,
  );
}

export function resolveAttackBaseDamageMultiplier(
  instance: AttackDamageInstance,
  contributions: readonly ResolvedContribution[],
  attackStatResolver: StatResolver,
): number {
  const context = createAttackValueContext(instance, attackStatResolver);
  const expression = instance.definition.formulaModifiers?.baseDamageMultiplier;
  const intrinsic = expression === undefined ? 1 : resolveValue(expression, context);
  const contextual = multiplyContributions(contributions, "baseDamageMultiplier");

  return intrinsic * contextual;
}

export function resolveAttackIntrinsicAdditiveBaseDamage(
  instance: AttackDamageInstance,
  attackStatResolver: StatResolver,
): number {
  const expression = instance.definition.formulaModifiers?.additiveBaseDamage;

  return expression === undefined
    ? 0
    : resolveValue(expression, createAttackValueContext(instance, attackStatResolver));
}

export function resolveAttackBaseDamage(
  instance: AttackDamageInstance,
  contributions: readonly ResolvedContribution[],
  attackStatResolver: StatResolver,
): number {
  return (
    resolveAttackScalingBaseDamage(instance, attackStatResolver) *
    resolveAttackBaseDamageMultiplier(instance, contributions, attackStatResolver)
  );
}
