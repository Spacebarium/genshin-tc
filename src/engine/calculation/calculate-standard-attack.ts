import type {
  AttackDamageInstance,
  DamageResult,
  EvaluationContext,
  ResolvedContribution,
} from "@/engine/types/core";

import { buildStandardDamageInputs } from "./build-standard-damage-inputs";
import { calculateStandardDamage } from "./calculate-standard-damage";
import type { StatResolver } from "./stat-resolver";

export function calculateStandardAttack(
  evaluation: EvaluationContext,
  instance: AttackDamageInstance,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver,
): DamageResult {
  const inputs = buildStandardDamageInputs(evaluation, instance, contributions, stats);

  return calculateStandardDamage(inputs);
}
