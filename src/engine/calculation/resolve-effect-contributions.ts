import type {
  ActiveEffect,
  Contribution,
  EvaluationContext,
  PartyMemberState,
  ResolvedContribution,
  ValueResolutionContext,
} from "@/engine/types/core";

import { createStatResolver, type StatResolver } from "./stat-resolver";
import { matchesApplicability } from "./matches-applicability";
import { matchesCondition } from "./matches-condition";
import { resolveValue } from "./resolve-value";
import {
  createContributionSource,
  getContributionResolutionKind,
  matchesRecipientScope,
} from "./util/effect-resolution-helpers";

export type EffectContributionResolutionContext = {
  evaluation: EvaluationContext;
  stats?: StatResolver;
  effectOwner?: PartyMemberState;
  recipient: PartyMemberState;
};

function resolveContribution(
  contribution: Contribution,
  effect: ActiveEffect,
  context: EffectContributionResolutionContext,
  valueContext: ValueResolutionContext,
): ResolvedContribution | null {
  if (getContributionResolutionKind(contribution) !== "contextual") return null;
  if (!matchesCondition(contribution.condition, effect.inputs)) return null;
  if (!matchesApplicability(contribution.appliesTo, context.evaluation)) return null;

  return {
    target: contribution.target,
    value: resolveValue(contribution.value, valueContext),
    source: createContributionSource(effect, context.effectOwner),
    label: contribution.label,
  };
}

export function resolveEffectContributions(
  effect: ActiveEffect,
  context: EffectContributionResolutionContext,
): ResolvedContribution[] {
  const { evaluation, effectOwner, recipient } = context;
  const stats = context.stats ?? createStatResolver(evaluation, recipient);

  if (!matchesRecipientScope(effect.definition.recipientScope, effectOwner, recipient)) return [];

  const valueContext: ValueResolutionContext = {
    effectOwner,
    damageOwner: recipient,
    recipient,
    inputs: effect.inputs,
    stats,
  };

  const resolved: ResolvedContribution[] = [];
  for (const contribution of effect.definition.contributions ?? []) {
    const result = resolveContribution(contribution, effect, context, valueContext);
    if (result) resolved.push(result);
  }
  return resolved;
}
