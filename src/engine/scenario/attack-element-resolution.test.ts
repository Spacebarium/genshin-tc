import { describe, expect, it } from "vitest";

import type { DamageElement } from "@/engine/constants/elements";
import { bennettSheet } from "@/engine/sheets/characters/bennett";
import type { CharacterKey } from "@/engine/sheets/generated-data";
import { makeCharacter } from "@/engine/testing/make-character";
import type {
  Attack,
  CharacterBuild,
  EffectDefinition,
  ElementOverride,
  WeaponType,
} from "@/engine/types/core";

import { resolveAttackElement, resolveScenarioStateAt } from "./scenario-calculation";
import type { EffectPeriod, Hit, Scenario, ScenarioCharacter } from "./types";

const OWNER_KEY: CharacterKey = "diluc";
const PROVIDER_KEY: CharacterKey = "lisa";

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

function scenarioCharacter(
  build: CharacterBuild,
  overrides: Partial<Omit<ScenarioCharacter, "build">> = {},
): ScenarioCharacter {
  return {
    build,
    hits: [],
    snapshots: [],
    effects: [],
    transformativeReactions: [],
    ...overrides,
  };
}

function effect(id: string, definition: EffectDefinition): EffectPeriod {
  return { id, definition, inputs: {}, startsAt: 0, endsAt: 10 };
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
  options: {
    selection?: string | null;
    providerKey?: CharacterKey;
    providerConstellation?: number;
    ownerWeaponType?: WeaponType;
  } = {},
) {
  const {
    selection,
    providerKey = PROVIDER_KEY,
    providerConstellation = 6,
    ownerWeaponType = "sword",
  } = options;
  const ownerKey = OWNER_KEY;
  const ownerBuild = { ...makeCharacter(ownerKey), weaponType: ownerWeaponType };
  const providerBuild = { ...makeCharacter(providerKey), constellation: providerConstellation };

  const hit: Hit = {
    id: "hit",
    at: 5,
    attack,
    ...(selection !== undefined ? { elementOverrideEffectId: selection } : {}),
  };

  const characters: Partial<Record<CharacterKey, ScenarioCharacter>> = {
    [ownerKey]: scenarioCharacter(ownerBuild, { hits: [hit] }),
    [providerKey]: scenarioCharacter(providerBuild, { effects }),
  };

  const scenario: Scenario = {
    duration: 10,
    characters,
    globalEffects: [],
    specialReactionProcs: [],
    onField: [{ from: 0, character: ownerKey }],
    enemy: { level: 90, resistances: {} },
  };

  const context = resolveScenarioStateAt(scenario, hit.at);
  const state = context.characters[ownerKey]!;
  return { scenario, hit, state, ownerKey };
}

function resolve(
  effects: readonly EffectPeriod[],
  selection?: string | null,
  providerConstellation = 6,
  ownerWeaponType: WeaponType = "sword",
  providerKey: CharacterKey = PROVIDER_KEY,
) {
  const { scenario, hit, state, ownerKey } = setup(effects, {
    selection,
    providerConstellation,
    ownerWeaponType,
    providerKey,
  });
  return resolveAttackElement(scenario, hit, ownerKey, state).element;
}

function resolveFull(
  effects: readonly EffectPeriod[],
  selection?: string | null,
  providerConstellation = 6,
  ownerWeaponType: WeaponType = "sword",
  providerKey: CharacterKey = PROVIDER_KEY,
) {
  const { scenario, hit, state, ownerKey } = setup(effects, {
    selection,
    providerConstellation,
    ownerWeaponType,
    providerKey,
  });
  return resolveAttackElement(scenario, hit, ownerKey, state);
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
    expect(resolve([field], undefined, 5, "sword", "bennett")).toBe("physical");
    expect(resolve([field], undefined, 6, "sword", "bennett")).toBe("pyro");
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

describe("resolveAttackElement provenance", () => {
  it("reports an auto-resolved single overridable infusion", () => {
    const resolved = resolveFull([override("cryo", "cryo")]);

    expect(resolved.element).toBe("cryo");
    expect(resolved.override?.effectPeriodId).toBe("cryo");
    expect(resolved.override?.nonOverridable).toBe(false);
  });

  it("reports a forced non-overridable conversion", () => {
    const resolved = resolveFull(
      [override("geo", "geo", { nonOverridable: true })],
      undefined,
      6,
      "catalyst",
    );

    expect(resolved.element).toBe("geo");
    expect(resolved.override?.effectPeriodId).toBe("geo");
    expect(resolved.override?.nonOverridable).toBe(true);
  });

  it("reports no override when the base element is used", () => {
    expect(resolveFull([{ ...override("expired", "cryo"), endsAt: 5 }]).override).toBeUndefined();
  });

  it("reports the explicitly selected override among several", () => {
    const effects = [override("cryo", "cryo"), override("pyro", "pyro")];

    expect(resolveFull(effects, "pyro").override?.effectPeriodId).toBe("pyro");
    expect(resolveFull(effects, null).override).toBeUndefined();
  });
});
