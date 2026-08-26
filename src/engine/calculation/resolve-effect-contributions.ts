import type {
  ActiveEffect,
  CharacterState,
  EvaluationContext,
  ResolvedContribution,
  ValueResolutionContext,
} from "@/engine/types/core";

import type { StatResolver } from "./stat-resolver";
import { matchesApplicability } from "./matches-applicability";
import { matchesCondition } from "./matches-condition";
import { resolveValue } from "./resolve-value";
import {
  createContributionSource,
  getContributionResolutionKind,
  matchesRecipientScope,
} from "./util/effect-resolution-helpers";

type EffectContributionResolutionContext = {
  evaluation: EvaluationContext;
  stats: StatResolver;
  effectOwner?: CharacterState;
  recipient: CharacterState;
};

export function resolveEffectContributions(
  effect: ActiveEffect,
  context: EffectContributionResolutionContext,
): ResolvedContribution[] {
  const { effectOwner, recipient, stats } = context;

  if (!matchesRecipientScope(effect.definition.recipientScope, effectOwner, recipient)) return [];

  const valueContext: ValueResolutionContext = {
    effectOwner,
    damageOwner: recipient,
    party: context.evaluation.party,
    inputs: effect.inputs,
    stats,
  };

  const resolved: ResolvedContribution[] = [];
  for (const contribution of effect.definition.contributions ?? []) {
    if (getContributionResolutionKind(contribution) !== "contextual") continue;
    if (!matchesCondition(contribution.condition, effect.inputs)) continue;
    if (!matchesApplicability(contribution.appliesTo, context.evaluation)) continue;

    resolved.push({
      target: contribution.target,
      value: resolveValue(contribution.value, valueContext),
      source: createContributionSource(effect, effectOwner),
      label: contribution.label,
    });
  }
  return resolved;
}
