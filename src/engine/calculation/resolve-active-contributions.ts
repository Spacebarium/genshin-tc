import type { CharacterState, EvaluationContext, ResolvedContribution } from "@/engine/types/core";

import type { StatResolver } from "./stat-resolver";
import { resolveEffectContributions } from "./resolve-effect-contributions";

export function resolveActiveContributions(
  evaluation: EvaluationContext,
  recipient: CharacterState,
  statResolver: StatResolver,
): ResolvedContribution[] {
  const resolved: ResolvedContribution[] = [];

  for (const member of evaluation.party) {
    for (const effect of member.activeEffects) {
      resolved.push(
        ...resolveEffectContributions(effect, {
          evaluation,
          statResolver,
          effectOwner: member,
          recipient,
        }),
      );
    }
  }

  for (const effect of evaluation.teamEffects) {
    resolved.push(...resolveEffectContributions(effect, { evaluation, statResolver, recipient }));
  }

  return resolved;
}
