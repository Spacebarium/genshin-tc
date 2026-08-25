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
  const contributionResults = contributors.map((member) => {
    if (!evaluation.party.includes(member)) {
      throw new Error(`Indirect special reaction contributor must belong to the evaluation party`);
    }
    const stats = createStatResolver(evaluation, member);
    const contributions = resolveActiveContributions(evaluation, member, stats);

    return calculateIndirectSpecialReactionContribution(
      buildIndirectSpecialReactionDamageInputs(
        instance,
        member,
        evaluation.enemy,
        contributions,
        stats,
      ),
    );
  });

  return aggregateIndirectSpecialReactionDamage(contributionResults);
}
