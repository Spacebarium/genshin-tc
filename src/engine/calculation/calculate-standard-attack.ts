import type { DamageResult, EvaluationContext, ResolvedContribution } from "@/engine/types/core";

import { buildStandardDamageInputs } from "./build-standard-damage-inputs";
import { calculateStandardDamage } from "./calculate-standard-damage";

export function calculateStandardAttack(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
): DamageResult {
  const inputs = buildStandardDamageInputs(evaluation, contributions);

  return calculateStandardDamage(inputs);
}
