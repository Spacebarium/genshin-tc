import { describe, expect, it } from "vitest";

import type { IndirectSpecialReactionContributionResult } from "@/engine/types/core";

import {
  aggregateIndirectSpecialReactionDamage,
  INDIRECT_SPECIAL_CONTRIBUTION_WEIGHTS,
} from "./aggregate-indirect-special-reaction-damage";

function contribution(
  nonCrit: number,
  crit: number,
  critRate: number,
): IndirectSpecialReactionContributionResult {
  return {
    nonCrit,
    crit,
    critRate,
  };
}

describe("aggregateIndirectSpecialReactionDamage", () => {
  it("uses the canonical indirect contribution weights", () => {
    expect(INDIRECT_SPECIAL_CONTRIBUTION_WEIGHTS).toEqual([0.6, 0.3, 0.05, 0.05]);
  });

  it("applies only the first weight for one contributor", () => {
    const result = aggregateIndirectSpecialReactionDamage([contribution(100, 200, 0.5)]);

    expect(result.nonCrit).toBe(60);
    expect(result.crit).toBe(120);

    // 50% × 60 + 50% × 120
    expect(result.average).toBe(90);
  });

  it("ranks contributors from highest damage to lowest", () => {
    const result = aggregateIndirectSpecialReactionDamage([
      contribution(100, 200, 0),
      contribution(300, 600, 0),
      contribution(200, 400, 0),
    ]);

    // 300 × 0.60
    // 200 × 0.30
    // 100 × 0.05
    expect(result.nonCrit).toBe(245);
  });

  it("does not renormalize weights when fewer than four contributors exist", () => {
    const result = aggregateIndirectSpecialReactionDamage([
      contribution(200, 400, 0),
      contribution(100, 200, 0),
    ]);

    // 200 × 0.60
    // 100 × 0.30
    //
    // The unused 0.05 + 0.05
    // is not redistributed.
    expect(result.nonCrit).toBe(150);
  });

  it("applies all four contribution weights", () => {
    const result = aggregateIndirectSpecialReactionDamage([
      contribution(100, 200, 0),
      contribution(400, 800, 0),
      contribution(200, 400, 0),
      contribution(300, 600, 0),
    ]);

    // 400 × 0.60 = 240
    // 300 × 0.30 =  90
    // 200 × 0.05 =  10
    // 100 × 0.05 =   5
    expect(result.nonCrit).toBe(345);
  });

  it("calculates nonCrit with every contributor using their non-crit value", () => {
    const result = aggregateIndirectSpecialReactionDamage([
      contribution(100, 500, 0.5),
      contribution(200, 300, 0.5),
    ]);

    // rank:
    // 200 × 0.60
    // 100 × 0.30
    expect(result.nonCrit).toBe(150);
  });

  it("calculates crit with every contributor using their crit value", () => {
    const result = aggregateIndirectSpecialReactionDamage([
      contribution(100, 500, 0.5),
      contribution(200, 300, 0.5),
    ]);

    // rank changes:
    // 500 × 0.60
    // 300 × 0.30
    expect(result.crit).toBe(390);
  });

  it("equals nonCrit when every contributor has zero crit rate", () => {
    const result = aggregateIndirectSpecialReactionDamage([
      contribution(100, 300, 0),
      contribution(150, 250, 0),
    ]);

    expect(result.average).toBe(result.nonCrit);
  });

  it("equals crit when every contributor has 100% crit rate", () => {
    const result = aggregateIndirectSpecialReactionDamage([
      contribution(100, 300, 1),
      contribution(150, 250, 1),
    ]);

    expect(result.average).toBe(result.crit);
  });

  it("calculates exact average when crit outcomes change contributor ranking", () => {
    const result = aggregateIndirectSpecialReactionDamage([
      contribution(100, 300, 0.5),
      contribution(150, 200, 0.5),
    ]);

    /*
     * Four equally likely states:
     *
     * A NC, B NC:
     *   150 × .60 + 100 × .30
     *   = 120
     *
     * A C, B NC:
     *   300 × .60 + 150 × .30
     *   = 225
     *
     * A NC, B C:
     *   200 × .60 + 100 × .30
     *   = 150
     *
     * A C, B C:
     *   300 × .60 + 200 × .30
     *   = 240
     *
     * average =
     *   (120 + 225 + 150 + 240) / 4
     *   = 183.75
     */

    expect(result.nonCrit).toBe(120);
    expect(result.crit).toBe(240);
    expect(result.average).toBe(183.75);
  });

  it("uses each crit state's actual probability", () => {
    const result = aggregateIndirectSpecialReactionDamage([
      contribution(100, 300, 0.25),
      contribution(150, 200, 0.75),
    ]);

    /*
     * NN:
     * P = .75 × .25 = .1875
     * damage = 120
     *
     * CN:
     * P = .25 × .25 = .0625
     * damage = 225
     *
     * NC:
     * P = .75 × .75 = .5625
     * damage = 150
     *
     * CC:
     * P = .25 × .75 = .1875
     * damage = 240
     */

    const expected = 0.1875 * 120 + 0.0625 * 225 + 0.5625 * 150 + 0.1875 * 240;

    expect(result.average).toBeCloseTo(expected);
  });

  it("supports four contributors with independent crit outcomes", () => {
    const result = aggregateIndirectSpecialReactionDamage([
      contribution(100, 200, 0),
      contribution(200, 400, 1),
      contribution(300, 600, 0),
      contribution(400, 800, 1),
    ]);

    /*
     * Realized values are deterministic:
     *
     * A = 100
     * B = 400
     * C = 300
     * D = 800
     *
     * Ranked:
     * 800 × .60 = 480
     * 400 × .30 = 120
     * 300 × .05 = 15
     * 100 × .05 = 5
     */
    expect(result.average).toBe(620);
  });

  it("returns an empty breakdown", () => {
    const result = aggregateIndirectSpecialReactionDamage([contribution(100, 200, 0.5)]);

    expect(result.breakdown).toEqual([]);
  });

  it("rejects zero contributors", () => {
    expect(() => aggregateIndirectSpecialReactionDamage([])).toThrow(
      "Expected at least 1 indirect special reaction contributor",
    );
  });

  it("rejects more than four contributors", () => {
    const contributors = [
      contribution(100, 200, 0.5),
      contribution(100, 200, 0.5),
      contribution(100, 200, 0.5),
      contribution(100, 200, 0.5),
      contribution(100, 200, 0.5),
    ];

    expect(() => aggregateIndirectSpecialReactionDamage(contributors)).toThrow(
      "Expected at most 4 indirect special reaction contributors",
    );
  });
});
