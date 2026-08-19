import type {
  IndirectSpecialReactionContributionResult,
  IndirectSpecialReactionDamageInputs,
} from "@/engine/types/core";

export function calculateIndirectSpecialReactionContribution(
  inputs: IndirectSpecialReactionDamageInputs,
): IndirectSpecialReactionContributionResult {
  const baseDamage =
    inputs.reactionCoefficient *
      inputs.levelMultiplier *
      (1 + inputs.reactionBaseDamageBonus) *
      (1 + inputs.emBonus + inputs.reactionBonus) +
    inputs.reactionAdditiveBaseDamage;

  const nonCrit =
    baseDamage * inputs.elevation * inputs.defenseMultiplier * inputs.resistanceMultiplier;

  const crit = nonCrit * (1 + inputs.critDamage);

  const critRate = Math.min(Math.max(inputs.critRate, 0), 1);

  return {
    nonCrit,
    crit,
    critRate,
  };
}
