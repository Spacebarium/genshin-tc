import type { DamageResult, DirectSpecialReactionDamageInputs } from "@/engine/types/core";

export function calculateDirectSpecialReactionDamage(
  inputs: DirectSpecialReactionDamageInputs,
): DamageResult {
  const {
    reactionCoefficient,
    baseDamage,
    emBonus,
    reactionBonus,
    reactionBaseDamageBonus,
    reactionAdditiveBaseDamage,
    elevation,
    critRate,
    critDamage,
    defenseMultiplier,
    resistanceMultiplier,
  } = inputs;

  const base =
    reactionCoefficient *
      baseDamage *
      (1 + reactionBaseDamageBonus) *
      (1 + emBonus + reactionBonus) +
    reactionAdditiveBaseDamage;
  const nonCritHit = base * elevation * defenseMultiplier * resistanceMultiplier;
  const critHit = nonCritHit * (1 + critDamage);
  const averageHit = nonCritHit * (1 + Math.min(Math.max(critRate, 0), 1) * critDamage);

  return {
    nonCritHit,
    critHit,
    averageHit,
    breakdown: [],
  };
}
