import type {
  AttackDamageInstance,
  DamageResult,
  EvaluationContext,
  ResolvedContribution,
} from "@/engine/types/core";

import { buildDirectSpecialReactionDamageInputs } from "./build-direct-special-reaction-damage-inputs";
import { calculateDirectSpecialReactionDamage } from "./calculate-direct-special-reaction-damage";
import type { StatResolver } from "./stat-resolver";

export function calculateDirectSpecialReactionAttack(
  evaluation: EvaluationContext,
  instance: AttackDamageInstance,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver,
): DamageResult {
  return calculateDirectSpecialReactionDamage(
    buildDirectSpecialReactionDamageInputs(evaluation, instance, contributions, stats),
  );
}
