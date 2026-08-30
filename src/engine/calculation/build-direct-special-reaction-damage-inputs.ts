import type {
  AttackDamageInstance,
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
  enemy: EnemyState,
  contributions: readonly ResolvedContribution[],
  attackStatResolver: StatResolver,
): DirectSpecialReactionDamageInputs {
  const formula = instance.definition.damageFormula;

  if (formula.type !== "direct-special") {
    throw new Error(`Expected direct-special damage formula, got ${formula.type}`);
  }

  const reaction = formula.reaction;
  const attacker = instance.owner;
  const em = attackStatResolver.read(attacker, "em");

  return {
    baseDamage: resolveAttackBaseDamage(instance, contributions, attackStatResolver),
    reactionCoefficient: resolveSpecialReactionCoefficient(reaction, "direct", contributions),
    emBonus: (6 * em) / (em + 2000),
    reactionBonus: sumContributions(contributions, "reactionBonus"),
    reactionBaseDamageBonus: sumContributions(contributions, "specialReactionBaseDamageBonus"),
    reactionAdditiveBaseDamage:
      resolveAttackIntrinsicAdditiveBaseDamage(instance, attackStatResolver) +
      sumContributions(contributions, "reactionAdditiveBaseDamage"),
    elevation: 1 + sumContributions(contributions, "elevation"),
    critRate:
      attackStatResolver.read(attacker, "critRate") + sumContributions(contributions, "critRate"),
    critDamage:
      attackStatResolver.read(attacker, "critDamage") +
      sumContributions(contributions, "critDamage"),
    defenseMultiplier: resolveSpecialDefenseMultiplier(enemy, contributions),
    resistanceMultiplier: resolveResistanceMultiplier(enemy, instance.element, contributions),
  };
}
