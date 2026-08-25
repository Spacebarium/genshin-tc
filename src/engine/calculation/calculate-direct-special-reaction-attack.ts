import type {
  AttackDamageInstance,
  DamageResult,
  EnemyState,
  ResolvedContribution,
} from "@/engine/types/core";

import { buildDirectSpecialReactionDamageInputs } from "./build-direct-special-reaction-damage-inputs";
import { calculateDirectSpecialReactionDamage } from "./calculate-direct-special-reaction-damage";
import type { StatResolver } from "./stat-resolver";

export function calculateDirectSpecialReactionAttack(
  instance: AttackDamageInstance,
  enemy: EnemyState,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver,
): DamageResult {
  return calculateDirectSpecialReactionDamage(
    buildDirectSpecialReactionDamageInputs(instance, enemy, contributions, stats),
  );
}
