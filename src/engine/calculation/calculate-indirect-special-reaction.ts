import type { DamageResult, SpecialReactionProcEvaluationContext } from "@/engine/types/core";

import { aggregateIndirectSpecialReactionDamage } from "./aggregate-indirect-special-reaction-damage";
import { buildIndirectSpecialReactionDamageInputs } from "./build-indirect-special-reaction-damage-inputs";
import { calculateIndirectSpecialReactionContribution } from "./calculate-indirect-special-reaction-contribution";
import { resolveActiveContributions } from "./resolve-active-contributions";
import { createStatResolver } from "./stat-resolver";

export function calculateIndirectSpecialReaction(
  evaluation: SpecialReactionProcEvaluationContext,
): DamageResult {
  const instance = evaluation.instance;
  const contributionResults = instance.contributors.map((contributor) => {
    const statResolver = createStatResolver(evaluation, contributor);
    const contributions = resolveActiveContributions(evaluation, contributor, statResolver);

    return calculateIndirectSpecialReactionContribution(
      buildIndirectSpecialReactionDamageInputs(
        instance,
        contributor,
        evaluation.enemy,
        contributions,
        statResolver,
      ),
    );
  });

  return aggregateIndirectSpecialReactionDamage(contributionResults);
}
