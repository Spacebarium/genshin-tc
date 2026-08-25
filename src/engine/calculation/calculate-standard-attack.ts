import type { DamageResult, EvaluationContext, ResolvedContribution } from "@/engine/types/core";

import { buildStandardDamageInputs } from "./build-standard-damage-inputs";
import { calculateStandardDamage } from "./calculate-standard-damage";
import { createStatResolver, type StatResolver } from "./stat-resolver";

export function calculateStandardAttack(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver = createStatResolver(evaluation),
): DamageResult {
  const inputs = buildStandardDamageInputs(evaluation, contributions, stats);

  return calculateStandardDamage(inputs);
}
