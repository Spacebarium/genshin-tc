import type { CharacterState, EvaluationContext, ResolvedContribution } from "@/engine/types/core";

import type { StatResolver } from "./stat-resolver";
import { resolveEffectContributions } from "./resolve-effect-contributions";
import { findEffectProvider } from "./util/effect-resolution-helpers";

export function resolveActiveContributions(
  evaluation: EvaluationContext,
  recipient: CharacterState,
  statResolver: StatResolver,
): ResolvedContribution[] {
  const resolved: ResolvedContribution[] = [];

  for (const effect of recipient.activeEffects) {
    resolved.push(
      ...resolveEffectContributions(effect, {
        instance: evaluation.instance,
        statResolver,
        effectOwner: findEffectProvider(evaluation, effect),
        recipient,
      }),
    );
  }

  return resolved;
}
