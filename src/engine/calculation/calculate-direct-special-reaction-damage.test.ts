import { describe, expect, it } from "vitest";

import type { DirectSpecialReactionDamageInputs } from "@/engine/types/core";

import { calculateDirectSpecialReactionDamage } from "./calculate-direct-special-reaction-damage";

function makeInputs(
  overrides: Partial<DirectSpecialReactionDamageInputs> = {},
): DirectSpecialReactionDamageInputs {
  return {
    baseDamage: 1000,
    reactionCoefficient: 3,
    emBonus: 0,
    reactionBonus: 0,
    reactionBaseDamageBonus: 0,
    reactionAdditiveBaseDamage: 0,
    elevation: 1,
    critRate: 0.5,
    critDamage: 1,
    defenseMultiplier: 1,
    resistanceMultiplier: 1,
    ...overrides,
  };
}

describe("calculateDirectSpecialReactionDamage", () => {
  it("calculates plain direct special reaction damage", () => {
    const result = calculateDirectSpecialReactionDamage(makeInputs());

    expect(result.nonCritHit).toBe(3000);
    expect(result.critHit).toBe(6000);
    expect(result.averageHit).toBe(4500);
    expect(result.breakdown).toEqual([]);
  });

  it("applies all direct special reaction formula channels", () => {
    const result = calculateDirectSpecialReactionDamage(
      makeInputs({
        baseDamage: 1000,
        reactionCoefficient: 1.6,
        emBonus: 0.2,
        reactionBonus: 0.3,
        reactionBaseDamageBonus: 0.25,
        reactionAdditiveBaseDamage: 100,
        elevation: 1.2,
        critRate: 0.4,
        critDamage: 1.5,
        defenseMultiplier: 0.9,
        resistanceMultiplier: 0.8,
      }),
    );

    const baseDamage = 1.6 * 1000 * 1.25 * 1.5 + 100;
    const nonCrit = baseDamage * 1.2 * 0.9 * 0.8;

    expect(result.nonCritHit).toBeCloseTo(nonCrit);
    expect(result.critHit).toBeCloseTo(nonCrit * 2.5);
    expect(result.averageHit).toBeCloseTo(nonCrit * (1 + 0.4 * 1.5));
  });

  it("applies reaction additive base damage after reaction bonus multipliers", () => {
    const result = calculateDirectSpecialReactionDamage(
      makeInputs({
        baseDamage: 100,
        reactionCoefficient: 2,
        reactionBaseDamageBonus: 1,
        emBonus: 1,
        reactionAdditiveBaseDamage: 50,
        elevation: 2,
        critRate: 0,
        defenseMultiplier: 1,
        resistanceMultiplier: 1,
      }),
    );

    const expected = (2 * 100 * 2 * 2 + 50) * 2;

    expect(result.nonCritHit).toBe(expected);
  });

  it("clamps crit rate above one", () => {
    const result = calculateDirectSpecialReactionDamage(
      makeInputs({
        critRate: 2,
        critDamage: 1.5,
      }),
    );

    expect(result.averageHit).toBe(result.critHit);
  });

  it("clamps crit rate below zero", () => {
    const result = calculateDirectSpecialReactionDamage(
      makeInputs({
        critRate: -1,
        critDamage: 1.5,
      }),
    );

    expect(result.averageHit).toBe(result.nonCritHit);
  });
});
