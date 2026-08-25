import type { DamageResult, EvaluationContext, ResolvedContribution } from "@/engine/types/core";

import { buildTransformativeReactionDamageInputs } from "./build-transformative-reaction-damage-inputs";
import { calculateTransformativeReactionDamage } from "./calculate-transformative-reaction-damage";
import { createStatResolver, type StatResolver } from "./stat-resolver";

export function calculateTransformativeReaction(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver = createStatResolver(evaluation),
): DamageResult {
  const inputs = buildTransformativeReactionDamageInputs(evaluation, contributions, stats);

  return calculateTransformativeReactionDamage(inputs);
}
