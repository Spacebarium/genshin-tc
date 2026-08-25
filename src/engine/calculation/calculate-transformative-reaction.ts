import type {
  DamageResult,
  EvaluationContext,
  ResolvedContribution,
  TransformativeReactionDamageInstance,
} from "@/engine/types/core";

import { buildTransformativeReactionDamageInputs } from "./build-transformative-reaction-damage-inputs";
import { calculateTransformativeReactionDamage } from "./calculate-transformative-reaction-damage";
import { createStatResolver, type StatResolver } from "./stat-resolver";

export function calculateTransformativeReaction(
  evaluation: EvaluationContext,
  instanceOrContributions: TransformativeReactionDamageInstance | readonly ResolvedContribution[],
  contributionsOrStats?: readonly ResolvedContribution[] | StatResolver,
  maybeStats?: StatResolver,
): DamageResult {
  const instance = (
    Array.isArray(instanceOrContributions) ? evaluation.instance : instanceOrContributions
  ) as TransformativeReactionDamageInstance;
  if (instance.type !== "transformative-reaction") {
    throw new Error(`Expected transformative reaction damage context`);
  }
  const contributions = Array.isArray(instanceOrContributions)
    ? instanceOrContributions
    : (contributionsOrStats as readonly ResolvedContribution[]);
  const stats =
    maybeStats ??
    (!Array.isArray(instanceOrContributions) && !Array.isArray(contributionsOrStats)
      ? (contributionsOrStats as StatResolver)
      : undefined) ??
    createStatResolver(evaluation, instance.owner);
  const inputs = buildTransformativeReactionDamageInputs(evaluation, instance, contributions, stats);

  return calculateTransformativeReactionDamage(inputs);
}
