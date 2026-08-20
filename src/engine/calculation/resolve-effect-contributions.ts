import type {
  ActiveEffect,
  CharacterState,
  Contribution,
  ContributionSource,
  EffectDefinition,
  EvaluationContext,
  ResolvedContribution,
  ValueResolutionContext,
} from "@/engine/types/core";

import { assertNever } from "@/engine/calculation/util/resolver-helpers";
import { matchesApplicability } from "./matches-applicability";
import { matchesCondition } from "./matches-condition";
import { resolveValue } from "./resolve-value";

export type EffectContributionResolutionContext = {
  evaluation: EvaluationContext;

  /**
   * Character that owns this effect, if the effect is character-owned.
   *
   * Examples:
   * - Bennett Burst -> Bennett
   * - Neuvillette A1 -> Neuvillette
   *
   * Environmental effects such as Polestar Field do not have one.
   */
  effectOwner?: CharacterState;

  /**
   * Character currently being considered as the recipient of the effect.
   */
  recipient: CharacterState;

  /**
   * Character lookup used by explicit CharacterSubject references.
   */
  characters?: Readonly<Record<string, CharacterState>>;
};

function matchesRecipientScope(
  scope: EffectDefinition["recipientScope"],
  ownerId: string | undefined,
  recipientId: string,
): boolean {
  switch (scope) {
    case "source": {
      if (ownerId === undefined) {
        throw new Error(`"source" recipient scope requires a character-owned effect`);
      }
      return ownerId === recipientId;
    }

    case "other-party-members": {
      if (ownerId === undefined) {
        throw new Error(`"other-party-members" recipient scope requires a character-owned effect`);
      }
      return ownerId !== recipientId;
    }

    case "all-party-members":
      return true;
  }

  return assertNever(scope);
}

function createContributionSource(
  effect: ActiveEffect,
  effectOwner: CharacterState | undefined,
): ContributionSource {
  if (effectOwner) {
    return {
      type: "effect",
      effectId: effect.definition.id,
      ownerId: effectOwner.id,
    };
  }

  return {
    type: "effect",
    effectId: effect.definition.id,
  };
}

function resolveContribution(
  contribution: Contribution,
  effect: ActiveEffect,
  source: ContributionSource,
  evaluation: EvaluationContext,
  valueContext: ValueResolutionContext,
): ResolvedContribution | null {
  if (!matchesCondition(contribution.condition, effect.inputs)) return null;
  if (!matchesApplicability(contribution.appliesTo, evaluation)) return null;

  return {
    target: contribution.target,
    value: resolveValue(contribution.value, valueContext),
    source,
    label: contribution.label,
  };
}

export function resolveEffectContributions(
  effect: ActiveEffect,
  context: EffectContributionResolutionContext,
): ResolvedContribution[] {
  const { evaluation, effectOwner, recipient } = context;

  if (!matchesRecipientScope(effect.definition.recipientScope, effectOwner?.id, recipient.id)) {
    return [];
  }

  const characters: Record<string, CharacterState> = {
    ...context.characters,
    [evaluation.attacker.id]: evaluation.attacker,
    [recipient.id]: recipient,
  };

  if (effectOwner) {
    characters[effectOwner.id] = effectOwner;
  }

  const valueContext: ValueResolutionContext = {
    effectOwner,
    attackOwner: evaluation.attacker,
    recipient,
    inputs: effect.inputs,
  };

  const source = createContributionSource(effect, effectOwner);
  const resolved: ResolvedContribution[] = [];

  for (const contribution of effect.definition.contributions ?? []) {
    const result = resolveContribution(contribution, effect, source, evaluation, valueContext);
    if (result) resolved.push(result);
  }

  return resolved;
}
