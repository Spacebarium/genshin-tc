import type { DamageResult, StandardDamageInputs } from "@/engine/types/core";

export function calculateStandardDamage(inputs: StandardDamageInputs): DamageResult {
  const baseDamage =
    inputs.motionValueBaseDamage * inputs.baseDamageMultiplier + inputs.additiveBaseDamage;

  const nonCrit =
    baseDamage *
    (1 + inputs.damageBonus) *
    inputs.defenseMultiplier *
    inputs.resistanceMultiplier *
    inputs.amplifyingMultiplier;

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
