import type { DamageElement } from "@/engine/constants/elements";
import type {
  AttackDamageInstance,
  CharacterState,
  EnemyState,
  ResolvedContribution,
  StandardDamageInputs,
} from "@/engine/types/core";

import {
  resolveAttackBaseDamage,
  resolveAttackIntrinsicAdditiveBaseDamage,
} from "@/engine/calculation/util/attack-damage-helpers";
import {
  resolveResistanceMultiplier,
  sumContributions,
} from "@/engine/calculation/util/calculation-helpers";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import { getElementDamageBonusProperty } from "./character-properties";
import type { StatResolver } from "./stat-resolver";

function resolveAdditiveBaseDamage(
  instance: AttackDamageInstance,
  contributions: readonly ResolvedContribution[],
  attackStatResolver: StatResolver,
): number {
  const intrinsic = resolveAttackIntrinsicAdditiveBaseDamage(instance, attackStatResolver);
  const contextual = sumContributions(contributions, "additiveBaseDamage");

  return intrinsic + contextual;
}

function resolveDamageBonus(
  attacker: CharacterState,
  element: DamageElement,
  contributions: readonly ResolvedContribution[],
  attackStatResolver: StatResolver,
): number {
  return (
    attackStatResolver.read(attacker, "commonDamageBonus") +
    attackStatResolver.read(attacker, getElementDamageBonusProperty(element)) +
    sumContributions(contributions, "damageBonus")
  );
}

function resolveDefenseMultiplier(
  attackerLevel: number,
  enemyLevel: number,
  contributions: readonly ResolvedContribution[],
): number {
  const defenseReduction = sumContributions(contributions, "defenseReduction");
  const defenseIgnore = sumContributions(contributions, "defenseIgnore");
  const attackerTerm = attackerLevel + 100;
  const enemyTerm = (enemyLevel + 100) * (1 - defenseReduction) * (1 - defenseIgnore);

  return attackerTerm / (attackerTerm + enemyTerm);
}

function resolveAmplifyingReactionMultiplier(
  reaction: "vaporize" | "melt",
  element: DamageElement,
  em: number,
  reactionBonus: number,
): number {
  let reactionCoefficient: number;

  switch (reaction) {
    case "vaporize":
      if (element === "hydro") {
        reactionCoefficient = 2;
      } else if (element === "pyro") {
        reactionCoefficient = 1.5;
      } else {
        throw new Error(`Vaporize cannot deal ${element} damage`);
      }
      break;

    case "melt":
      if (element === "pyro") {
        reactionCoefficient = 2;
      } else if (element === "cryo") {
        reactionCoefficient = 1.5;
      } else {
        throw new Error(`Melt cannot deal ${element} damage`);
      }
      break;
  }

  const emBonus = (2.78 * em) / (em + 1400);

  return reactionCoefficient * (1 + emBonus + reactionBonus);
}

function resolveCatalyzeAdditiveBaseDamage(
  reaction: "aggravate" | "spread",
  element: DamageElement,
  attackerLevel: number,
  em: number,
  reactionBonus: number,
): number {
  let reactionCoefficient: number;

  switch (reaction) {
    case "aggravate":
      if (element !== "electro") {
        throw new Error(`Aggravate cannot deal ${element} damage`);
      }
      reactionCoefficient = 1.15;
      break;

    case "spread":
      if (element !== "dendro") {
        throw new Error(`Spread cannot deal ${element} damage`);
      }
      reactionCoefficient = 1.25;
      break;
  }

  const emBonus = (5 * em) / (em + 1200);

  return (
    reactionCoefficient * getReactionLevelMultiplier(attackerLevel) * (1 + emBonus + reactionBonus)
  );
}

function resolveHitReactionModifiers(
  attacker: CharacterState,
  instance: AttackDamageInstance,
  contributions: readonly ResolvedContribution[],
  liveStatResolver: StatResolver,
  attackStatResolver: StatResolver,
): {
  additiveBaseDamage: number;
  amplifyingMultiplier: number;
} {
  const reaction = instance.reaction;

  if (reaction === undefined) {
    return {
      additiveBaseDamage: 0,
      amplifyingMultiplier: 1,
    };
  }

  const reactionBonus = sumContributions(contributions, "reactionBonus");

  switch (reaction) {
    case "vaporize":
    case "melt": {
      const amplifyingEm = attackStatResolver.read(attacker, "em");
      return {
        additiveBaseDamage: 0,
        amplifyingMultiplier: resolveAmplifyingReactionMultiplier(
          reaction,
          instance.element,
          amplifyingEm,
          reactionBonus,
        ),
      };
    }

    case "aggravate":
    case "spread": {
      const catalyzeEm = liveStatResolver.read(attacker, "em");
      return {
        additiveBaseDamage: resolveCatalyzeAdditiveBaseDamage(
          reaction,
          instance.element,
          attacker.level,
          catalyzeEm,
          reactionBonus,
        ),
        amplifyingMultiplier: 1,
      };
    }
  }
}

export function buildStandardDamageInputs(
  instance: AttackDamageInstance,
  enemy: EnemyState,
  contributions: readonly ResolvedContribution[],
  liveStatResolver: StatResolver,
  attackStatResolver: StatResolver,
): StandardDamageInputs {
  const attacker = instance.owner;

  if (instance.definition.damageFormula.type !== "standard") {
    throw new Error(
      `Expected standard damage formula, got ${instance.definition.damageFormula.type}`,
    );
  }

  const reactionModifiers = resolveHitReactionModifiers(
    attacker,
    instance,
    contributions,
    liveStatResolver,
    attackStatResolver,
  );

  return {
    baseDamage: resolveAttackBaseDamage(instance, contributions, attackStatResolver),
    additiveBaseDamage:
      resolveAdditiveBaseDamage(instance, contributions, attackStatResolver) +
      reactionModifiers.additiveBaseDamage,
    damageBonus: resolveDamageBonus(attacker, instance.element, contributions, attackStatResolver),
    critRate:
      attackStatResolver.read(attacker, "critRate") + sumContributions(contributions, "critRate"),
    critDamage:
      attackStatResolver.read(attacker, "critDamage") +
      sumContributions(contributions, "critDamage"),
    defenseMultiplier: resolveDefenseMultiplier(attacker.level, enemy.level, contributions),
    resistanceMultiplier: resolveResistanceMultiplier(enemy, instance.element, contributions),
    amplifyingMultiplier: reactionModifiers.amplifyingMultiplier,
  };
}
