import { describe, expect, it } from "vitest";

import type { IndirectSpecialReactionDamageInputs } from "@/engine/types/core";

import { calculateIndirectSpecialReactionContribution } from "./calculate-indirect-special-reaction-contribution";

function makeInputs(
  overrides: Partial<IndirectSpecialReactionDamageInputs> = {},
): IndirectSpecialReactionDamageInputs {
  return {
    levelMultiplier: 1000,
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

describe("calculateIndirectSpecialReactionContribution", () => {
  it("calculates a plain indirect special reaction contribution", () => {
    const result = calculateIndirectSpecialReactionContribution(makeInputs());

    expect(result.nonCrit).toBe(3000);
    expect(result.crit).toBe(6000);
    expect(result.critRate).toBe(0.5);
  });

  it("applies reaction base damage bonus multiplicatively to the level-scaled base", () => {
    const result = calculateIndirectSpecialReactionContribution(
      makeInputs({
        reactionBaseDamageBonus: 0.5,
      }),
    );

    expect(result.nonCrit).toBe(4500);
  });

  it("adds EM bonus and reaction bonus together", () => {
    const result = calculateIndirectSpecialReactionContribution(
      makeInputs({
        emBonus: 0.4,
        reactionBonus: 0.2,
      }),
    );

    expect(result.nonCrit).toBe(4800);
  });

  it("applies reaction additive base damage after multiplicative reaction scaling", () => {
    const result = calculateIndirectSpecialReactionContribution(
      makeInputs({
        reactionAdditiveBaseDamage: 500,
      }),
    );

    expect(result.nonCrit).toBe(3500);
  });

  it("applies elevation after base damage calculation", () => {
    const result = calculateIndirectSpecialReactionContribution(
      makeInputs({
        elevation: 1.25,
      }),
    );

    expect(result.nonCrit).toBe(3750);
  });

  it("applies defense and resistance multipliers", () => {
    const result = calculateIndirectSpecialReactionContribution(
      makeInputs({
        defenseMultiplier: 0.8,
        resistanceMultiplier: 0.9,
      }),
    );

    expect(result.nonCrit).toBeCloseTo(2160);
  });

  it("calculates crit damage from the final non-crit contribution", () => {
    const result = calculateIndirectSpecialReactionContribution(
      makeInputs({
        critDamage: 1.5,
      }),
    );

    expect(result.nonCrit).toBe(3000);
    expect(result.crit).toBe(7500);
  });

  it("clamps crit rate below zero", () => {
    const result = calculateIndirectSpecialReactionContribution(
      makeInputs({
        critRate: -0.25,
      }),
    );

    expect(result.critRate).toBe(0);
  });

  it("clamps crit rate above one", () => {
    const result = calculateIndirectSpecialReactionContribution(
      makeInputs({
        critRate: 1.25,
      }),
    );

    expect(result.critRate).toBe(1);
  });

  it("combines all formula terms in the correct order", () => {
    const result = calculateIndirectSpecialReactionContribution(
      makeInputs({
        levelMultiplier: 2000,
        reactionCoefficient: 3,
        reactionBaseDamageBonus: 0.25,
        emBonus: 0.5,
        reactionBonus: 0.2,
        reactionAdditiveBaseDamage: 400,
        elevation: 1.1,
        defenseMultiplier: 0.8,
        resistanceMultiplier: 0.9,
        critRate: 0.6,
        critDamage: 1.4,
      }),
    );

    const baseDamage = 3 * 2000 * 1.25 * 1.7 + 400;
    const nonCrit = baseDamage * 1.1 * 0.8 * 0.9;

    expect(result.nonCrit).toBeCloseTo(nonCrit);
    expect(result.crit).toBeCloseTo(nonCrit * 2.4);
    expect(result.critRate).toBe(0.6);
  });
});
