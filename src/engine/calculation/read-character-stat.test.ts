import { describe, expect, it } from "vitest";

import type { CharacterCalculationState } from "@/engine/types/core";
import { readCharacterStat } from "@/engine/calculation/read-character-stat";

function makeState(
  overrides: Partial<CharacterCalculationState["stats"]> = {},
): CharacterCalculationState {
  return {
    stats: {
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

      ...overrides,
    },

    damageBonuses: {
      all: 0,
      byElement: {},
      byCategory: {},
    },

    reactionBonuses: {},

    reactionAdditiveBaseDamage: {},

    transformativeReactionCrit: {
      critRate: {},
      critDamage: {},
    },

    specialReactions: {
      baseDamageBonuses: {},
      elevation: {
        all: 0,
        byReaction: {},
      },
    },
  };
}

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
    const before = makeState({
      flatAtk: 300,
    });

    const after = makeState({
      flatAtk: 800,
    });

    expect(readCharacterStat(before, "baseAtk")).toBe(900);
    expect(readCharacterStat(after, "baseAtk")).toBe(900);

    expect(readCharacterStat(before, "atk")).toBe(1650);
    expect(readCharacterStat(after, "atk")).toBe(2150);
  });

  it("changing ATK% changes total ATK but not base ATK", () => {
    const before = makeState({
      atkPercent: 0.5,
    });

    const after = makeState({
      atkPercent: 1.5,
    });

    expect(readCharacterStat(before, "baseAtk")).toBe(900);
    expect(readCharacterStat(after, "baseAtk")).toBe(900);

    expect(readCharacterStat(before, "atk")).toBe(1650);
    expect(readCharacterStat(after, "atk")).toBe(2550);
  });
});
