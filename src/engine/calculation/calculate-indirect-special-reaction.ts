import type { DamageResult, EvaluationContext, ResolvedContribution } from "@/engine/types/core";

import { aggregateIndirectSpecialReactionDamage } from "./aggregate-indirect-special-reaction-damage";
import { buildIndirectSpecialReactionDamageInputs } from "./build-indirect-special-reaction-damage-inputs";
import { calculateIndirectSpecialReactionContribution } from "./calculate-indirect-special-reaction-contribution";

export type IndirectSpecialReactionContributor = {
  evaluation: EvaluationContext;
  contributions: readonly ResolvedContribution[];
};

export function calculateIndirectSpecialReaction(
  contributors: readonly IndirectSpecialReactionContributor[],
): DamageResult {
  const contributionResults = contributors.map(({ evaluation, contributions }) =>
    calculateIndirectSpecialReactionContribution(
      buildIndirectSpecialReactionDamageInputs(evaluation, contributions),
    ),
  );

  return aggregateIndirectSpecialReactionDamage(contributionResults);
}
