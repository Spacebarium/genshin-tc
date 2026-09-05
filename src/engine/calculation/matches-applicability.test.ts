import { describe, expect, it } from "vitest";

import { makeCharacter } from "@/engine/testing/make-character";
import type {
  AttackDamageInstance,
  AttackDefinition,
  DamageInstance,
  SpecialReactionProcDamageInstance,
  TransformativeReactionDamageInstance,
} from "../types/core";
import { matchesApplicability } from "./matches-applicability";

const pyroBurst: AttackDefinition = {
  id: "test-burst",
  name: "Test Burst",
  element: "pyro",
  category: "burst",
  damageFormula: {
    type: "standard",
  },
  baseDamageScalings: [],
};

const directLunarChargedAttack: AttackDefinition = {
  id: "direct-lunar-charged",
  name: "Direct Lunar-Charged",
  element: "electro",
  category: "skill",
  damageFormula: {
    type: "direct-special",
    reaction: "lunar-charged",
  },
  baseDamageScalings: [],
};

function makeContext(): AttackDamageInstance;
function makeContext<TInstance extends DamageInstance>(damage: TInstance): TInstance;
function makeContext(
  damage:
    | AttackDamageInstance
    | TransformativeReactionDamageInstance
    | SpecialReactionProcDamageInstance = {
    type: "attack",
    owner: { ...makeCharacter(), activeEffects: [] },
    definition: pyroBurst,
    element: "pyro",
    inputs: {},
  },
): DamageInstance {
  return damage;
}

describe("attack applicability", () => {
  it("matches when applicability is undefined", () => {
    expect(matchesApplicability(undefined, makeContext())).toBe(true);
  });

  it("matches an attack id", () => {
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

  it("rejects a different attack id", () => {
    expect(
      matchesApplicability(
        {
          attack: {
            attackIds: ["other"],
          },
        },
        makeContext(),
      ),
    ).toBe(false);
  });

  it("matches an attack element", () => {
    expect(
      matchesApplicability(
        {
          elements: ["pyro"],
          attack: {},
        },
        makeContext(),
      ),
    ).toBe(true);
  });

  it("matches an attack category", () => {
    expect(
      matchesApplicability(
        {
          attack: {
            categories: ["burst"],
          },
        },
        makeContext(),
      ),
    ).toBe(true);
  });

  it("matches an attack formula", () => {
    expect(
      matchesApplicability(
        {
          attack: {
            formulas: ["standard"],
          },
        },
        makeContext(),
      ),
    ).toBe(true);
  });

  it("requires all attack restrictions to match", () => {
    expect(
      matchesApplicability(
        {
          elements: ["pyro"],
          attack: {
            categories: ["burst"],
            formulas: ["standard"],
          },
        },
        makeContext(),
      ),
    ).toBe(true);

    expect(
      matchesApplicability(
        {
          elements: ["pyro"],
          attack: {
            categories: ["skill"],
            formulas: ["standard"],
          },
        },
        makeContext(),
      ),
    ).toBe(false);
  });

  it("rejects attack applicability for transformative damage", () => {
    expect(
      matchesApplicability(
        {
          elements: ["pyro"],
          attack: {},
        },
        makeContext({
          type: "transformative-reaction",
          owner: { ...makeCharacter(), activeEffects: [] },
          reaction: "overloaded",
          element: "pyro",
        }),
      ),
    ).toBe(false);
  });

  it("rejects attack applicability for indirect special reaction damage", () => {
    expect(
      matchesApplicability(
        {
          attack: {
            categories: ["burst"],
          },
        },
        makeContext({
          type: "special-reaction-proc",
          contributors: [],
          reaction: "lunar-charged",
          element: "electro",
        }),
      ),
    ).toBe(false);
  });

  it("matches a reaction on an attack", () => {
    expect(
      matchesApplicability(
        {
          reactions: ["vaporize"],
        },
        makeContext({
          type: "attack",
          owner: { ...makeCharacter(), activeEffects: [] },
          definition: pyroBurst,
          element: "pyro",
          reaction: "vaporize",
          inputs: {},
        }),
      ),
    ).toBe(true);
  });

  it("rejects reaction applicability when an attack has no reaction", () => {
    expect(
      matchesApplicability(
        {
          reactions: ["vaporize"],
        },
        makeContext(),
      ),
    ).toBe(false);
  });

  it("matches a transformative reaction", () => {
    expect(
      matchesApplicability(
        {
          reactions: ["hyperbloom"],
        },
        makeContext({
          type: "transformative-reaction",
          owner: { ...makeCharacter(), activeEffects: [] },
          reaction: "hyperbloom",
          element: "dendro",
        }),
      ),
    ).toBe(true);
  });

  it("matches an indirect special reaction", () => {
    expect(
      matchesApplicability(
        {
          reactions: ["lunar-charged"],
        },
        makeContext({
          type: "special-reaction-proc",
          contributors: [],
          reaction: "lunar-charged",
          element: "electro",
        }),
      ),
    ).toBe(true);
  });

  it("matches the reaction of a direct special attack", () => {
    expect(
      matchesApplicability(
        {
          reactions: ["lunar-charged"],
        },
        makeContext({
          type: "attack",
          owner: { ...makeCharacter(), activeEffects: [] },
          definition: directLunarChargedAttack,
          element: "electro",
          inputs: {},
        }),
      ),
    ).toBe(true);
  });

  it("requires both attack and reaction applicability to match", () => {
    const context = makeContext({
      type: "attack",
      owner: { ...makeCharacter(), activeEffects: [] },
      definition: pyroBurst,
      element: "pyro",
      reaction: "vaporize",
      inputs: {},
    });

    expect(
      matchesApplicability(
        {
          attack: {
            categories: ["burst"],
          },
          elements: ["pyro"],
          reactions: ["vaporize"],
        },
        context,
      ),
    ).toBe(true);

    expect(
      matchesApplicability(
        {
          attack: {
            categories: ["burst"],
          },
          elements: ["pyro"],
          reactions: ["melt"],
        },
        context,
      ),
    ).toBe(false);
  });
});

describe("character-group applicability", () => {
  it("matches everyone when no character groups are specified", () => {
    expect(matchesApplicability({}, makeContext())).toBe(true);
  });

  it("matches a member of the required group", () => {
    const context = makeContext();
    context.owner = { ...context.owner, characterGroups: ["hexerei"] };
    expect(matchesApplicability({ characterGroups: ["hexerei"] }, context)).toBe(true);
  });

  it("rejects a character outside the required group", () => {
    expect(matchesApplicability({ characterGroups: ["hexerei"] }, makeContext())).toBe(false);
  });

  it("uses OR semantics for multiple allowed groups", () => {
    const context = makeContext();
    context.owner = { ...context.owner, characterGroups: ["moonsign"] };
    expect(matchesApplicability({ characterGroups: ["hexerei", "moonsign"] }, context)).toBe(true);
  });
});
