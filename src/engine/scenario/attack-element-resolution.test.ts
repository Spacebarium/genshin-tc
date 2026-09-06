import { describe, expect, it } from "vitest";

import { constellation, eq, gte, inputToggle } from "@/engine/expression";
import { makeCharacter } from "@/engine/testing/make-character";
import type { Attack, CharacterState, EffectDefinition } from "@/engine/types/core";

import { resolveAttackElement, resolveScenarioStateAt } from "./scenario-calculation";
import type { EffectPeriod, Hit, Scenario } from "./types";

const attack: Attack = {
  definition: {
    id: "normal-1",
    name: "Normal Attack 1",
    element: "physical",
    category: "normal",
    damageFormula: { type: "standard" },
    baseDamageScalings: [],
  },
  inputs: {},
};

function effect(id: string, definition: EffectDefinition, providerId = "provider"): EffectPeriod {
  return { id, definition, providerId, inputs: {}, startsAt: 0, endsAt: 10 };
}

function override(
  id: string,
  element: "cryo" | "pyro" | "geo" | "anemo",
  nonOverridable = false,
): EffectPeriod {
  return effect(id, {
    id: `${id}-definition`,
    name: id,
    recipient: "party",
    elementOverrides: [{ element, ...(nonOverridable ? { nonOverridable: true as const } : {}) }],
  });
}

function setup(effects: readonly EffectPeriod[], selection?: string | null) {
  const owner = makeCharacter("owner");
  const provider = { ...makeCharacter("provider"), constellation: 6 };
  const hit: Hit = {
    id: "hit",
    ownerId: owner.id,
    at: 5,
    attack,
    ...(selection !== undefined ? { elementOverrideEffectId: selection } : {}),
  };
  const scenario: Scenario = {
    duration: 10,
    characters: [owner, provider],
    onField: [{ from: 0, characterId: owner.id }],
    hits: [hit],
    snapshots: [],
    effects,
    transformativeReactions: [],
    specialReactionProcs: [],
    enemy: { level: 90, resistances: {} },
  };
  const context = resolveScenarioStateAt(scenario, hit.at);
  const state = context.party.find(({ id }) => id === owner.id)! as CharacterState;
  return { scenario, hit, state };
}

function resolve(effects: readonly EffectPeriod[], selection?: string | null) {
  const { scenario, hit, state } = setup(effects, selection);
  return resolveAttackElement(scenario, hit, state);
}

describe("scenario attack element resolution", () => {
  it("uses the intrinsic element without an applicable override", () => {
    expect(resolve([])).toBe("physical");
  });

  it("automatically resolves one or multiple same-element overrides", () => {
    expect(resolve([override("cryo-1", "cryo")])).toBe("cryo");
    expect(resolve([override("cryo-1", "cryo"), override("cryo-2", "cryo")])).toBe("cryo");
  });

  it("requires a period selection for distinct overridable elements", () => {
    const effects = [override("cryo", "cryo"), override("pyro", "pyro")];
    expect(() => resolve(effects)).toThrow("multiple active element overrides");
    expect(resolve(effects, null)).toBe("physical");
    expect(resolve(effects, "cryo")).toBe("cryo");
    expect(resolve(effects, "pyro")).toBe("pyro");
    expect(() => resolve(effects, "stale")).toThrow("multiple active element overrides");
  });

  it("gives non-overridable elements precedence and rejects forced conflicts", () => {
    expect(resolve([override("geo", "geo", true), override("cryo", "cryo")])).toBe("geo");
    expect(() => resolve([override("geo", "geo", true), override("anemo", "anemo", true)])).toThrow(
      "Conflicting non-overridable element overrides",
    );
  });

  it("rejects multiple applicable elements from one period", () => {
    const malformed = effect("bad", {
      id: "bad-definition",
      name: "bad",
      recipient: "party",
      elementOverrides: [{ element: "cryo" }, { element: "pyro" }],
    });
    expect(() => resolve([malformed])).toThrow("produces multiple element overrides");
  });

  it("uses expression gates, applicability, and live hit time", () => {
    const gated = effect("gated", {
      id: "gated-definition",
      name: "gated",
      recipient: "party",
      inputs: [{ type: "toggle", key: "enabled", label: "Enabled" }],
      elementOverrides: [
        {
          element: eq(
            inputToggle("enabled"),
            true,
            gte(constellation("effect-owner"), 6, "cryo", undefined),
            undefined,
          ),
          appliesTo: { attackIds: ["normal-1"], categories: ["normal"], formulas: ["standard"] },
        },
      ],
    });
    const enabled = { ...gated, inputs: { enabled: true } };
    expect(resolve([enabled])).toBe("cryo");
    expect(resolve([{ ...gated, inputs: { enabled: false } }])).toBe("physical");
    expect(resolve([{ ...enabled, endsAt: 5 }])).toBe("physical");
  });
});
