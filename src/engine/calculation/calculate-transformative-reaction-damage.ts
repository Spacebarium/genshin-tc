import type { DamageResult, TransformativeReactionDamageInputs } from "@/engine/types/core";

export function calculateTransformativeReactionDamage(
  inputs: TransformativeReactionDamageInputs,
): DamageResult {
  const {
    reactionCoefficient,
    levelMultiplier,
    emBonus,
    reactionBonus,
    reactionAdditiveBaseDamage,
    critRate,
    critDamage,
    defenseMultiplier,
    resistanceMultiplier,
  } = inputs;

  const base =
    reactionCoefficient * levelMultiplier * (1 + emBonus + reactionBonus) +
    reactionAdditiveBaseDamage;
  const nonCritHit = base * defenseMultiplier * resistanceMultiplier;
  const critHit = nonCritHit * (1 + critDamage);
  const averageHit = nonCritHit * (1 + Math.min(Math.max(critRate, 0), 1) * critDamage);

  return {
    nonCritHit,
    critHit,
    averageHit,
    breakdown: [],
  };
}
