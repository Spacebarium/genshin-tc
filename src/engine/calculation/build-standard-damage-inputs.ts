import type { DamageElement } from "@/engine/constants/elements";
import type {
  AmplifyingReaction,
  AttackCategory,
  AttackDamageContext,
  AttackDefinition,
  CatalyzeReaction,
  CharacterState,
  EnemyState,
  EvaluationContext,
  ResolvedContribution,
  StandardDamageInputs,
  TalentKey,
  ValueExpression,
  ValueResolutionContext,
} from "@/engine/types/core";

import {
  multiplyContributions,
  resolveResistanceMultiplier,
  sumContributions,
} from "@/engine/calculation/calculation-helpers";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import { readCharacterStat } from "./read-character-stat";
import { resolveValue } from "./resolve-value";

function requireStandardAttack(evaluation: EvaluationContext): AttackDamageContext {
  const { damage } = evaluation;

  if (damage.type !== "attack") {
    throw new Error("Standard damage inputs require an attack damage context");
  }

  if (damage.definition.damageFormula.type !== "standard") {
    throw new Error(`Attack "${damage.definition.id}" does not use the standard damage formula`);
  }

  return damage;
}

function resolveAttackTalent(category: AttackCategory | null): TalentKey {
  switch (category) {
    case "normal":
    case "charged":
    case "plunge":
      return "normal";

    case "skill":
      return "skill";

    case "burst":
      return "burst";

    case null:
      throw new Error("Cannot determine talent level for an uncategorized attack");
  }
}

function resolveMotionValueBaseDamage(attacker: CharacterState, attack: AttackDefinition): number {
  if (attack.motionValues.length === 0) return 0;

  const talent = resolveAttackTalent(attack.category);
  const talentLevel = attacker.talentLevels[talent];

  let baseDamage = 0;

  for (const table of attack.motionValues) {
    const multiplier = table.multipliers[talentLevel];

    if (multiplier === undefined) {
      throw new Error(
        `No motion value for attack "${attack.id}" at ${talent} talent level ${talentLevel}`,
      );
    }

    const stat = readCharacterStat(attacker.calculation, table.stat);
    baseDamage += stat * multiplier;
  }

  return baseDamage;
}

function createAttackValueContext(
  attacker: CharacterState,
  inputs: AttackDamageContext["inputs"],
): ValueResolutionContext {
  return {
    attackOwner: attacker,
    recipient: attacker,
    inputs,
  };
}

function resolveAttackExpression(
  expression: ValueExpression | undefined,
  context: ValueResolutionContext,
  fallback: number,
): number {
  if (expression === undefined) return fallback;
  return resolveValue(expression, context);
}

function resolveBaseDamageMultiplier(
  attacker: CharacterState,
  damage: AttackDamageContext,
  contributions: readonly ResolvedContribution[],
): number {
  const valueContext = createAttackValueContext(attacker, damage.inputs);

  const intrinsic = resolveAttackExpression(
    damage.definition.formulaModifiers?.baseDamageMultiplier,
    valueContext,
    1,
  );

  const contextual = multiplyContributions(contributions, "base-damage-multiplier");

  return intrinsic * contextual;
}

function resolveReactionBonus(contributions: readonly ResolvedContribution[]): number {
  return sumContributions(contributions, "reaction-bonus");
}

function resolveCatalyzeCoefficient(reaction: CatalyzeReaction, element: DamageElement): number {
  switch (reaction) {
    case "aggravate":
      if (element !== "electro") {
        throw new Error(`Aggravate must be triggered by Electro damage, received "${element}"`);
      }
      return 1.15;

    case "spread":
      if (element !== "dendro") {
        throw new Error(`Spread must be triggered by Dendro damage, received "${element}"`);
      }
      return 1.25;
  }
}

function resolveCatalyzeAdditiveBaseDamage(
  attacker: CharacterState,
  reaction: AttackDamageContext["reaction"],
  element: DamageElement,
  contributions: readonly ResolvedContribution[],
): number {
  if (reaction !== "aggravate" && reaction !== "spread") return 0;

  const em = readCharacterStat(attacker.calculation, "em");
  const emBonus = (5 * em) / (em + 1200);
  const reactionBonus = resolveReactionBonus(contributions);
  const coefficient = resolveCatalyzeCoefficient(reaction, element);
  const levelMultiplier = getReactionLevelMultiplier(attacker.level);

  return coefficient * levelMultiplier * (1 + emBonus + reactionBonus);
}

function resolveAdditiveBaseDamage(
  attacker: CharacterState,
  damage: AttackDamageContext,
  contributions: readonly ResolvedContribution[],
): number {
  const valueContext = createAttackValueContext(attacker, damage.inputs);

  const intrinsic = resolveAttackExpression(
    damage.definition.formulaModifiers?.additiveBaseDamage,
    valueContext,
    0,
  );

  const contextual = sumContributions(contributions, "additive-base-damage");
  const catalyze = resolveCatalyzeAdditiveBaseDamage(
    attacker,
    damage.reaction,
    damage.element,
    contributions,
  );

  return intrinsic + contextual + catalyze;
}

function resolveDamageBonus(
  attacker: CharacterState,
  element: DamageElement,
  contributions: readonly ResolvedContribution[],
): number {
  const materialized = attacker.calculation.damageBonusesByElement[element] ?? 0;
  const contextual = sumContributions(contributions, "damage-bonus");

  return materialized + contextual;
}

function resolveDefenseMultiplier(
  attackerLevel: number,
  enemy: EnemyState,
  contributions: readonly ResolvedContribution[],
): number {
  const defenseReduction = sumContributions(contributions, "defense-reduction");
  const defenseIgnore = sumContributions(contributions, "defense-ignore");
  const attackerTerm = attackerLevel + 100;
  const enemyTerm = (enemy.level + 100) * (1 - defenseReduction) * (1 - defenseIgnore);

  return attackerTerm / (attackerTerm + enemyTerm);
}

function resolveAmplifyingCoefficient(
  reaction: AmplifyingReaction,
  element: DamageElement,
): number {
  switch (reaction) {
    case "vaporize":
      if (element === "hydro") return 2;
      if (element === "pyro") return 1.5;
      throw new Error(`Vaporize must be triggered by Hydro or Pyro damage, received "${element}"`);

    case "melt":
      if (element === "pyro") return 2;
      if (element === "cryo") return 1.5;
      throw new Error(`Melt must be triggered by Pyro or Cryo damage, received "${element}"`);
  }
}

function resolveAmplifyingMultiplier(
  attacker: CharacterState,
  reaction: AttackDamageContext["reaction"],
  element: DamageElement,
  contributions: readonly ResolvedContribution[],
): number {
  if (reaction !== "vaporize" && reaction !== "melt") return 1;

  const em = readCharacterStat(attacker.calculation, "em");
  const emBonus = (2.78 * em) / (em + 1400);
  const reactionBonus = resolveReactionBonus(contributions);
  const coefficient = resolveAmplifyingCoefficient(reaction, element);

  return coefficient * (1 + emBonus + reactionBonus);
}

export function buildStandardDamageInputs(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
): StandardDamageInputs {
  const damage = requireStandardAttack(evaluation);

  return {
    motionValueBaseDamage: resolveMotionValueBaseDamage(evaluation.attacker, damage.definition),
    baseDamageMultiplier: resolveBaseDamageMultiplier(evaluation.attacker, damage, contributions),
    additiveBaseDamage: resolveAdditiveBaseDamage(evaluation.attacker, damage, contributions),
    damageBonus: resolveDamageBonus(evaluation.attacker, damage.element, contributions),
    critRate: readCharacterStat(evaluation.attacker.calculation, "critRate"),
    critDamage: readCharacterStat(evaluation.attacker.calculation, "critDamage"),
    defenseMultiplier: resolveDefenseMultiplier(
      evaluation.attacker.level,
      evaluation.enemy,
      contributions,
    ),
    resistanceMultiplier: resolveResistanceMultiplier(
      evaluation.enemy,
      damage.element,
      contributions,
    ),
    amplifyingMultiplier: resolveAmplifyingMultiplier(
      evaluation.attacker,
      damage.reaction,
      damage.element,
      contributions,
    ),
  };
}
