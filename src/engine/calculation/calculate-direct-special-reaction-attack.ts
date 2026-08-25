import type {
  AttackDamageInstance,
  DamageResult,
  EvaluationContext,
  ResolvedContribution,
} from "@/engine/types/core";

import { buildDirectSpecialReactionDamageInputs } from "./build-direct-special-reaction-damage-inputs";
import { calculateDirectSpecialReactionDamage } from "./calculate-direct-special-reaction-damage";
import { createStatResolver, type StatResolver } from "./stat-resolver";

export function calculateDirectSpecialReactionAttack(
  evaluation: EvaluationContext,
  instanceOrContributions: AttackDamageInstance | readonly ResolvedContribution[],
  contributionsOrStats?: readonly ResolvedContribution[] | StatResolver,
  maybeStats?: StatResolver,
): DamageResult {
  const instance = (
    Array.isArray(instanceOrContributions) ? evaluation.instance : instanceOrContributions
  ) as AttackDamageInstance;
  if (instance.type !== "attack") {
    throw new Error(`Expected attack instance, got ${instance.type}`);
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
  return calculateDirectSpecialReactionDamage(
    buildDirectSpecialReactionDamageInputs(evaluation, instance, contributions, stats),
  );
}
