import { describe, expect, it } from "vitest";

import type { TransformativeReactionDamageInputs } from "@/engine/types/core";

import { calculateTransformativeReactionDamage } from "./calculate-transformative-reaction-damage";

function makeInputs(
  overrides: Partial<TransformativeReactionDamageInputs> = {},
): TransformativeReactionDamageInputs {
  return {
    levelMultiplier: 100,
    reactionCoefficient: 3,
    emBonus: 0,
    reactionBonus: 0,
    reactionAdditiveBaseDamage: 0,
    critRate: 0,
    critDamage: 0,
    defenseMultiplier: 1,
    resistanceMultiplier: 1,
    ...overrides,
  };
}

describe("calculateTransformativeReactionDamage", () => {
  it("calculates base transformative damage", () => {
    const result = calculateTransformativeReactionDamage(makeInputs());

    expect(result.nonCritHit).toBe(300);
    expect(result.critHit).toBe(300);
    expect(result.averageHit).toBe(300);
  });

  it("applies EM bonus and reaction bonus", () => {
    const result = calculateTransformativeReactionDamage(
      makeInputs({
        emBonus: 0.5,
        reactionBonus: 0.2,
      }),
    );

    expect(result.nonCritHit).toBeCloseTo(3 * 100 * 1.7);
  });

  it("adds reaction additive base damage after reaction scaling", () => {
    const result = calculateTransformativeReactionDamage(
      makeInputs({
        reactionAdditiveBaseDamage: 50,
      }),
    );

    expect(result.nonCritHit).toBe(350);
  });

  it("applies defense and resistance multipliers", () => {
    const result = calculateTransformativeReactionDamage(
      makeInputs({
        defenseMultiplier: 0.99999,
        resistanceMultiplier: 0.9,
      }),
    );

    expect(result.nonCritHit).toBeCloseTo(300 * 0.99999 * 0.9);
  });

  it("calculates transformative reaction crit", () => {
    const result = calculateTransformativeReactionDamage(
      makeInputs({
        critRate: 0.25,
        critDamage: 1,
      }),
    );

    expect(result.nonCritHit).toBe(300);
    expect(result.critHit).toBe(600);
    expect(result.averageHit).toBe(375);
  });

  it("clamps crit rate below zero", () => {
    const result = calculateTransformativeReactionDamage(
      makeInputs({
        critRate: -1,
        critDamage: 1,
      }),
    );

    expect(result.averageHit).toBe(300);
  });

  it("clamps crit rate above one", () => {
    const result = calculateTransformativeReactionDamage(
      makeInputs({
        critRate: 2,
        critDamage: 1,
      }),
    );

    expect(result.averageHit).toBe(600);
  });
});
