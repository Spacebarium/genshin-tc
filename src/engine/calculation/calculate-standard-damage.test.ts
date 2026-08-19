import { describe, expect, it } from "vitest";

import type { StandardDamageInputs } from "@/engine/types/core";

import { calculateStandardDamage } from "./calculate-standard-damage";

function makeInputs(overrides: Partial<StandardDamageInputs> = {}): StandardDamageInputs {
  return {
    motionValueBaseDamage: 1000,
    baseDamageMultiplier: 1,
    additiveBaseDamage: 0,
    damageBonus: 0,
    critRate: 0,
    critDamage: 0,
    defenseMultiplier: 1,
    resistanceMultiplier: 1,
    amplifyingMultiplier: 1,
    ...overrides,
  };
}

describe("calculateStandardDamage", () => {
  it("calculates plain base damage", () => {
    const result = calculateStandardDamage(makeInputs());

    expect(result.nonCrit).toBe(1000);
    expect(result.crit).toBe(1000);
    expect(result.average).toBe(1000);
  });

  it("applies base damage multiplier before additive base damage", () => {
    const result = calculateStandardDamage(
      makeInputs({
        motionValueBaseDamage: 1000,
        baseDamageMultiplier: 1.5,
        additiveBaseDamage: 500,
      }),
    );

    expect(result.nonCrit).toBe(2000);
  });

  it("applies damage bonus", () => {
    const result = calculateStandardDamage(
      makeInputs({
        damageBonus: 0.5,
      }),
    );

    expect(result.nonCrit).toBe(1500);
  });

  it("applies defense and resistance multipliers", () => {
    const result = calculateStandardDamage(
      makeInputs({
        defenseMultiplier: 0.5,
        resistanceMultiplier: 0.9,
      }),
    );

    expect(result.nonCrit).toBeCloseTo(450);
  });

  it("applies amplifying multiplier", () => {
    const result = calculateStandardDamage(
      makeInputs({
        amplifyingMultiplier: 2,
      }),
    );

    expect(result.nonCrit).toBe(2000);
  });

  it("calculates crit damage", () => {
    const result = calculateStandardDamage(
      makeInputs({
        critDamage: 1.5,
      }),
    );

    expect(result.nonCrit).toBe(1000);
    expect(result.crit).toBe(2500);
  });

  it("calculates average damage from crit rate", () => {
    const result = calculateStandardDamage(
      makeInputs({
        critRate: 0.5,
        critDamage: 1,
      }),
    );

    expect(result.nonCrit).toBe(1000);
    expect(result.crit).toBe(2000);
    expect(result.average).toBe(1500);
  });

  it("caps effective crit rate at 100%", () => {
    const result = calculateStandardDamage(
      makeInputs({
        critRate: 1.5,
        critDamage: 1,
      }),
    );

    expect(result.average).toBe(2000);
  });

  it("floors effective crit rate at 0%", () => {
    const result = calculateStandardDamage(
      makeInputs({
        critRate: -0.5,
        critDamage: 1,
      }),
    );

    expect(result.average).toBe(1000);
  });

  it("combines all standard damage stages", () => {
    const result = calculateStandardDamage(
      makeInputs({
        motionValueBaseDamage: 1000,
        baseDamageMultiplier: 1.5,
        additiveBaseDamage: 500,
        damageBonus: 0.5,
        critRate: 0.5,
        critDamage: 1,
        defenseMultiplier: 0.5,
        resistanceMultiplier: 0.9,
        amplifyingMultiplier: 2,
      }),
    );

    // Base:
    // 1000 * 1.5 + 500 = 2000
    //
    // Non-crit:
    // 2000 * 1.5 * 0.5 * 0.9 * 2 = 2700
    //
    // Crit:
    // 2700 * 2 = 5400
    //
    // Average:
    // 2700 * (1 + 0.5 * 1) = 4050

    expect(result.nonCrit).toBeCloseTo(2700);
    expect(result.crit).toBeCloseTo(5400);
    expect(result.average).toBeCloseTo(4050);
  });
});
