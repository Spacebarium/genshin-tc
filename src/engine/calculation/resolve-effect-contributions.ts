import type {
  ActiveEffect,
  CharacterState,
  Contribution,
  EffectRecipientScope,
  EvaluationContext,
  ResolvedContribution,
  ValueResolutionContext,
} from "@/engine/types/core";

import { assertNever } from "@/util/calc";
import { matchesApplicability } from "./matches-applicability";
import { matchesCondition } from "./matches-condition";
import { resolveValue } from "./resolve-value";

export type EffectContributionResolutionContext = {
  /**
   * Information about the damage currently being evaluated.
   */
  evaluation: EvaluationContext;

  /**
   * Character who owns the active effect.
   *
   * Example:
   * Bennett for Fantastic Voyage.
   */
  effectOwner: CharacterState;

  /**
   * Character receiving this effect.
   *
   * Example:
   * Xiangling standing inside Bennett's field.
   */
  recipient: CharacterState;

  /**
   * Optional lookup used by explicit
   * { type: "character", id: "..." } value subjects.
   */
  characters?: Readonly<Record<string, CharacterState>>;
};

function matchesRecipientScope(
  scope: EffectRecipientScope,
  ownerId: string,
  recipientId: string,
): boolean {
  switch (scope) {
    case "source":
      return ownerId === recipientId;

    case "all-party-members":
      return true;

    case "other-party-members":
      return ownerId !== recipientId;
  }

  return assertNever(scope);
}

/**
 * Resolves one contribution from an effect.
 *
 * This is private because callers should resolve an entire ActiveEffect,
 * rather than manually resolving individual authored contributions.
 */
function resolveContribution(
  contribution: Contribution,
  effect: ActiveEffect,
  evaluation: EvaluationContext,
  valueContext: ValueResolutionContext,
): ResolvedContribution | null {
  /**
   * First check whether this contribution is enabled by the effect's
   * authored inputs.
   *
   * Example:
   * "Only provide this bonus while enabled = true."
   */
  if (!matchesCondition(contribution.condition, effect.inputs)) {
    return null;
  }

  /**
   * Then check whether this contribution applies to the damage currently
   * being evaluated.
   *
   * Example:
   * Pyro DMG Bonus survives for a Pyro hit but not a Hydro hit.
   */
  if (!matchesApplicability(contribution.appliesTo, evaluation)) {
    return null;
  }

  /**
   * At this point the contribution definitely participates, so turn its
   * authored ValueExpression into an actual number.
   */
  const value = resolveValue(contribution.value, valueContext);

  /**
   * The complicated authored rule has now become a simple resolved
   * arithmetic contribution while retaining provenance.
   */
  return {
    target: contribution.target,
    value,
    source: {
      type: "effect",
      effectId: effect.definition.id,
      ownerId: effect.ownerId,
    },
    label: contribution.label,
  };
}

export function resolveEffectContributions(
  effect: ActiveEffect,
  context: EffectContributionResolutionContext,
): ResolvedContribution[] {
  const { evaluation, effectOwner, recipient } = context;

  /**
   * The caller gave us the concrete CharacterState corresponding to the
   * effect's ownerId. Make sure those two pieces of runtime state agree.
   */
  if (effect.ownerId !== effectOwner.id) {
    throw new Error(
      `Effect owner mismatch: expected ${effect.ownerId}, received ${effectOwner.id}`,
    );
  }

  /**
   * Recipient scope belongs to the whole effect, so check it once here
   * instead of once for every contribution contained by the effect.
   */
  if (!matchesRecipientScope(effect.definition.recipientScope, effectOwner.id, recipient.id)) {
    return [];
  }

  /**
   * Build the character environment used by ValueExpression.
   *
   * We automatically know about the three important character roles.
   * Additional characters may be supplied for explicit character subjects.
   */
  const characters: Readonly<Record<string, CharacterState>> = {
    ...context.characters,
    [effectOwner.id]: effectOwner,
    [evaluation.attacker.id]: evaluation.attacker,
    [recipient.id]: recipient,
  };

  /**
   * Every contribution in this effect shares the same value-resolution
   * environment, so build it once.
   */
  const valueContext: ValueResolutionContext = {
    effectOwner,
    attackOwner: evaluation.attacker,
    recipient,
    characters,
    inputs: effect.inputs,
  };

  const resolved: ResolvedContribution[] = [];

  /**
   * An effect may have zero or many authored contributions.
   */
  for (const contribution of effect.definition.contributions ?? []) {
    const result = resolveContribution(contribution, effect, evaluation, valueContext);

    /**
     * null means the contribution was valid, but did not participate in
     * this particular calculation.
     */
    if (result) resolved.push(result);
  }

  return resolved;
}
