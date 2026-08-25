import type {
  CharacterState,
  DamageResult,
  EvaluationContext,
} from "@/engine/types/core";

import { aggregateIndirectSpecialReactionDamage } from "./aggregate-indirect-special-reaction-damage";
import { buildIndirectSpecialReactionDamageInputs } from "./build-indirect-special-reaction-damage-inputs";
import { calculateIndirectSpecialReactionContribution } from "./calculate-indirect-special-reaction-contribution";
import { resolveActiveContributions } from "./resolve-active-contributions";
import { createStatResolver } from "./stat-resolver";

export function calculateIndirectSpecialReaction(
  evaluation: EvaluationContext,
  contributors: readonly CharacterState[],
): DamageResult {
  if (evaluation.instance.type !== "special-reaction-proc") {
    throw new Error(`Indirect special reactions require an ownerless reaction instance`);
  }
  const instance = evaluation.instance;
  const contributionResults = contributors.map((contributor) => {
    const stats = createStatResolver(evaluation, contributor);
    const contributions = resolveActiveContributions(evaluation, contributor, stats);

    return calculateIndirectSpecialReactionContribution(
      buildIndirectSpecialReactionDamageInputs(
        instance,
        contributor,
        evaluation.enemy,
        contributions,
        stats,
      ),
    );
  });

  return aggregateIndirectSpecialReactionDamage(contributionResults);
}
