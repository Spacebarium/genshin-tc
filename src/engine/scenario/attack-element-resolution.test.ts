import { describe, expect, it } from "vitest";

import type { DamageElement } from "@/engine/constants/elements";
import { bennettSheet } from "@/engine/sheets/characters/bennett";
import { makeCharacter } from "@/engine/testing/make-character";
import type {
  Attack,
  CharacterState,
  EffectDefinition,
  ElementOverride,
  WeaponType,
} from "@/engine/types/core";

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
  element: DamageElement,
  options: Omit<ElementOverride, "element"> = {},
): EffectPeriod {
  return effect(id, {
    id: `${id}-definition`,
    name: id,
    recipient: "party",
    elementOverride: { element, ...options },
  });
}

function setup(
  effects: readonly EffectPeriod[],
  selection?: string | null,
  providerConstellation = 6,
  ownerWeaponType: WeaponType = "sword",
) {
  const owner = { ...makeCharacter("owner"), weaponType: ownerWeaponType };
  const provider = { ...makeCharacter("provider"), constellation: providerConstellation };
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

function resolve(
  effects: readonly EffectPeriod[],
  selection?: string | null,
  providerConstellation = 6,
  ownerWeaponType: WeaponType = "sword",
) {
  const { scenario, hit, state } = setup(
    effects,
    selection,
    providerConstellation,
    ownerWeaponType,
  );
  return resolveAttackElement(scenario, hit, state);
}

describe("scenario attack element resolution", () => {
  it("uses a fixed overridable infusion", () => {
    expect(resolve([override("cryo", "cryo")])).toBe("cryo");
  });

  it("uses a fixed non-overridable conversion", () => {
    expect(
      resolve([override("geo", "geo", { nonOverridable: true })], undefined, 6, "catalyst"),
    ).toBe("geo");
  });

  it("gates an override by the provider's constellation", () => {
    const c6 = override("c6", "pyro", { minConstellation: 6 });
    expect(resolve([c6], undefined, 5)).toBe("physical");
    expect(resolve([c6], undefined, 6)).toBe("pyro");
  });

  it("regresses Bennett C6 infusion gating", () => {
    const field = effect("bennett-field", bennettSheet.effects[0]);
    expect(resolve([field], undefined, 5)).toBe("physical");
    expect(resolve([field], undefined, 6)).toBe("pyro");
  });

  it("filters overrides by attack applicability and active time", () => {
    const skillOnly = override("skill-only", "cryo", {
      appliesTo: { categories: ["skill"] },
    });
    const normalOnly = override("normal-only", "cryo", {
      appliesTo: { categories: ["normal"] },
    });
    expect(resolve([skillOnly])).toBe("physical");
    expect(resolve([normalOnly])).toBe("cryo");
    expect(resolve([{ ...override("expired", "cryo"), endsAt: 5 }])).toBe("physical");
  });

  it("requires explicit selection between simultaneous overridable effects", () => {
    const effects = [override("cryo", "cryo"), override("pyro", "pyro")];
    expect(() => resolve(effects)).toThrow("multiple active element overrides");
    expect(resolve(effects, null)).toBe("physical");
    expect(resolve(effects, "cryo")).toBe("cryo");
    expect(resolve(effects, "pyro")).toBe("pyro");
    expect(() => resolve(effects, "stale")).toThrow("multiple active element overrides");
  });

  it("gives a non-overridable override precedence", () => {
    expect(
      resolve([override("geo", "geo", { nonOverridable: true }), override("cryo", "cryo")]),
    ).toBe("geo");
  });

  it("rejects conflicting non-overridable overrides", () => {
    expect(() =>
      resolve([
        override("geo", "geo", { nonOverridable: true }),
        override("anemo", "anemo", { nonOverridable: true }),
      ]),
    ).toThrow("Conflicting non-overridable element overrides");
  });
});
