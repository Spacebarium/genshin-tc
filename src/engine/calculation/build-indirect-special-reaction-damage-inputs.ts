import type {
  CharacterState,
  EnemyState,
  IndirectSpecialReactionDamageInputs,
  ResolvedContribution,
  SpecialReactionProcDamageInstance,
} from "@/engine/types/core";

import {
  resolveResistanceMultiplier,
  resolveSpecialDefenseMultiplier,
  sumContributions,
} from "@/engine/calculation/util/calculation-helpers";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import type { StatResolver } from "./stat-resolver";
import { resolveSpecialReactionCoefficient } from "./util/special-reaction-helpers";

export function buildIndirectSpecialReactionDamageInputs(
  instance: SpecialReactionProcDamageInstance,
  contributor: CharacterState,
  enemy: EnemyState,
  contributions: readonly ResolvedContribution[],
  statResolver: StatResolver,
): IndirectSpecialReactionDamageInputs {
  const em = statResolver.read(contributor, "em");

  return {
    levelMultiplier: getReactionLevelMultiplier(contributor.level),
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
    critRate:
      statResolver.read(contributor, "critRate") + sumContributions(contributions, "critRate"),
    critDamage:
      statResolver.read(contributor, "critDamage") + sumContributions(contributions, "critDamage"),
    defenseMultiplier: resolveSpecialDefenseMultiplier(enemy, contributions),
    resistanceMultiplier: resolveResistanceMultiplier(enemy, instance.element, contributions),
  };
}
