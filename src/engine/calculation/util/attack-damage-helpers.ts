import type {
  AttackDamageInstance,
  CharacterState,
  ResolvedContribution,
  ValueResolutionContext,
} from "@/engine/types/core";

import { multiplyContributions } from "@/engine/calculation/util/calculation-helpers";
import { resolveValue } from "../resolve-value";
import type { StatResolver } from "../stat-resolver";

export function createAttackValueContext(
  instance: AttackDamageInstance,
  party: readonly CharacterState[],
  stats: StatResolver,
): ValueResolutionContext {
  const owner = instance.owner;
  return {
    damageOwner: owner,
    party,
    inputs: instance.inputs,
    stats,
  };
}

export function resolveAttackScalingBaseDamage(
  instance: AttackDamageInstance,
  party: readonly CharacterState[],
  stats: StatResolver,
): number {
  const context = createAttackValueContext(instance, party, stats);
  const owner = instance.owner;

  return instance.definition.baseDamageScalings.reduce(
    (sum, scaling) =>
      sum + stats.read(owner, scaling.stat) * resolveValue(scaling.multiplier, context),
    0,
  );
}

export function resolveAttackBaseDamageMultiplier(
  instance: AttackDamageInstance,
  party: readonly CharacterState[],
  contributions: readonly ResolvedContribution[],
  stats: StatResolver,
): number {
  const context = createAttackValueContext(instance, party, stats);
  const expression = instance.definition.formulaModifiers?.baseDamageMultiplier;
  const intrinsic = expression === undefined ? 1 : resolveValue(expression, context);
  const contextual = multiplyContributions(contributions, "baseDamageMultiplier");

  return intrinsic * contextual;
}

export function resolveAttackIntrinsicAdditiveBaseDamage(
  instance: AttackDamageInstance,
  party: readonly CharacterState[],
  stats: StatResolver,
): number {
  const expression = instance.definition.formulaModifiers?.additiveBaseDamage;

  return expression === undefined
    ? 0
    : resolveValue(expression, createAttackValueContext(instance, party, stats));
}

export function resolveAttackBaseDamage(
  instance: AttackDamageInstance,
  party: readonly CharacterState[],
  contributions: readonly ResolvedContribution[],
  stats: StatResolver,
): number {
  return (
    resolveAttackScalingBaseDamage(instance, party, stats) *
    resolveAttackBaseDamageMultiplier(instance, party, contributions, stats)
  );
}
