import type {
  AmplifyingReaction,
  AttackCategory,
  AttackDamageContext,
  CatalyzeReaction,
  EvaluationContext,
  ResolvedContribution,
  StandardDamageInputs,
  TalentKey,
  ValueExpression,
  ValueResolutionContext,
} from "@/engine/types/core";

import { readCharacterStat } from "./read-character-stat";
import { resolveValue } from "./resolve-value";

// Replace this import with wherever your generated/runtime
// reaction level multiplier table actually lives.
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";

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

function sumContributions(
  contributions: readonly ResolvedContribution[],
  type: ResolvedContribution["target"]["type"],
): number {
  let total = 0;

  for (const contribution of contributions) {
    if (contribution.target.type === type) {
      total += contribution.value;
    }
  }

  return total;
}

function multiplyContributions(
  contributions: readonly ResolvedContribution[],
  type: ResolvedContribution["target"]["type"],
): number {
  let total = 1;

  for (const contribution of contributions) {
    if (contribution.target.type === type) {
      total *= contribution.value;
    }
  }

  return total;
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

function resolveMotionValueBaseDamage(
  evaluation: EvaluationContext,
  damage: AttackDamageContext,
): number {
  const attack = damage.definition;

  if (attack.motionValues.length === 0) {
    return 0;
  }

  const talent = resolveAttackTalent(attack.category);
  const talentLevel = evaluation.attacker.talentLevels[talent];

  let baseDamage = 0;

  for (const table of attack.motionValues) {
    /**
     * Assumes your talent arrays use the sentinel-first convention:
     *
     * [-1, level1, level2, ...]
     *
     * so talent level 10 is directly values[10].
     */
    const multiplier = table.multipliers[talentLevel];

    if (multiplier === undefined) {
      throw new Error(
        `No motion value for attack "${attack.id}" at ${talent} talent level ${talentLevel}`,
      );
    }

    const stat = readCharacterStat(evaluation.attacker.calculation, table.stat);

    baseDamage += stat * multiplier;
  }

  return baseDamage;
}

function createAttackValueContext(
  evaluation: EvaluationContext,
  damage: AttackDamageContext,
): ValueResolutionContext {
  return {
    attackOwner: evaluation.attacker,

    /**
     * Intrinsic attack expressions should normally use "attack-owner".
     * Since the generic value resolver also requires a recipient,
     * the attacker is the natural recipient for an intrinsic attack rule.
     */
    recipient: evaluation.attacker,

    inputs: damage.inputs,
  };
}

function resolveAttackExpression(
  expression: ValueExpression | undefined,
  context: ValueResolutionContext,
  fallback: number,
): number {
  if (expression === undefined) {
    return fallback;
  }

  return resolveValue(expression, context);
}

function resolveBaseDamageMultiplier(
  evaluation: EvaluationContext,
  damage: AttackDamageContext,
  contributions: readonly ResolvedContribution[],
): number {
  const valueContext = createAttackValueContext(evaluation, damage);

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

function resolveCatalyzeCoefficient(
  reaction: CatalyzeReaction,
  element: AttackDamageContext["element"],
): number {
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
  evaluation: EvaluationContext,
  damage: AttackDamageContext,
  contributions: readonly ResolvedContribution[],
): number {
  const reaction = damage.reaction;
  if (reaction !== "aggravate" && reaction !== "spread") return 0;

  const em = readCharacterStat(evaluation.attacker.calculation, "em");
  const emBonus = (5 * em) / (em + 1200);
  const reactionBonus = resolveReactionBonus(contributions);
  const coefficient = resolveCatalyzeCoefficient(reaction, damage.element);
  const levelMultiplier = getReactionLevelMultiplier(evaluation.attacker.level);

  return coefficient * levelMultiplier * (1 + emBonus + reactionBonus);
}

function resolveAdditiveBaseDamage(
  evaluation: EvaluationContext,
  damage: AttackDamageContext,
  contributions: readonly ResolvedContribution[],
): number {
  const valueContext = createAttackValueContext(evaluation, damage);

  const intrinsic = resolveAttackExpression(
    damage.definition.formulaModifiers?.additiveBaseDamage,
    valueContext,
    0,
  );

  const contextual = sumContributions(contributions, "additive-base-damage");
  const catalyze = resolveCatalyzeAdditiveBaseDamage(evaluation, damage, contributions);

  return intrinsic + contextual + catalyze;
}

function resolveDamageBonus(
  evaluation: EvaluationContext,
  damage: AttackDamageContext,
  contributions: readonly ResolvedContribution[],
): number {
  const materialized = evaluation.attacker.calculation.damageBonusesByElement[damage.element] ?? 0;
  const contextual = sumContributions(contributions, "damage-bonus");

  return materialized + contextual;
}

function resolveDefenseMultiplier(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
): number {
  const defenseReduction = sumContributions(contributions, "defense-reduction");
  const defenseIgnore = sumContributions(contributions, "defense-ignore");
  const attackerTerm = evaluation.attacker.level + 100;
  const enemyTerm = (evaluation.enemy.level + 100) * (1 - defenseReduction) * (1 - defenseIgnore);

  return attackerTerm / (attackerTerm + enemyTerm);
}

function resolveResistanceMultiplier(
  evaluation: EvaluationContext,
  damage: AttackDamageContext,
  contributions: readonly ResolvedContribution[],
): number {
  const baseResistance = evaluation.enemy.resistances[damage.element] ?? 0;
  const resistanceReduction = sumContributions(contributions, "resistance-reduction");
  const resistance = baseResistance - resistanceReduction;

  if (resistance < 0) return 1 - resistance / 2;
  if (resistance < 0.75) return 1 - resistance;

  return 1 / (4 * resistance + 1);
}

function resolveAmplifyingCoefficient(
  reaction: AmplifyingReaction,
  element: AttackDamageContext["element"],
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
  evaluation: EvaluationContext,
  damage: AttackDamageContext,
  contributions: readonly ResolvedContribution[],
): number {
  const reaction = damage.reaction;

  if (reaction !== "vaporize" && reaction !== "melt") return 1;

  const em = readCharacterStat(evaluation.attacker.calculation, "em");
  const emBonus = (2.78 * em) / (em + 1400);
  const reactionBonus = resolveReactionBonus(contributions);
  const coefficient = resolveAmplifyingCoefficient(reaction, damage.element);

  return coefficient * (1 + emBonus + reactionBonus);
}

export function buildStandardDamageInputs(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
): StandardDamageInputs {
  const damage = requireStandardAttack(evaluation);

  return {
    motionValueBaseDamage: resolveMotionValueBaseDamage(evaluation, damage),
    baseDamageMultiplier: resolveBaseDamageMultiplier(evaluation, damage, contributions),
    additiveBaseDamage: resolveAdditiveBaseDamage(evaluation, damage, contributions),
    damageBonus: resolveDamageBonus(evaluation, damage, contributions),
    critRate: readCharacterStat(evaluation.attacker.calculation, "critRate"),
    critDamage: readCharacterStat(evaluation.attacker.calculation, "critDamage"),
    defenseMultiplier: resolveDefenseMultiplier(evaluation, contributions),
    resistanceMultiplier: resolveResistanceMultiplier(evaluation, damage, contributions),
    amplifyingMultiplier: resolveAmplifyingMultiplier(evaluation, damage, contributions),
  };
}
