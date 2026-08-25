import type {
  DamageResult,
  EvaluationContext,
  ResolvedContribution,
  TransformativeReactionDamageInstance,
} from "@/engine/types/core";

import { buildTransformativeReactionDamageInputs } from "./build-transformative-reaction-damage-inputs";
import { calculateTransformativeReactionDamage } from "./calculate-transformative-reaction-damage";
import type { StatResolver } from "./stat-resolver";

export function calculateTransformativeReaction(
  evaluation: EvaluationContext,
  instance: TransformativeReactionDamageInstance,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver,
): DamageResult {
  const inputs = buildTransformativeReactionDamageInputs(evaluation, instance, contributions, stats);

  return calculateTransformativeReactionDamage(inputs);
}
