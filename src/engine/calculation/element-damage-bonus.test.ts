import { describe, expect, it } from "vitest";

import type { DamageElement } from "@/engine/constants/elements";
import type {
  AttackCategory,
  AttackDefinition,
  EvaluationContext,
  ResolvedContribution,
} from "@/engine/types/core";
import { makeCharacter } from "@/engine/testing/make-character";

import { buildStandardDamageInputs } from "./build-standard-damage-inputs";
import { buildDirectSpecialReactionDamageInputs } from "./build-direct-special-reaction-damage-inputs";
import { buildTransformativeReactionDamageInputs } from "./build-transformative-reaction-damage-inputs";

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
  const owner = { character: attacker, activeEffects: [] };

  return {
    party: [owner],
    teamEffects: [],
    instance: {
      owner,
      damage: { type: "attack", definition, element, inputs: {} },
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
  const owner = { character: attacker, activeEffects: [] };

  return {
    party: [owner],
    teamEffects: [],
    instance: {
      owner,
      damage: { type: "attack", definition, element, inputs: {} },
    },
    enemy: { level: 90, resistances: { [element]: 0 } },
  };
}

function makeTransformativeEvaluation(element: DamageElement): EvaluationContext {
  const attacker = makeCharacter("attacker");

  return {
    party: [{ character: attacker, activeEffects: [] }],
    teamEffects: [],
    instance: {
      owner: { character: attacker, activeEffects: [] },
      damage: {
        type: "transformative-reaction",
        reaction: "hyperbloom",
        element,
      },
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
    physical.party[0].character = attacker;
    expect(buildStandardDamageInputs(physical, []).damageBonus).toBeCloseTo(0.3);

    const pyro = makeStandardEvaluation("pyro", "charged");
    pyro.party[0].character = attacker;
    expect(buildStandardDamageInputs(pyro, []).damageBonus).toBeCloseTo(0);
  });

  it("sums inherent pyro DMG bonus with a damage bonus contribution", () => {
    const attacker = makeCharacter("attacker");
    attacker.properties.pyroDamageBonus = 0.4;

    const pyro = makeStandardEvaluation("pyro", "normal");
    pyro.party[0].character = attacker;

    const result = buildStandardDamageInputs(pyro, [damageBonusContribution(0.2)]);

    expect(result.damageBonus).toBeCloseTo(0.6);
  });

  it("ignores elemental DMG bonus for direct-special damage", () => {
    const withBonus = makeDirectSpecialEvaluation("pyro");
    withBonus.party[0].character.properties.pyroDamageBonus = 0.5;

    const without = makeDirectSpecialEvaluation("pyro");

    expect(buildDirectSpecialReactionDamageInputs(withBonus, [])).toEqual(
      buildDirectSpecialReactionDamageInputs(without, []),
    );
  });

  it("ignores elemental DMG bonus for transformative damage", () => {
    const withBonus = makeTransformativeEvaluation("dendro");
    withBonus.party[0].character.properties.dendroDamageBonus = 0.5;

    const without = makeTransformativeEvaluation("dendro");

    expect(buildTransformativeReactionDamageInputs(withBonus, [])).toEqual(
      buildTransformativeReactionDamageInputs(without, []),
    );
  });
});
