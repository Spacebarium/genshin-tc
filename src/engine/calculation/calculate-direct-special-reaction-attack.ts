import type { DamageResult, EvaluationContext, ResolvedContribution } from "@/engine/types/core";

import { buildDirectSpecialReactionDamageInputs } from "./build-direct-special-reaction-damage-inputs";
import { calculateDirectSpecialReactionDamage } from "./calculate-direct-special-reaction-damage";
import { createStatResolver, type StatResolver } from "./stat-resolver";

export function calculateDirectSpecialReactionAttack(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver = createStatResolver(evaluation),
): DamageResult {
  return calculateDirectSpecialReactionDamage(
    buildDirectSpecialReactionDamageInputs(evaluation, contributions, stats),
  );
}
