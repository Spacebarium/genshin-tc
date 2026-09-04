import { describe, expect, it } from "vitest";

import {
  isInfusibleAttack,
  resolveAttackConversion,
  resolveAvailableInfusions,
  validateAttackElement,
} from "@/engine/calculation/attack-element";
import { makeCharacter } from "@/engine/testing/make-character";
import type { Attack, CharacterState, EffectProperty, ResolvedEffect } from "@/engine/types/core";

const normal: Attack = {
  definition: {
    id: "normal",
    name: "Normal Attack",
    element: "physical",
    category: "normal",
    damageFormula: { type: "standard" },
    baseDamageScalings: [],
  },
  element: "physical",
  inputs: {},
};

function effect(id: string, property: EffectProperty): ResolvedEffect {
  return {
    definition: { id, name: id, application: "owner", properties: [property] },
    inputs: {},
    providerId: "owner",
  };
}

function owner(
  constellation: number,
  activeEffects: readonly ResolvedEffect[] = [],
): CharacterState {
  return { ...makeCharacter("owner"), constellation, activeEffects };
}

describe("attack element authoring", () => {
  it("only allows weapon infusion on native Physical Normal/Charged/Plunge attacks", () => {
    expect(isInfusibleAttack(normal.definition)).toBe(true);
    expect(isInfusibleAttack({ ...normal.definition, category: "skill" })).toBe(false);
    expect(isInfusibleAttack({ ...normal.definition, element: "cryo" })).toBe(false);
  });

  it("exposes all eligible infusions without selecting one", () => {
    const character = owner(6, [
      effect("ayaka-sprint", { type: "infusion", element: "cryo" }),
      effect("bennett-field", { type: "infusion", element: "pyro", minConstellation: 6 }),
    ]);

    expect(resolveAvailableInfusions(character, normal.definition)).toEqual(["cryo", "pyro"]);
    expect(
      resolveAvailableInfusions(character, { ...normal.definition, category: "skill" }),
    ).toEqual([]);
  });

  it("gates infusions by constellation", () => {
    const c5 = owner(5, [
      effect("bennett-field", { type: "infusion", element: "pyro", minConstellation: 6 }),
    ]);
    expect(resolveAvailableInfusions(c5, normal.definition)).toEqual([]);
  });

  it("forces conversion and suppresses infusion choices", () => {
    const character = owner(0, [
      effect("infusion", { type: "infusion", element: "pyro" }),
      effect("conversion", {
        type: "conversion",
        element: "cryo",
        categories: ["normal", "charged", "plunge"],
      }),
    ]);

    expect(resolveAttackConversion(character, normal.definition)).toBe("cryo");
    expect(resolveAvailableInfusions(character, normal.definition)).toEqual([]);
    expect(() => validateAttackElement(character, normal)).toThrow(
      'must use converted element "cryo"',
    );
    expect(() => validateAttackElement(character, { ...normal, element: "cryo" })).not.toThrow();
  });

  it("rejects conflicting conversions", () => {
    const character = owner(0, [
      effect("cryo", { type: "conversion", element: "cryo", categories: ["normal"] }),
      effect("pyro", { type: "conversion", element: "pyro", categories: ["normal"] }),
    ]);
    expect(() => resolveAttackConversion(character, normal.definition)).toThrow(
      "conflicting active conversions",
    );
  });
});
