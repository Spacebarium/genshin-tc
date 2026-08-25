import type {
  DamageResult,
  EnemyState,
  ResolvedContribution,
  TransformativeReactionDamageInstance,
} from "@/engine/types/core";

import { buildTransformativeReactionDamageInputs } from "./build-transformative-reaction-damage-inputs";
import { calculateTransformativeReactionDamage } from "./calculate-transformative-reaction-damage";
import type { StatResolver } from "./stat-resolver";

export function calculateTransformativeReaction(
  instance: TransformativeReactionDamageInstance,
  enemy: EnemyState,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver,
): DamageResult {
  const inputs = buildTransformativeReactionDamageInputs(instance, enemy, contributions, stats);

  return calculateTransformativeReactionDamage(inputs);
}
