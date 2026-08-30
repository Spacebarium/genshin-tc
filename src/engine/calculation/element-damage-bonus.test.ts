import { describe, expect, it } from "vitest";

import type { DamageElement } from "@/engine/constants/elements";
import type {
  AttackCategory,
  AttackDefinition,
  EvaluationContext,
  ResolvedContribution,
} from "@/engine/types/core";
import { makeCharacter } from "@/engine/testing/make-character";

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

function makeStandardEvaluation(
  element: DamageElement,
  category: AttackCategory,
): EvaluationContext {
  const attacker = makeCharacter("attacker");

  const definition: AttackDefinition = {
    id: "test-standard",
    name: "Test Standard",
    element,
    category,
    damageFormula: { type: "standard" },
    baseDamageScalings: [],
  };
  const owner = { ...attacker, activeEffects: [] };

  return {
    party: [owner],
    teamEffects: [],
    instance: {
      type: "attack",
      owner,
      definition,
      element,
      inputs: {},
    },
    enemy: { level: 90, resistances: { [element]: 0 } },
  };
}

function makeDirectSpecialEvaluation(element: DamageElement): EvaluationContext {
  const attacker = makeCharacter("attacker");

  const definition: AttackDefinition = {
    id: "test-special",
    name: "Test Special",
    element,
    category: "skill",
    damageFormula: { type: "direct-special", reaction: "lunar-charged" },
    baseDamageScalings: [],
  };
  const owner = { ...attacker, activeEffects: [] };

  return {
    party: [owner],
    teamEffects: [],
    instance: {
      type: "attack",
      owner,
      definition,
      element,
      inputs: {},
    },
    enemy: { level: 90, resistances: { [element]: 0 } },
  };
}

function makeTransformativeEvaluation(element: DamageElement): EvaluationContext {
  const attacker = makeCharacter("attacker");

  return {
    party: [{ ...attacker, activeEffects: [] }],
    teamEffects: [],
    instance: {
      type: "transformative-reaction",
      reaction: "hyperbloom",
      element,
      owner: { ...attacker, activeEffects: [] },
    },
    enemy: { level: 90, resistances: { [element]: 0 } },
  };
}

function damageBonusContribution(value: number): ResolvedContribution {
  return {
    target: "damageBonus",
    value,
    source: { type: "system", id: "test" },
  };
}

describe("elemental damage bonus property", () => {
  it("physical DMG bonus affects physical standard damage only", () => {
    const attacker = makeCharacter("attacker");
    attacker.properties.physicalDamageBonus = 0.3;

    const physical = makeStandardEvaluation("physical", "charged");
    physical.party[0].properties = attacker.properties;
    expect(buildStandardDamageInputs(physical, []).damageBonus).toBeCloseTo(0.3);

    const pyro = makeStandardEvaluation("pyro", "charged");
    pyro.party[0].properties = attacker.properties;
    expect(buildStandardDamageInputs(pyro, []).damageBonus).toBeCloseTo(0);
  });

  it("sums inherent pyro DMG bonus with a damage bonus contribution", () => {
    const attacker = makeCharacter("attacker");
    attacker.properties.pyroDamageBonus = 0.4;

    const pyro = makeStandardEvaluation("pyro", "normal");
    pyro.party[0].properties = attacker.properties;

    const result = buildStandardDamageInputs(pyro, [damageBonusContribution(0.2)]);

    expect(result.damageBonus).toBeCloseTo(0.6);
  });

  it("ignores elemental DMG bonus for direct-special damage", () => {
    const withBonus = makeDirectSpecialEvaluation("pyro");
    withBonus.party[0].properties.pyroDamageBonus = 0.5;

    const without = makeDirectSpecialEvaluation("pyro");

    expect(buildDirectSpecialReactionDamageInputs(withBonus, [])).toEqual(
      buildDirectSpecialReactionDamageInputs(without, []),
    );
  });

  it("ignores elemental DMG bonus for transformative damage", () => {
    const withBonus = makeTransformativeEvaluation("dendro");
    withBonus.party[0].properties.dendroDamageBonus = 0.5;

    const without = makeTransformativeEvaluation("dendro");

    expect(buildTransformativeReactionDamageInputs(withBonus, [])).toEqual(
      buildTransformativeReactionDamageInputs(without, []),
    );
  });
});
