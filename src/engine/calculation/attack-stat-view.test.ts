import { describe, expect, it } from "vitest";

import { makeCharacter } from "@/engine/testing/make-character";
import type {
  AttackDamageInstance,
  AttackEvaluationContext,
  CharacterState,
} from "@/engine/types/core";

import { buildStandardDamageInputs } from "./build-standard-damage-inputs";
import { buildDirectSpecialReactionDamageInputs } from "./build-direct-special-reaction-damage-inputs";
import { resolveActiveContributions } from "./resolve-active-contributions";
import { calculateDamage, calculateAttackDamage } from "./calculate-damage";
import { createStatResolver } from "./stat-resolver";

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
): AttackEvaluationContext {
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

describe("attack stat resolver selection", () => {
  it("uses live stats by default", () => {
    const current = character("current", 2000, 500);
    expect(calculateDamage(evaluation(current)).nonCritHit).toBeGreaterThan(1000);
  });

  it("uses selected stats for attack scaling, intrinsic formulas, bonuses, and crit", () => {
    const current = character("attacker", 2000, 500);
    const snapshot = character("attacker", 1000, 100);
    const currentEvaluation = evaluation(current);
    const snapshotEvaluation = evaluation(snapshot);
    const liveStatResolver = createStatResolver(currentEvaluation, current);
    const snapshotStatResolver = createStatResolver(snapshotEvaluation, snapshot);
    const instance = currentEvaluation.instance as AttackDamageInstance;

    const inputs = buildStandardDamageInputs(
      instance,
      currentEvaluation.enemy,
      resolveActiveContributions(currentEvaluation, current, liveStatResolver),
      liveStatResolver,
      snapshotStatResolver,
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
    const liveStatResolver = createStatResolver(currentEvaluation, current);
    const inputs = buildStandardDamageInputs(
      currentEvaluation.instance as AttackDamageInstance,
      currentEvaluation.enemy,
      [],
      liveStatResolver,
      createStatResolver(snapshotEvaluation, snapshot),
    );
    const coefficient = reaction === "vaporize" ? 1.5 : 2;

    expect(inputs.amplifyingMultiplier).toBeCloseTo(coefficient * (1 + (2.78 * 100) / 1500));
  });

  it.each(["aggravate", "spread"] as const)("keeps %s EM live", (reaction) => {
    const current = character("attacker", 2000, 500);
    const snapshot = character("attacker", 1000, 100);
    const currentEvaluation = evaluation(current, reaction);
    const liveStatResolver = createStatResolver(currentEvaluation, current);
    const inputs = buildStandardDamageInputs(
      currentEvaluation.instance as AttackDamageInstance,
      currentEvaluation.enemy,
      [],
      liveStatResolver,
      createStatResolver(evaluation(snapshot, reaction), snapshot),
    );

    expect(inputs.additiveBaseDamage).toBeGreaterThan(100);
    expect(inputs.additiveBaseDamage).not.toBeCloseTo(100);
  });

  it("accepts a historical resolver at the attack boundary", () => {
    const current = character("attacker", 2000, 500);
    const snapshot = character("attacker", 1000, 100);
    const currentEvaluation = evaluation(current);
    const snapshotStatResolver = createStatResolver(evaluation(snapshot), snapshot);

    const result = calculateAttackDamage(currentEvaluation, snapshotStatResolver);

    expect(result.nonCritHit).toBeCloseTo(825);
  });

  it("uses selected offensive stats and resolved live context for direct special damage", () => {
    const current = character("attacker", 2000, 500);
    const snapshot = character("attacker", 1000, 100);
    const currentEvaluation = evaluation(current);
    const snapshotEvaluation = evaluation(snapshot);
    const instance = currentEvaluation.instance as AttackDamageInstance;
    instance.definition.damageFormula = { type: "direct-special", reaction: "lunar-charged" };

    const inputs = buildDirectSpecialReactionDamageInputs(
      instance,
      currentEvaluation.enemy,
      [
        {
          target: "reactionBonus",
          value: 0.25,
          source: { type: "system", id: "live-context" },
        },
      ],
      createStatResolver(snapshotEvaluation, snapshot),
    );

    expect(inputs.baseDamage).toBe(1000);
    expect(inputs.reactionAdditiveBaseDamage).toBe(100);
    expect(inputs.emBonus).toBeCloseTo(600 / 2100);
    expect(inputs.critRate).toBeCloseTo(0.4);
    expect(inputs.critDamage).toBeCloseTo(0.5);
    expect(inputs.reactionBonus).toBeCloseTo(0.25);
  });

  it("keeps effect-owner and contextual damage-owner expressions live", () => {
    const current = character("attacker", 2000, 500);
    const snapshot = character("attacker", 1000, 100);
    const support = character("support", 3000, 0);
    const currentWithEffect: CharacterState = {
      ...current,
      activeEffects: [
        {
          definition: {
            id: "live-context",
            name: "Live context",
            application: "party",
            contributions: [
              {
                target: "additiveBaseDamage",
                value: {
                  type: "product",
                  factors: [
                    { type: "constant", value: 0.1 },
                    { type: "stat", subject: "effect-owner", stat: "atk" },
                  ],
                },
              },
              {
                target: "additiveBaseDamage",
                value: {
                  type: "product",
                  factors: [
                    { type: "constant", value: 0.1 },
                    { type: "stat", subject: "damage-owner", stat: "atk" },
                  ],
                },
              },
            ],
          },
          inputs: {},
          provider: support,
        },
      ],
    };
    const currentEvaluation = {
      ...evaluation(currentWithEffect),
      party: [currentWithEffect, support],
    };
    const liveStatResolver = createStatResolver(currentEvaluation, currentWithEffect);
    const instance = currentEvaluation.instance as AttackDamageInstance;

    const inputs = buildStandardDamageInputs(
      instance,
      currentEvaluation.enemy,
      resolveActiveContributions(currentEvaluation, currentWithEffect, liveStatResolver),
      liveStatResolver,
      createStatResolver(evaluation(snapshot), snapshot),
    );

    expect(inputs.baseDamage).toBe(1000);
    expect(inputs.additiveBaseDamage).toBe(100 + 300 + 200);
  });
});
