import type { DamageResult, TransformativeReactionDamageInputs } from "@/engine/types/core";

export function calculateTransformativeReactionDamage(
  inputs: TransformativeReactionDamageInputs,
): DamageResult {
  const baseDamage =
    inputs.reactionCoefficient *
      inputs.levelMultiplier *
      (1 + inputs.emBonus + inputs.reactionBonus) +
    inputs.reactionAdditiveBaseDamage;

  const nonCrit = baseDamage * inputs.defenseMultiplier * inputs.resistanceMultiplier;

  const crit = nonCrit * (1 + inputs.critDamage);
  const critRate = Math.min(Math.max(inputs.critRate, 0), 1);
  const average = nonCrit * (1 + critRate * inputs.critDamage);

  return {
    nonCrit,
    crit,
    average,
    breakdown: [],
  };
}
