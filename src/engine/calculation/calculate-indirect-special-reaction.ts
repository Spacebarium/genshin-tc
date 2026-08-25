import type {
  DamageResult,
  EvaluationContext,
  PartyMemberState,
  ResolvedContribution,
} from "@/engine/types/core";

import { aggregateIndirectSpecialReactionDamage } from "./aggregate-indirect-special-reaction-damage";
import { buildIndirectSpecialReactionDamageInputs } from "./build-indirect-special-reaction-damage-inputs";
import { calculateIndirectSpecialReactionContribution } from "./calculate-indirect-special-reaction-contribution";
import { createStatResolver } from "./stat-resolver";

export type IndirectSpecialReactionContributor = {
  member: PartyMemberState;
  contributions: readonly ResolvedContribution[];
};

export function calculateIndirectSpecialReaction(
  evaluation: EvaluationContext,
  contributors: readonly IndirectSpecialReactionContributor[],
): DamageResult {
  if ("damage" in evaluation.instance) {
    throw new Error(`Indirect special reactions require an ownerless reaction instance`);
  }
  const contributionResults = contributors.map(({ member, contributions }) => {
    if (!evaluation.party.includes(member)) {
      throw new Error(`Indirect special reaction contributor must belong to the evaluation party`);
    }
    const stats = createStatResolver(evaluation, member);

    return calculateIndirectSpecialReactionContribution(
      buildIndirectSpecialReactionDamageInputs(evaluation, contributions, member, stats),
    );
  });

  return aggregateIndirectSpecialReactionDamage(contributionResults);
}
