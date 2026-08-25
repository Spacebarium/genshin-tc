import type {
  AttackDamageInstance,
  DamageResult,
  EnemyState,
  ResolvedContribution,
} from "@/engine/types/core";

import { buildStandardDamageInputs } from "./build-standard-damage-inputs";
import { calculateStandardDamage } from "./calculate-standard-damage";
import type { StatResolver } from "./stat-resolver";

export function calculateStandardAttack(
  instance: AttackDamageInstance,
  enemy: EnemyState,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver,
): DamageResult {
  const inputs = buildStandardDamageInputs(instance, enemy, contributions, stats);

  return calculateStandardDamage(inputs);
}
