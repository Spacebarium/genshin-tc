import type { DamageResult, DirectSpecialReactionDamageInputs } from "@/engine/types/core";

export function calculateDirectSpecialReactionDamage(
  inputs: DirectSpecialReactionDamageInputs,
): DamageResult {
  const baseDamage =
    inputs.reactionCoefficient *
      inputs.baseDamage *
      (1 + inputs.reactionBaseDamageBonus) *
      (1 + inputs.emBonus + inputs.reactionBonus) +
    inputs.reactionAdditiveBaseDamage;
  const nonCrit =
    baseDamage * inputs.elevation * inputs.defenseMultiplier * inputs.resistanceMultiplier;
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
