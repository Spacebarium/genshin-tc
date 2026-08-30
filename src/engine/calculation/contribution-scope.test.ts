import { describe, expect, it } from "vitest";

import type { DamageElement } from "@/engine/constants/elements";
import type {
  Applicability,
  AttackCategory,
  AttackDefinition,
  ContributionTarget,
  EvaluationContext,
  ResolvedContribution,
  TransformativeReaction,
} from "@/engine/types/core";
import { makeCharacter } from "@/engine/testing/make-character";

import { matchesApplicability } from "./matches-applicability";
import { buildStandardDamageInputs as buildStandardDamageInputsExplicit } from "./build-standard-damage-inputs";
import { buildDirectSpecialReactionDamageInputs as buildDirectSpecialReactionDamageInputsExplicit } from "./build-direct-special-reaction-damage-inputs";
import { buildTransformativeReactionDamageInputs as buildTransformativeReactionDamageInputsExplicit } from "./build-transformative-reaction-damage-inputs";
import { createStatResolver, statsForCharacter } from "./stat-resolver";

function buildStandardDamageInputs(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
) {
  if (evaluation.instance.type !== "attack") throw new Error("Expected attack instance");
  const stats = createStatResolver(evaluation, evaluation.instance.owner);
  return buildStandardDamageInputsExplicit(
    evaluation.instance,
    evaluation.party,
    evaluation.enemy,
    contributions,
    stats,
    statsForCharacter(stats, evaluation.instance.owner),
  );
}

function buildDirectSpecialReactionDamageInputs(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
) {
  if (evaluation.instance.type !== "attack") throw new Error("Expected attack instance");
  const stats = createStatResolver(evaluation, evaluation.instance.owner);
  return buildDirectSpecialReactionDamageInputsExplicit(
    evaluation.instance,
    evaluation.party,
    evaluation.enemy,
    contributions,
    stats,
    statsForCharacter(stats, evaluation.instance.owner),
  );
}

function buildTransformativeReactionDamageInputs(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
) {
  if (evaluation.instance.type !== "transformative-reaction") {
    throw new Error("Expected transformative reaction damage context");
  }
  const stats = createStatResolver(evaluation, evaluation.instance.owner);
  return buildTransformativeReactionDamageInputsExplicit(
    evaluation.instance,
    evaluation.enemy,
    contributions,
    stats,
  );
}

/**
 * A contribution still carrying its `appliesTo` scope, before the
 * resolver/filter boundary (resolveEffectContributions -> matchesApplicability)
 * strips it into a plain ResolvedContribution.
 */
type ScopedContribution = {
  target: ContributionTarget;
  value: number;
  appliesTo?: Applicability;
};

function applies(contribution: ScopedContribution, evaluation: EvaluationContext): boolean {
  return matchesApplicability(contribution.appliesTo, evaluation);
}

function asResolved(contribution: ScopedContribution): ResolvedContribution {
  return {
    target: contribution.target,
    value: contribution.value,
    source: { type: "system", id: "test" },
  };
}

function makeStandardAttack(element: DamageElement, category: AttackCategory): AttackDefinition {
  return {
    id: "test-standard",
    name: "Test Standard",
    element,
    category,
    damageFormula: { type: "standard" },
    baseDamageScalings: [],
  };
}

function makeStandardEvaluation(
  element: DamageElement,
  category: AttackCategory,
): EvaluationContext {
  const attacker = makeCharacter("attacker");
  const owner = { ...attacker, activeEffects: [] };

  return {
    party: [owner],
    teamEffects: [],
    instance: {
      type: "attack",
      owner,
      definition: makeStandardAttack(element, category),
      element,
      inputs: {},
    },
    enemy: {
      level: 90,
      resistances: { [element]: 0 },
    },
  };
}

function makeDirectSpecialEvaluation(
  element: DamageElement,
  category: AttackCategory = "skill",
): EvaluationContext {
  const attacker = makeCharacter("attacker");
  const owner = { ...attacker, activeEffects: [] };

  return {
    party: [owner],
    teamEffects: [],
    instance: {
      type: "attack",
      owner,
      definition: {
        id: "test-special",
        name: "Test Special",
        element,
        category,
        damageFormula: { type: "direct-special", reaction: "lunar-charged" },
        baseDamageScalings: [],
      },
      element,
      inputs: {},
    },
    enemy: {
      level: 90,
      resistances: { [element]: 0 },
    },
  };
}

function makeTransformativeEvaluation(
  reaction: TransformativeReaction,
  element: DamageElement,
): EvaluationContext {
  const attacker = makeCharacter("attacker");
  const owner = { ...attacker, activeEffects: [] };

  return {
    party: [owner],
    teamEffects: [],
    instance: {
      type: "transformative-reaction",
      owner,
      reaction,
      element,
    },
    enemy: {
      level: 90,
      resistances: { [element]: 0 },
    },
  };
}

describe("unified contribution channels scoped by appliesTo", () => {
  it("routes electro-only crit damage to every electro calculation through one channel", () => {
    const critDamage: ScopedContribution = {
      target: "critDamage",
      value: 0.6,
      appliesTo: { elements: ["electro"], attack: {} },
    };

    // Electro standard attack ✓
    const electroStandard = makeStandardEvaluation("electro", "skill");
    expect(applies(critDamage, electroStandard)).toBe(true);
    expect(
      buildStandardDamageInputs(electroStandard, [asResolved(critDamage)]).critDamage,
    ).toBeCloseTo(0.6);

    // Pyro standard attack ✗
    const pyroStandard = makeStandardEvaluation("pyro", "skill");
    expect(applies(critDamage, pyroStandard)).toBe(false);

    // Electro direct special ✓ (same channel, no separate special target needed)
    const electroSpecial = makeDirectSpecialEvaluation("electro");
    expect(applies(critDamage, electroSpecial)).toBe(true);
    expect(
      buildDirectSpecialReactionDamageInputs(electroSpecial, [asResolved(critDamage)]).critDamage,
    ).toBeCloseTo(0.6);

    // Cryo direct special ✗
    const cryoSpecial = makeDirectSpecialEvaluation("cryo");
    expect(applies(critDamage, cryoSpecial)).toBe(false);
  });

  it("scopes a normal-only damage bonus to normal attacks only", () => {
    const damageBonus: ScopedContribution = {
      target: "damageBonus",
      value: 0.2,
      appliesTo: { attack: { categories: ["normal"] } },
    };

    // Normal attack ✓
    const normal = makeStandardEvaluation("hydro", "normal");
    expect(applies(damageBonus, normal)).toBe(true);
    expect(buildStandardDamageInputs(normal, [asResolved(damageBonus)]).damageBonus).toBeCloseTo(
      0.2,
    );

    // Skill attack ✗
    const skill = makeStandardEvaluation("hydro", "skill");
    expect(applies(damageBonus, skill)).toBe(false);

    // Transformative ✗
    const transformative = makeTransformativeEvaluation("hyperbloom", "dendro");
    expect(applies(damageBonus, transformative)).toBe(false);

    // Direct special ✗ (category is skill, not normal)
    const special = makeDirectSpecialEvaluation("hydro", "skill");
    expect(applies(damageBonus, special)).toBe(false);
  });

  it("routes a burgeon-only crit rate to the reaction and not ordinary attack crit", () => {
    const burgeonCrit: ScopedContribution = {
      target: "critRate",
      value: 0.2,
      appliesTo: { reactions: ["burgeon"] },
    };

    // Burgeon reaction calculation ✓
    const burgeon = makeTransformativeEvaluation("burgeon", "dendro");
    expect(applies(burgeonCrit, burgeon)).toBe(true);
    expect(
      buildTransformativeReactionDamageInputs(burgeon, [asResolved(burgeonCrit)]).critRate,
    ).toBeCloseTo(0.2);

    // Ordinary attack crit ✗ (the burgeon-scoped contribution never reaches it)
    const attack = makeStandardEvaluation("dendro", "skill");
    expect(applies(burgeonCrit, attack)).toBe(false);
    expect(buildStandardDamageInputs(attack, []).critRate).toBe(0);
  });

  it("applies an unscoped crit contribution to every calculation type", () => {
    const globalCrit: ScopedContribution = {
      target: "critRate",
      value: 0.1,
    };

    const standard = makeStandardEvaluation("electro", "skill");
    expect(applies(globalCrit, standard)).toBe(true);
    expect(buildStandardDamageInputs(standard, [asResolved(globalCrit)]).critRate).toBeCloseTo(0.1);

    const transformative = makeTransformativeEvaluation("hyperbloom", "dendro");
    expect(applies(globalCrit, transformative)).toBe(true);
    expect(
      buildTransformativeReactionDamageInputs(transformative, [asResolved(globalCrit)]).critRate,
    ).toBeCloseTo(0.1);
  });
});
