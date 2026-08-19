import type { DamageResult, EvaluationContext, ResolvedContribution } from "@/engine/types/core";

import { buildTransformativeReactionDamageInputs } from "./build-transformative-reaction-damage-inputs";
import { calculateTransformativeReactionDamage } from "./calculate-transformative-reaction-damage";

export function calculateTransformativeReaction(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
): DamageResult {
  const inputs = buildTransformativeReactionDamageInputs(evaluation, contributions);

  return calculateTransformativeReactionDamage(inputs);
}
