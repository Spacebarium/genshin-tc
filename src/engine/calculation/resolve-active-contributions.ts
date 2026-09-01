import type { CharacterState, EvaluationContext, ResolvedContribution } from "@/engine/types/core";

import type { StatResolver } from "./stat-resolver";
import { resolveEffectContributions } from "./resolve-effect-contributions";

export function resolveActiveContributions(
  evaluation: EvaluationContext,
  recipient: CharacterState,
  statResolver: StatResolver,
): ResolvedContribution[] {
  const resolved: ResolvedContribution[] = [];

  for (const effect of recipient.activeEffects) {
    resolved.push(
      ...resolveEffectContributions(effect, {
        evaluation,
        statResolver,
        effectOwner: effect.provider,
        recipient,
      }),
    );
  }

  for (const effect of evaluation.teamEffects) {
    resolved.push(
      ...resolveEffectContributions(effect, {
        evaluation,
        statResolver,
        effectOwner: effect.provider,
        recipient,
      }),
    );
  }

  return resolved;
}
