import { describe, expect, it } from "vitest";

import type {
  AttackDefinition,
  AttackEvaluationContext,
  CharacterState,
  EvaluationContext,
} from "@/engine/types/core";

import { calculateDamage } from "./calculate-damage";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";

function makeCharacter(): CharacterState {
  return {
    id: "attacker",
    weaponType: "sword",
    characterGroups: [],
    level: 90,
    constellation: 0,
    talentLevels: {
      normal: 10,
      skill: 10,
      burst: 10,
    },
    activeEffects: [],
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
      allDamageBonus: 0,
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

function makeStandardAttack(): AttackDefinition {
  return {
    id: "test-standard",
    name: "Test Standard",
    element: "hydro",
    category: "skill",
    damageFormula: { type: "standard" },
    baseDamageScalings: [{ stat: "atk", multiplier: { type: "constant", value: 2 } }],
  };
}

function makeDirectSpecialAttack(): AttackDefinition {
  return {
    id: "test-lunar-charged",
    name: "Test Lunar-Charged",
    element: "electro",
    category: "skill",
    damageFormula: { type: "direct-special", reaction: "lunar-charged" },
    baseDamageScalings: [{ stat: "atk", multiplier: { type: "constant", value: 2 } }],
  };
}

function makeStandardEvaluation(): AttackEvaluationContext {
  const attacker = makeCharacter();
  attacker.properties.hydroDamageBonus = 0.466;
  const owner = { ...attacker, activeEffects: [] };

  return {
    party: [owner],
    instance: {
      type: "attack",
      owner,
      definition: makeStandardAttack(),
      element: "hydro",
      inputs: {},
    },
    enemy: {
      level: 90,
      resistances: { hydro: 0.1 },
    },
  };
}

function makeDirectSpecialEvaluation(): EvaluationContext {
  const owner = { ...makeCharacter(), activeEffects: [] };
  return {
    party: [owner],
    instance: {
      type: "attack",
      owner,
      definition: makeDirectSpecialAttack(),
      element: "electro",
      inputs: {},
    },
    enemy: {
      level: 90,
      resistances: { electro: 0.1 },
    },
  };
}

function makeTransformativeEvaluation(): EvaluationContext {
  const owner = { ...makeCharacter(), activeEffects: [] };
  return {
    party: [owner],
    instance: {
      type: "transformative-reaction",
      owner,
      reaction: "hyperbloom",
      element: "dendro",
    },
    enemy: {
      level: 90,
      resistances: { dendro: 0.1 },
    },
  };
}

function makeIndirectSpecialEvaluation(): EvaluationContext {
  const contributors = [{ ...makeCharacter(), activeEffects: [] }];
  return {
    party: contributors,
    instance: {
      type: "special-reaction-proc",
      contributors,
      reaction: "lunar-crystallize",
      element: "cryo",
    },
    enemy: {
      level: 90,
      resistances: {},
    },
  };
}

describe("calculateDamage routing", () => {
  it("calculates standard attack damage", () => {
    const evaluation = makeStandardEvaluation();

    const result = calculateDamage(evaluation);

    // 2000 base ATK * 2 MV, +46.6% Hydro, 0.5 DEF, 0.9 RES
    const nonCrit = 2000 * 1.466 * 0.5 * 0.9;
    expect(result.nonCritHit).toBeCloseTo(nonCrit);
    expect(result.critHit).toBeCloseTo(nonCrit * 2);
    expect(result.averageHit).toBeCloseTo(nonCrit * 1.5);
  });

  it("calculates direct-special attack damage", () => {
    const evaluation = makeDirectSpecialEvaluation();

    const result = calculateDamage(evaluation);

    // 3x lunar-charged coefficient on 2000 base, special DEF, 0.9 RES
    const nonCrit = 3 * 2000 * (99999999 / (99999999 + 950)) * 0.9;
    expect(result.nonCritHit).toBeCloseTo(nonCrit);
    expect(result.critHit).toBeCloseTo(nonCrit * 2);
    expect(result.averageHit).toBeCloseTo(nonCrit * 1.5);
  });

  it("calculates transformative reaction damage", () => {
    const evaluation = makeTransformativeEvaluation();

    const result = calculateDamage(evaluation);

    // 3x hyperbloom coefficient on level multiplier, special DEF, 0.9 RES, no crit
    const nonCrit = 3 * getReactionLevelMultiplier(90) * (99999999 / (99999999 + 950)) * 0.9;
    expect(result.nonCritHit).toBeCloseTo(nonCrit);
    expect(result.critHit).toBeCloseTo(nonCrit);
    expect(result.averageHit).toBeCloseTo(nonCrit);
  });

  it("calculates indirect-special reactions", () => {
    const result = calculateDamage(makeIndirectSpecialEvaluation());

    expect(result.nonCritHit).toBeGreaterThan(0);
    expect(result.averageHit).toBeGreaterThan(result.nonCritHit);
  });

  it("resolves active effects before routing the calculation", () => {
    const evaluation = makeStandardEvaluation();
    evaluation.instance.owner.activeEffects = [
      {
        definition: {
          id: "test",
          name: "Test",
          recipient: "party",
          contributions: [
            {
              target: "damageBonus",
              value: { type: "constant", value: 0.2 },
            },
          ],
        },
        inputs: {},
      },
    ];

    const viaDispatcher = calculateDamage(evaluation);

    // 2000 * (1 + 0.466 + 0.2) * 0.5 * 0.9
    expect(viaDispatcher.nonCritHit).toBeCloseTo(2000 * 1.666 * 0.45);
  });
});
