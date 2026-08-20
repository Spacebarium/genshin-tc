import type {
  AttackDamageInstance,
  CharacterState,
  ResolvedContribution,
  ValueResolutionContext,
} from "@/engine/types/core";

import { multiplyContributions } from "@/engine/calculation/util/calculation-helpers";
import { readCharacterStat } from "../read-character-stat";
import { resolveValue } from "../resolve-value";

export function createAttackValueContext(
  attacker: CharacterState,
  instance: AttackDamageInstance,
): ValueResolutionContext {
  return {
    attackOwner: attacker,
    recipient: attacker,
    inputs: instance.inputs,
  };
}

export function resolveAttackScalingBaseDamage(
  attacker: CharacterState,
  instance: AttackDamageInstance,
): number {
  const context = createAttackValueContext(attacker, instance);

  return instance.definition.baseDamageScalings.reduce(
    (sum, scaling) =>
      sum +
      readCharacterStat(attacker.calculation, scaling.stat) *
        resolveValue(scaling.multiplier, context),
    0,
  );
}

export function resolveAttackBaseDamageMultiplier(
  attacker: CharacterState,
  instance: AttackDamageInstance,
  contributions: readonly ResolvedContribution[],
): number {
  const context = createAttackValueContext(attacker, instance);
  const expression = instance.definition.formulaModifiers?.baseDamageMultiplier;
  const intrinsic = expression === undefined ? 1 : resolveValue(expression, context);
  const contextual = multiplyContributions(contributions, "base-damage-multiplier");

  return intrinsic * contextual;
}

export function resolveAttackBaseDamage(
  attacker: CharacterState,
  instance: AttackDamageInstance,
  contributions: readonly ResolvedContribution[],
): number {
  return (
    resolveAttackScalingBaseDamage(attacker, instance) *
    resolveAttackBaseDamageMultiplier(attacker, instance, contributions)
  );
}
