import type { DamageResult, StandardDamageInputs } from "@/engine/types/core";

export function calculateStandardDamage(inputs: StandardDamageInputs): DamageResult {
  const {
    baseDamage,
    additiveBaseDamage,
    damageBonus,
    critRate,
    critDamage,
    defenseMultiplier,
    resistanceMultiplier,
    amplifyingMultiplier,
  } = inputs;

  const base = baseDamage + additiveBaseDamage;
  const nonCritHit =
    base * (1 + damageBonus) * defenseMultiplier * resistanceMultiplier * amplifyingMultiplier;
  const critHit = nonCritHit * (1 + critDamage);
  const averageHit = nonCritHit * (1 + Math.min(Math.max(critRate, 0), 1) * critDamage);

  return {
    nonCritHit,
    critHit,
    averageHit,
    breakdown: [],
  };
}
