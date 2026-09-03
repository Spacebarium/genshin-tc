import { describe, expect, it } from "vitest";

import { makeCharacter } from "@/engine/testing/make-character";
import type { Attack, CharacterState, ResolvedEffect } from "@/engine/types/core";

import { resolveAttackElement } from "./resolve-attack-element";

const normalAttack: Attack = {
  definition: {
    id: "normal",
    name: "Normal Attack",
    element: "physical",
    category: "normal",
    damageFormula: { type: "standard" },
    baseDamageScalings: [],
  },
  inputs: {},
};

function infusion(id: string, element: "cryo" | "pyro", minConstellation?: number): ResolvedEffect {
  return {
    definition: {
      id,
      name: id,
      application: "owner",
      properties: [
        {
          type: "infusion",
          element,
          categories: ["normal", "charged", "plunge"],
          minConstellation,
        },
      ],
    },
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

describe("resolveAttackElement", () => {
  it("uses native element without an applicable infusion", () => {
    const character = owner(0);
    expect(resolveAttackElement({ party: [character] }, character, normalAttack)).toBe("physical");
  });

  it("automatically applies one eligible infusion but not to Skill", () => {
    const character = owner(0, [infusion("ayaka-sprint", "cryo")]);
    expect(resolveAttackElement({ party: [character] }, character, normalAttack)).toBe("cryo");
    expect(
      resolveAttackElement({ party: [character] }, character, {
        ...normalAttack,
        definition: { ...normalAttack.definition, category: "skill" },
      }),
    ).toBe("physical");
  });

  it("requires an applicable effect ID when multiple infusions apply", () => {
    const character = owner(0, [
      infusion("ayaka-sprint", "cryo"),
      infusion("bennett-field", "pyro"),
    ]);
    const context = { party: [character] };

    expect(() => resolveAttackElement(context, character, normalAttack)).toThrow(
      "multiple applicable infusions",
    );
    expect(resolveAttackElement(context, character, normalAttack, "bennett-field")).toBe("pyro");
    expect(() => resolveAttackElement(context, character, normalAttack, "missing")).toThrow(
      'Infusion effect "missing" is not applicable',
    );
  });

  it("enforces constellation requirements on properties and attacks", () => {
    const c5 = owner(5, [infusion("bennett-field", "pyro", 6)]);
    expect(resolveAttackElement({ party: [c5] }, c5, normalAttack)).toBe("physical");
    const c6 = owner(6, [infusion("bennett-field", "pyro", 6)]);
    expect(resolveAttackElement({ party: [c6] }, c6, normalAttack)).toBe("pyro");

    const c4Attack: Attack = {
      ...normalAttack,
      definition: { ...normalAttack.definition, id: "c4", minConstellation: 4 },
    };
    expect(() => resolveAttackElement({ party: [c5] }, owner(3), c4Attack)).toThrow(
      'Attack "c4" requires constellation 4',
    );
  });
});
