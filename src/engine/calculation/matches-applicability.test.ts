import { describe, expect, it } from "vitest";

import { makeCharacter } from "@/engine/testing/make-character";
import type { AttackDefinition, EvaluationContext } from "../types/core";
import { matchesApplicability } from "./matches-applicability";

const pyroBurst: AttackDefinition = {
  id: "test-burst",
  name: "Test Burst",
  element: "pyro",
  category: "burst",

  damageFormula: {
    type: "standard",
  },

  motionValues: [],
};

function makeContext(attack: AttackDefinition = pyroBurst): EvaluationContext {
  const character = makeCharacter();

  return {
    attacker: character,
    recipient: character,

    attack: {
      definition: attack,
    },

    enemy: {
      resistanceReduction: {},
      defenseReduction: 0,
    },

    activeEffects: [],
  };
}

describe("matchesApplicability", () => {
  it("matches when applicability is omitted", () => {
    expect(matchesApplicability(undefined, makeContext())).toBe(true);
  });

  it("matches the attack element", () => {
    expect(
      matchesApplicability(
        {
          attack: {
            elements: ["pyro"],
          },
        },
        makeContext(),
      ),
    ).toBe(true);
  });

  it("rejects a different attack element", () => {
    expect(
      matchesApplicability(
        {
          attack: {
            elements: ["hydro"],
          },
        },
        makeContext(),
      ),
    ).toBe(false);
  });

  it("requires all specified attack restrictions to match", () => {
    expect(
      matchesApplicability(
        {
          attack: {
            elements: ["pyro"],
            categories: ["burst"],
            formulas: ["standard"],
          },
        },
        makeContext(),
      ),
    ).toBe(true);
  });

  it("rejects the attack when one restriction does not match", () => {
    expect(
      matchesApplicability(
        {
          attack: {
            elements: ["pyro"],
            categories: ["skill"],
          },
        },
        makeContext(),
      ),
    ).toBe(false);
  });

  it("matches a specific attack id", () => {
    expect(
      matchesApplicability(
        {
          attack: {
            attackIds: ["test-burst"],
          },
        },
        makeContext(),
      ),
    ).toBe(true);
  });
});
