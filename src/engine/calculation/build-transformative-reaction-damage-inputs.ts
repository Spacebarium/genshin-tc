import type {
  EnemyState,
  ResolvedContribution,
  TransformativeReaction,
  TransformativeReactionDamageInstance,
  TransformativeReactionDamageInputs,
} from "@/engine/types/core";

import {
  resolveResistanceMultiplier,
  resolveSpecialDefenseMultiplier,
  sumContributions,
} from "@/engine/calculation/util/calculation-helpers";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import type { StatResolver } from "./stat-resolver";
import { statsForCharacter } from "./stat-resolver";

const REACTION_COEFFICIENTS: Readonly<Record<TransformativeReaction, number>> = {
  burning: 0.25,
  swirl: 0.6,
  superconduct: 1.5,
  "electro-charged": 2,
  bloom: 2,
  overloaded: 2.75,
  burgeon: 3,
  hyperbloom: 3,
  shatter: 3,
};

export function buildTransformativeReactionDamageInputs(
  instance: TransformativeReactionDamageInstance,
  enemy: EnemyState,
  contributions: readonly ResolvedContribution[],
  stats: StatResolver,
): TransformativeReactionDamageInputs {
  const attacker = instance.owner;
  const attackerStats = statsForCharacter(stats, attacker);
  const em = attackerStats.read("em");

  return {
    levelMultiplier: getReactionLevelMultiplier(attacker.level),
    reactionCoefficient: REACTION_COEFFICIENTS[instance.reaction],
    emBonus: (16 * em) / (em + 2000),
    reactionBonus: sumContributions(contributions, "reactionBonus"),
    reactionAdditiveBaseDamage: sumContributions(contributions, "reactionAdditiveBaseDamage"),
    critRate: sumContributions(contributions, "critRate"),
    critDamage: sumContributions(contributions, "critDamage"),
    defenseMultiplier: resolveSpecialDefenseMultiplier(enemy, contributions),
    resistanceMultiplier: resolveResistanceMultiplier(enemy, instance.element, contributions),
  };
}
