import { describe, expect, it } from "vitest";

import { makeCharacter } from "@/engine/testing/make-character";
import type { AttackDamageInstance, CharacterState, EvaluationContext } from "@/engine/types/core";

import { buildStandardDamageInputs } from "./build-standard-damage-inputs";
import { resolveActiveContributions } from "./resolve-active-contributions";
import { createStatResolver, statsForCharacter } from "./stat-resolver";

function character(id: string, atk: number, em: number): CharacterState {
  return {
    ...makeCharacter(id, {
      baseAtk: atk,
      em,
      allDamageBonus: atk === 1000 ? 0.2 : 0.8,
      pyroDamageBonus: atk === 1000 ? 0.3 : 0.7,
      critRate: atk === 1000 ? 0.4 : 0.9,
      critDamage: atk === 1000 ? 0.5 : 1.5,
    }),
    activeEffects: [],
  };
}

function evaluation(
  owner: CharacterState,
  reaction?: AttackDamageInstance["reaction"],
): EvaluationContext {
  const element = reaction === "aggravate" ? "electro" : reaction === "spread" ? "dendro" : "pyro";
  return {
    party: [owner],
    teamEffects: [],
    instance: {
      type: "attack",
      owner,
      definition: {
        id: "snapshot-test",
        name: "Snapshot test",
        element,
        category: "skill",
        damageFormula: { type: "standard" },
        baseDamageScalings: [{ stat: "atk", multiplier: { type: "constant", value: 1 } }],
        formulaModifiers: {
          additiveBaseDamage: {
            type: "product",
            factors: [
              { type: "constant", value: 0.1 },
              { type: "stat", subject: "damage-owner", stat: "atk" },
            ],
          },
        },
      },
      reaction,
      element,
      inputs: {},
    },
    enemy: { level: 90, resistances: { pyro: 0 } },
  };
}

describe("attack stat views", () => {
  it("binds read and readNonExtra to one character", () => {
    const current = character("current", 2000, 500);
    const resolver = createStatResolver(evaluation(current), current);
    const stats = statsForCharacter(resolver, current);

    expect(stats.read("atk")).toBe(2000);
    expect(stats.read("em")).toBe(500);
    expect(stats.readNonExtra("pyroDamageBonus")).toBe(0.7);
  });

  it("uses selected stats for attack scaling, intrinsic formulas, bonuses, and crit", () => {
    const current = character("attacker", 2000, 500);
    const snapshot = character("attacker", 1000, 100);
    const currentEvaluation = evaluation(current);
    const snapshotEvaluation = evaluation(snapshot);
    const liveStats = createStatResolver(currentEvaluation, current);
    const snapshotStats = statsForCharacter(
      createStatResolver(snapshotEvaluation, snapshot),
      snapshot,
    );
    const instance = currentEvaluation.instance as AttackDamageInstance;

    const inputs = buildStandardDamageInputs(
      instance,
      currentEvaluation.party,
      currentEvaluation.enemy,
      resolveActiveContributions(currentEvaluation, current, liveStats),
      liveStats,
      snapshotStats,
    );

    expect(inputs.baseDamage).toBe(1000);
    expect(inputs.additiveBaseDamage).toBe(100);
    expect(inputs.damageBonus).toBeCloseTo(0.5);
    expect(inputs.critRate).toBeCloseTo(0.4);
    expect(inputs.critDamage).toBeCloseTo(0.5);
  });

  it.each(["vaporize", "melt"] as const)("uses selected EM for %s", (reaction) => {
    const current = character("attacker", 2000, 500);
    const snapshot = character("attacker", 1000, 100);
    const currentEvaluation = evaluation(current, reaction);
    const snapshotEvaluation = evaluation(snapshot, reaction);
    const liveStats = createStatResolver(currentEvaluation, current);
    const inputs = buildStandardDamageInputs(
      currentEvaluation.instance as AttackDamageInstance,
      currentEvaluation.party,
      currentEvaluation.enemy,
      [],
      liveStats,
      statsForCharacter(createStatResolver(snapshotEvaluation, snapshot), snapshot),
    );
    const coefficient = reaction === "vaporize" ? 1.5 : 2;

    expect(inputs.amplifyingMultiplier).toBeCloseTo(coefficient * (1 + (2.78 * 100) / 1500));
  });

  it.each(["aggravate", "spread"] as const)("keeps %s EM live", (reaction) => {
    const current = character("attacker", 2000, 500);
    const snapshot = character("attacker", 1000, 100);
    const currentEvaluation = evaluation(current, reaction);
    const liveStats = createStatResolver(currentEvaluation, current);
    const inputs = buildStandardDamageInputs(
      currentEvaluation.instance as AttackDamageInstance,
      currentEvaluation.party,
      currentEvaluation.enemy,
      [],
      liveStats,
      statsForCharacter(createStatResolver(evaluation(snapshot, reaction), snapshot), snapshot),
    );

    expect(inputs.additiveBaseDamage).toBeGreaterThan(100);
    expect(inputs.additiveBaseDamage).not.toBeCloseTo(100);
  });
});
