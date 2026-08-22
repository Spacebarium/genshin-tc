import type { DamageElement } from "@/engine/constants/elements";
import type {
  AttackDamageInstance,
  CharacterState,
  EvaluationContext,
  ResolvedContribution,
  StandardDamageInputs,
} from "@/engine/types/core";

import { resolveAttackBaseDamage } from "@/engine/calculation/util/attack-damage-helpers";
import {
  resolveResistanceMultiplier,
  sumContributions,
} from "@/engine/calculation/util/calculation-helpers";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import { readCharacterStat, readElementDamageBonus } from "./read-character-stat";
import { resolveValue } from "./resolve-value";

function resolveAdditiveBaseDamage(
  attacker: CharacterState,
  instance: AttackDamageInstance,
  contributions: readonly ResolvedContribution[],
): number {
  const expression = instance.definition.formulaModifiers?.additiveBaseDamage;

  const intrinsic =
    expression === undefined
      ? 0
      : resolveValue(expression, {
          attackOwner: attacker,
          recipient: attacker,
          inputs: instance.inputs,
        });

  const contextual = sumContributions(contributions, "additiveBaseDamage");

  return intrinsic + contextual;
}

function resolveDamageBonus(
  attacker: CharacterState,
  element: DamageElement,
  contributions: readonly ResolvedContribution[],
): number {
  return (
    readElementDamageBonus(attacker.calculation, element) +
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

function resolveReactionModifiers(
  attacker: CharacterState,
  instance: AttackDamageInstance,
  contributions: readonly ResolvedContribution[],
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

  const em = readCharacterStat(attacker.calculation, "em");
  const reactionBonus = sumContributions(contributions, "reactionBonus");

  switch (reaction) {
    case "vaporize":
    case "melt":
      return {
        additiveBaseDamage: 0,
        amplifyingMultiplier: resolveAmplifyingReactionMultiplier(
          reaction,
          instance.element,
          em,
          reactionBonus,
        ),
      };

    case "aggravate":
    case "spread":
      return {
        additiveBaseDamage: resolveCatalyzeAdditiveBaseDamage(
          reaction,
          instance.element,
          attacker.level,
          em,
          reactionBonus,
        ),
        amplifyingMultiplier: 1,
      };
  }
}

export function buildStandardDamageInputs(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
): StandardDamageInputs {
  const { attacker, enemy, instance } = evaluation;

  if (instance.type !== "attack") {
    throw new Error(`Expected attack instance, got ${instance.type}`);
  }

  if (instance.definition.damageFormula.type !== "standard") {
    throw new Error(
      `Expected standard damage formula, got ${instance.definition.damageFormula.type}`,
    );
  }

  const reactionModifiers = resolveReactionModifiers(attacker, instance, contributions);

  return {
    baseDamage: resolveAttackBaseDamage(attacker, instance, contributions),
    additiveBaseDamage:
      resolveAdditiveBaseDamage(attacker, instance, contributions) +
      reactionModifiers.additiveBaseDamage,
    damageBonus: resolveDamageBonus(attacker, instance.element, contributions),
    critRate:
      readCharacterStat(attacker.calculation, "critRate") +
      sumContributions(contributions, "critRate"),
    critDamage:
      readCharacterStat(attacker.calculation, "critDamage") +
      sumContributions(contributions, "critDamage"),
    defenseMultiplier: resolveDefenseMultiplier(attacker.level, enemy.level, contributions),
    resistanceMultiplier: resolveResistanceMultiplier(enemy, instance.element, contributions),
    amplifyingMultiplier: reactionModifiers.amplifyingMultiplier,
  };
}
