import type {
  AttackDamageInstance,
  DamageResult,
  EvaluationContext,
  ResolvedContribution,
} from "@/engine/types/core";

import { buildStandardDamageInputs } from "./build-standard-damage-inputs";
import { calculateStandardDamage } from "./calculate-standard-damage";
import { createStatResolver, type StatResolver } from "./stat-resolver";

export function calculateStandardAttack(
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
  const inputs = buildStandardDamageInputs(evaluation, instance, contributions, stats);

  return calculateStandardDamage(inputs);
}
