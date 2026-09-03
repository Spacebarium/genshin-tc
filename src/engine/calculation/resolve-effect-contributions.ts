import type {
  Effect,
  CharacterState,
  DamageInstance,
  ResolvedContribution,
  ValueResolutionContext,
} from "@/engine/types/core";

import type { StatResolver } from "./stat-resolver";
import { matchesApplicability } from "./matches-applicability";
import { matchesCondition } from "./matches-condition";
import { resolveValue } from "./resolve-value";
import { getContributionResolutionKind } from "./util/effect-resolution-helpers";
import { meetsConstellationRequirement } from "./meets-constellation-requirement";

type EffectContributionResolutionContext = {
  instance: DamageInstance;
  statResolver: StatResolver;
  effectOwner?: CharacterState;
  recipient: CharacterState;
};

export function resolveEffectContributions(
  effect: Effect,
  context: EffectContributionResolutionContext,
): ResolvedContribution[] {
  const { effectOwner, recipient, statResolver } = context;

  const valueContext: ValueResolutionContext = {
    effectOwner,
    damageOwner: recipient,
    inputs: effect.inputs,
    stats: statResolver,
  };

  if (!meetsConstellationRequirement(effect.definition.minConstellation, effectOwner)) return [];

  const resolved: ResolvedContribution[] = [];
  for (const contribution of effect.definition.contributions ?? []) {
    if (!meetsConstellationRequirement(contribution.minConstellation, effectOwner)) continue;
    if (getContributionResolutionKind(contribution) !== "contextual") continue;
    if (!matchesCondition(contribution.condition, effect.inputs)) continue;
    if (!matchesApplicability(contribution.appliesTo, context.instance)) continue;

    resolved.push({
      target: contribution.target,
      value: resolveValue(contribution.value, valueContext),
      label: contribution.label,
    });
  }
  return resolved;
}
