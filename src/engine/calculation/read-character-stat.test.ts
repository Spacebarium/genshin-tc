import { describe, expect, it } from "vitest";

import type { CharacterPropertyKey, CharacterState, CharacterStatKey } from "@/engine/types/core";
import { DAMAGE_ELEMENTS } from "@/engine/constants/elements";
import { makeCharacter } from "@/engine/testing/make-character";
import {
  readCharacterProperty,
  readElementDamageBonus,
} from "@/engine/calculation/read-character-stat";
import { createStatResolver } from "@/engine/calculation/stat-resolver";

function makeState(properties: Partial<Record<CharacterPropertyKey, number>> = {}): CharacterState {
  return makeCharacter("test", {
    baseHp: 10_000,
    flatHp: 0,
    hpPercent: 0,

    baseAtk: 900,
    flatAtk: 300,
    atkPercent: 0.5,

    baseDef: 700,
    flatDef: 0,
    defPercent: 0,

    em: 0,
    critRate: 0.05,
    critDamage: 0.5,
    energyRecharge: 1,
    healingBonus: 0,

    physicalDamageBonus: 0,
    anemoDamageBonus: 0,
    cryoDamageBonus: 0,
    dendroDamageBonus: 0,
    electroDamageBonus: 0,
    geoDamageBonus: 0,
    hydroDamageBonus: 0,
    pyroDamageBonus: 0,

    ...properties,
  });
}

function readCharacterStat(character: CharacterState, stat: CharacterStatKey): number {
  const owner = { character, activeEffects: [] };
  const evaluation = {
    party: [owner],
    teamEffects: [],
    instance: {
      owner,
      damage: {
        type: "attack" as const,
        definition: {
          id: "test",
          name: "Test",
          element: "physical" as const,
          category: "normal" as const,
          damageFormula: { type: "standard" as const },
          baseDamageScalings: [],
        },
        element: "physical" as const,
        inputs: {},
      },
    },
    enemy: { level: 90, resistances: {} },
  };

  return createStatResolver(evaluation).read(evaluation.party[0], stat);
}

describe("readCharacterProperty", () => {
  it("reads a materialized property directly", () => {
    const state = makeState({ baseAtk: 1234 });

    expect(readCharacterProperty(state, "baseAtk")).toBe(1234);
    expect(readCharacterProperty(state, "pyroDamageBonus")).toBe(0);
  });
});

describe("readCharacterStat", () => {
  it("reads base ATK without including ATK% or flat ATK", () => {
    const state = makeState();

    expect(readCharacterStat(state, "baseAtk")).toBe(900);
  });

  it("derives total ATK from base ATK, ATK%, and flat ATK", () => {
    const state = makeState();

    // 900 * (1 + 0.5) + 300
    expect(readCharacterStat(state, "atk")).toBe(1650);
  });

  it("changing flat ATK changes total ATK but not base ATK", () => {
    const before = makeState({ flatAtk: 300 });
    const after = makeState({ flatAtk: 800 });

    expect(readCharacterStat(before, "baseAtk")).toBe(900);
    expect(readCharacterStat(after, "baseAtk")).toBe(900);

    expect(readCharacterStat(before, "atk")).toBe(1650);
    expect(readCharacterStat(after, "atk")).toBe(2150);
  });

  it("changing ATK% changes total ATK but not base ATK", () => {
    const before = makeState({ atkPercent: 0.5 });
    const after = makeState({ atkPercent: 1.5 });

    expect(readCharacterStat(before, "baseAtk")).toBe(900);
    expect(readCharacterStat(after, "baseAtk")).toBe(900);

    expect(readCharacterStat(before, "atk")).toBe(1650);
    expect(readCharacterStat(after, "atk")).toBe(2550);
  });

  it("derives total HP from base HP, HP%, and flat HP", () => {
    const state = makeState({ hpPercent: 0.2, flatHp: 500 });

    // 10000 * (1 + 0.2) + 500
    expect(readCharacterStat(state, "hp")).toBe(12500);
  });

  it("derives total DEF from base DEF, DEF%, and flat DEF", () => {
    const state = makeState({ defPercent: 0.25, flatDef: 200 });

    // 700 * (1 + 0.25) + 200
    expect(readCharacterStat(state, "def")).toBe(1075);
  });

  it.each([
    ["em", 80],
    ["critRate", 0.2],
    ["critDamage", 1.4],
    ["energyRecharge", 1.2],
    ["healingBonus", 0.15],
    ["baseHp", 9999],
    ["baseDef", 555],
  ] as const)("reads %s directly from properties", (stat, value) => {
    const state = makeState({ [stat]: value });

    expect(readCharacterStat(state, stat)).toBe(value);
  });
});

describe("readElementDamageBonus", () => {
  it.each(DAMAGE_ELEMENTS)("maps %s to a stored damage bonus property", (element) => {
    const state = makeState();

    expect(readElementDamageBonus(state, element)).toBe(0);
  });

  it("reads the correct stored property per element", () => {
    const state = makeState({
      physicalDamageBonus: 0.1,
      pyroDamageBonus: 0.2,
      hydroDamageBonus: 0.3,
    });

    expect(readElementDamageBonus(state, "physical")).toBe(0.1);
    expect(readElementDamageBonus(state, "pyro")).toBe(0.2);
    expect(readElementDamageBonus(state, "hydro")).toBe(0.3);
    expect(readElementDamageBonus(state, "cryo")).toBe(0);
  });
});
