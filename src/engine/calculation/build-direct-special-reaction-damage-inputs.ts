import type {
  AttackDamageInstance,
  CharacterState,
  CharacterStats,
  DirectSpecialReactionDamageInputs,
  EnemyState,
  ResolvedContribution,
} from "@/engine/types/core";

import { resolveSpecialReactionCoefficient } from "@/engine/calculation/util/special-reaction-helpers";
import {
  resolveAttackBaseDamage,
  resolveAttackIntrinsicAdditiveBaseDamage,
} from "@/engine/calculation/util/attack-damage-helpers";
import {
  resolveResistanceMultiplier,
  resolveSpecialDefenseMultiplier,
  sumContributions,
} from "@/engine/calculation/util/calculation-helpers";
import type { StatResolver } from "./stat-resolver";

export function buildDirectSpecialReactionDamageInputs(
  instance: AttackDamageInstance,
  party: readonly CharacterState[],
  enemy: EnemyState,
  contributions: readonly ResolvedContribution[],
  _liveStats: StatResolver,
  attackStats: CharacterStats,
): DirectSpecialReactionDamageInputs {
  const formula = instance.definition.damageFormula;

  if (formula.type !== "direct-special") {
    throw new Error(`Expected direct-special damage formula, got ${formula.type}`);
  }

  const reaction = formula.reaction;
  const em = attackStats.read("em");

  return {
    baseDamage: resolveAttackBaseDamage(instance, party, contributions, attackStats),
    reactionCoefficient: resolveSpecialReactionCoefficient(reaction, "direct", contributions),
    emBonus: (6 * em) / (em + 2000),
    reactionBonus: sumContributions(contributions, "reactionBonus"),
    reactionBaseDamageBonus: sumContributions(contributions, "specialReactionBaseDamageBonus"),
    reactionAdditiveBaseDamage:
      resolveAttackIntrinsicAdditiveBaseDamage(instance, party, attackStats) +
      sumContributions(contributions, "reactionAdditiveBaseDamage"),
    elevation: 1 + sumContributions(contributions, "elevation"),
    critRate: attackStats.read("critRate") + sumContributions(contributions, "critRate"),
    critDamage: attackStats.read("critDamage") + sumContributions(contributions, "critDamage"),
    defenseMultiplier: resolveSpecialDefenseMultiplier(enemy, contributions),
    resistanceMultiplier: resolveResistanceMultiplier(enemy, instance.element, contributions),
  };
}
