import { describe, expect, it } from "vitest";

import type { CharacterState, EvaluationContext } from "@/engine/types/core";

import { calculateIndirectSpecialReaction } from "./calculate-indirect-special-reaction";

function makeCharacter(
  id: string,
  overrides: Partial<CharacterState["properties"]> = {},
): CharacterState {
  return {
    id,
    character: {
      level: 90,
      constellation: 0,
      talentLevels: {
        normal: 10,
        skill: 10,
        burst: 10,
      },
    },
    properties: {
      baseHp: 0,
      flatHp: 0,
      hpPercent: 0,
      baseAtk: 1000,
      flatAtk: 0,
      atkPercent: 0,
      baseDef: 0,
      flatDef: 0,
      defPercent: 0,
      em: 0,
      critRate: 0,
      critDamage: 1,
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
      ...overrides,
    },
    weapon: {
      refinement: 1,
    },
  };
}

function makeEvaluation(characters: readonly CharacterState[]): EvaluationContext {
  return {
    party: characters.map((character) => ({ character, activeEffects: [] })),
    teamEffects: [],
    instance: {
      type: "special-reaction-proc",
      reaction: "stellar-swirl",
      element: "anemo",
    },
    enemy: {
      level: 90,
      resistances: {
        anemo: 0,
      },
    },
  };
}

describe("calculateIndirectSpecialReaction", () => {
  it("calculates and aggregates multiple contributors", () => {
    const first = makeCharacter("first", {
      em: 0,
      critRate: 0,
    });
    const second = makeCharacter("second", {
      em: 1000,
      critRate: 0,
    });
    const evaluation = makeEvaluation([first, second]);

    const result = calculateIndirectSpecialReaction(evaluation, [
      evaluation.party[0],
      evaluation.party[1],
    ]);

    /*
     * Both contributors use the same:
     *
     * coefficient
     * level multiplier
     * defense multiplier
     * resistance multiplier
     *
     * Second has higher EM, so it should rank first.
     */

    expect(result.nonCrit).toBeGreaterThan(0);
    expect(result.average).toBe(result.nonCrit);
  });

  it("passes contributor-specific contributions through independently", () => {
    const first = makeCharacter("first", {
      critRate: 0,
    });
    const second = makeCharacter("second", {
      critRate: 0,
    });
    const evaluation = makeEvaluation([first, second]);

    const withoutBonus = calculateIndirectSpecialReaction(evaluation, [
      evaluation.party[0],
      evaluation.party[1],
    ]);
    evaluation.party[0].activeEffects = [
      {
        definition: {
          id: "test-bonus",
          name: "Test Bonus",
          recipientScope: "source",
          contributions: [
            {
              target: "reactionBonus",
              value: { type: "constant", value: 1 },
              appliesTo: { reactions: ["stellar-swirl"] },
            },
          ],
        },
        inputs: {},
      },
    ];

    const withBonus = calculateIndirectSpecialReaction(evaluation, [
      evaluation.party[0],
      evaluation.party[1],
    ]);

    expect(withBonus.nonCrit).toBeGreaterThan(withoutBonus.nonCrit);
  });

  it("allows contributor crit outcomes to affect the final average", () => {
    const first = makeCharacter("first", {
      em: 0,
      critRate: 0.5,
      critDamage: 2,
    });

    const second = makeCharacter("second", {
      em: 1000,
      critRate: 0,
      critDamage: 0,
    });
    const evaluation = makeEvaluation([first, second]);

    const result = calculateIndirectSpecialReaction(evaluation, [
      evaluation.party[0],
      evaluation.party[1],
    ]);

    expect(result.average).toBeGreaterThan(result.nonCrit);
    expect(result.average).toBeLessThan(result.crit);
  });

  it("rejects an empty contributor list", () => {
    expect(() => calculateIndirectSpecialReaction(makeEvaluation([]), [])).toThrow(
      "Expected at least 1 indirect special reaction contributor",
    );
  });
});
