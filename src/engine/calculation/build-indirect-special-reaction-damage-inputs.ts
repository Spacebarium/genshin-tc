import type {
  EvaluationContext,
  IndirectSpecialReactionDamageInputs,
  PartyMemberState,
  ResolvedContribution,
} from "@/engine/types/core";

import {
  resolveResistanceMultiplier,
  resolveSpecialDefenseMultiplier,
  sumContributions,
} from "@/engine/calculation/util/calculation-helpers";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import { createStatResolver, type StatResolver } from "./stat-resolver";
import { resolveSpecialReactionCoefficient } from "./util/special-reaction-helpers";

export function buildIndirectSpecialReactionDamageInputs(
  evaluation: EvaluationContext,
  memberOrContributions: PartyMemberState | readonly ResolvedContribution[],
  contributionsOrStats?: readonly ResolvedContribution[] | StatResolver,
  maybeStats?: StatResolver,
): IndirectSpecialReactionDamageInputs {
  const { enemy, instance } = evaluation;

  if (instance.type !== "special-reaction-proc") {
    throw new Error(`Expected indirect special reaction damage instance`);
  }

  const member = (
    Array.isArray(memberOrContributions) ? evaluation.party[0] : memberOrContributions
  ) as PartyMemberState;
  const contributions = Array.isArray(memberOrContributions)
    ? memberOrContributions
    : (contributionsOrStats as readonly ResolvedContribution[]);
  const stats =
    maybeStats ??
    (!Array.isArray(memberOrContributions) && !Array.isArray(contributionsOrStats)
      ? (contributionsOrStats as StatResolver)
      : undefined) ??
    createStatResolver(evaluation, member);
  const em = stats.read(member, "em");

  return {
    levelMultiplier: getReactionLevelMultiplier(member.character.character.level),
    reactionCoefficient: resolveSpecialReactionCoefficient(
      instance.reaction,
      "indirect",
      contributions,
    ),
    emBonus: (6 * em) / (em + 2000),
    reactionBonus: sumContributions(contributions, "reactionBonus"),
    reactionBaseDamageBonus: sumContributions(contributions, "specialReactionBaseDamageBonus"),
    reactionAdditiveBaseDamage: sumContributions(contributions, "reactionAdditiveBaseDamage"),
    elevation: 1 + sumContributions(contributions, "elevation"),
    critRate: stats.read(member, "critRate") + sumContributions(contributions, "critRate"),
    critDamage: stats.read(member, "critDamage") + sumContributions(contributions, "critDamage"),
    defenseMultiplier: resolveSpecialDefenseMultiplier(enemy, contributions),
    resistanceMultiplier: resolveResistanceMultiplier(enemy, instance.element, contributions),
  };
}
