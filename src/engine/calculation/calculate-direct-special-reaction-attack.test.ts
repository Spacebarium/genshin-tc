import { describe, expect, it } from "vitest";

import type {
  AttackDefinition,
  CharacterState,
  EvaluationContext,
  ResolvedContribution,
} from "@/engine/types/core";

import { calculateDirectSpecialReactionAttack as calculateDirectSpecialReactionAttackExplicit } from "./calculate-direct-special-reaction-attack";
import { createStatResolver } from "./stat-resolver";

function calculateDirectSpecialReactionAttack(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
) {
  if (evaluation.instance.type !== "attack") throw new Error("Expected attack instance");
  const stats = createStatResolver(evaluation, evaluation.instance.owner);
  return calculateDirectSpecialReactionAttackExplicit(
    evaluation,
    evaluation.instance,
    contributions,
    stats,
  );
}

function makeCharacter(): CharacterState {
  return {
    id: "attacker",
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
      critRate: 0.5,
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
    },
    weapon: {
      refinement: 1,
    },
  };
}

function makeAttack(overrides: Partial<AttackDefinition> = {}): AttackDefinition {
  return {
    id: "test-lunar-charged",
    name: "Test Lunar-Charged",
    element: "electro",
    category: "skill",
    damageFormula: {
      type: "direct-special",
      reaction: "lunar-charged",
    },
    baseDamageScalings: [
      {
        stat: "atk",
        multiplier: {
          type: "constant",
          value: 2,
        },
      },
    ],
    ...overrides,
  };
}

function makeEvaluation(): EvaluationContext {
  const owner = { character: makeCharacter(), activeEffects: [] };
  return {
    party: [owner],
    teamEffects: [],
    instance: {
      type: "attack",
      owner,
      definition: makeAttack(),
      element: "electro",
      inputs: {},
    },
    enemy: {
      level: 90,
      resistances: {
        electro: 0.1,
      },
    },
  };
}

describe("calculateDirectSpecialReactionAttack", () => {
  it("calculates direct special reaction damage end to end", () => {
    const result = calculateDirectSpecialReactionAttack(makeEvaluation(), []);

    const baseDamage = 1000 * 2;
    const reactionDamage = 3 * baseDamage;
    const defenseMultiplier = 99999999 / (99999999 + 950);
    const nonCrit = reactionDamage * defenseMultiplier * 0.9;
    expect(result.nonCrit).toBeCloseTo(nonCrit);
    expect(result.crit).toBeCloseTo(nonCrit * 2);
    expect(result.average).toBeCloseTo(nonCrit * 1.5);
  });

  it("passes resolved contributions through the full pipeline", () => {
    const evaluation = makeEvaluation();

    const result = calculateDirectSpecialReactionAttack(evaluation, [
      {
        target: "reactionBonus",
        value: 0.2,
        source: {
          type: "system",
          id: "test",
        },
      },
      {
        target: "elevation",
        value: 0.25,
        source: {
          type: "system",
          id: "test",
        },
      },
      {
        target: "resistanceReduction",
        value: 0.2,
        source: {
          type: "system",
          id: "test",
        },
      },
    ]);

    const baseDamage = 1000 * 2;
    const reactionDamage = 3 * baseDamage * 1.2;
    const defenseMultiplier = 99999999 / (99999999 + 950);

    // 10% base RES - 20% reduction = -10%
    // negative RES multiplier = 1 - (-0.1 / 2) = 1.05
    const resistanceMultiplier = 1.05;
    const nonCrit = reactionDamage * 1.25 * defenseMultiplier * resistanceMultiplier;

    expect(result.nonCrit).toBeCloseTo(nonCrit);
  });

  it("rejects a standard attack", () => {
    const evaluation = makeEvaluation();

    evaluation.instance = {
      type: "attack",
      owner: evaluation.party[0],
      definition: makeAttack({
        damageFormula: {
          type: "standard",
        },
      }),
      element: "electro",
      inputs: {},
    };

    expect(() => calculateDirectSpecialReactionAttack(evaluation, [])).toThrow();
  });
});
