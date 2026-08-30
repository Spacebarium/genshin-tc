import type {
  AttackDamageInstance,
  AttackFormulaContext,
  CharacterStats,
  CharacterState,
  ResolvedContribution,
} from "@/engine/types/core";

import { multiplyContributions } from "@/engine/calculation/util/calculation-helpers";
import { resolveAttackFormulaValue } from "../resolve-value";

export function createAttackFormulaContext(
  instance: AttackDamageInstance,
  party: readonly CharacterState[],
  stats: CharacterStats,
): AttackFormulaContext {
  const owner = instance.owner;
  return {
    attacker: owner,
    party,
    inputs: instance.inputs,
    stats,
  };
}

export function resolveAttackScalingBaseDamage(
  instance: AttackDamageInstance,
  party: readonly CharacterState[],
  attackStats: CharacterStats,
): number {
  const context = createAttackFormulaContext(instance, party, attackStats);

  return instance.definition.baseDamageScalings.reduce(
    (sum, scaling) =>
      sum + attackStats.read(scaling.stat) * resolveAttackFormulaValue(scaling.multiplier, context),
    0,
  );
}

export function resolveAttackBaseDamageMultiplier(
  instance: AttackDamageInstance,
  party: readonly CharacterState[],
  contributions: readonly ResolvedContribution[],
  attackStats: CharacterStats,
): number {
  const context = createAttackFormulaContext(instance, party, attackStats);
  const expression = instance.definition.formulaModifiers?.baseDamageMultiplier;
  const intrinsic = expression === undefined ? 1 : resolveAttackFormulaValue(expression, context);
  const contextual = multiplyContributions(contributions, "baseDamageMultiplier");

  return intrinsic * contextual;
}

export function resolveAttackIntrinsicAdditiveBaseDamage(
  instance: AttackDamageInstance,
  party: readonly CharacterState[],
  attackStats: CharacterStats,
): number {
  const expression = instance.definition.formulaModifiers?.additiveBaseDamage;

  return expression === undefined
    ? 0
    : resolveAttackFormulaValue(
        expression,
        createAttackFormulaContext(instance, party, attackStats),
      );
}

export function resolveAttackBaseDamage(
  instance: AttackDamageInstance,
  party: readonly CharacterState[],
  contributions: readonly ResolvedContribution[],
  attackStats: CharacterStats,
): number {
  return (
    resolveAttackScalingBaseDamage(instance, party, attackStats) *
    resolveAttackBaseDamageMultiplier(instance, party, contributions, attackStats)
  );
}
