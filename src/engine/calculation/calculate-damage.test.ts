import { describe, expect, it } from "vitest";

import type {
  AttackDefinition,
  CharacterState,
  EvaluationContext,
  ResolvedContribution,
} from "@/engine/types/core";

import { calculateDamage } from "./calculate-damage";
import { calculateStandardAttack as calculateStandardAttackExplicit } from "./calculate-standard-attack";
import { calculateDirectSpecialReactionAttack as calculateDirectSpecialReactionAttackExplicit } from "./calculate-direct-special-reaction-attack";
import { calculateTransformativeReaction as calculateTransformativeReactionExplicit } from "./calculate-transformative-reaction";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import { createStatResolver } from "./stat-resolver";

function calculateStandardAttack(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
) {
  if (evaluation.instance.type !== "attack") throw new Error("Expected attack instance");
  const stats = createStatResolver(evaluation, evaluation.instance.owner);
  return calculateStandardAttackExplicit(evaluation, evaluation.instance, contributions, stats);
}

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

function calculateTransformativeReaction(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
) {
  if (evaluation.instance.type !== "transformative-reaction") {
    throw new Error("Expected transformative reaction damage context");
  }
  const stats = createStatResolver(evaluation, evaluation.instance.owner);
  return calculateTransformativeReactionExplicit(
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

function makeStandardEvaluation(): EvaluationContext {
  const attacker = makeCharacter();
  attacker.properties.hydroDamageBonus = 0.466;
  const owner = { character: attacker, activeEffects: [] };

  return {
    party: [owner],
    teamEffects: [],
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
  const owner = { character: makeCharacter(), activeEffects: [] };
  return {
    party: [owner],
    teamEffects: [],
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
  const owner = { character: makeCharacter(), activeEffects: [] };
  return {
    party: [owner],
    teamEffects: [],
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
  return {
    party: [{ character: makeCharacter(), activeEffects: [] }],
    teamEffects: [],
    instance: {
      type: "special-reaction-proc",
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
  it("routes a standard attack to calculateStandardAttack and produces the expected result", () => {
    const evaluation = makeStandardEvaluation();
    if (evaluation.instance.type !== "attack") throw new Error("Expected attack damage");
    evaluation.party = [
      { character: makeCharacter(), activeEffects: [] },
      evaluation.instance.owner,
    ];

    expect(calculateDamage(evaluation)).toEqual(calculateStandardAttack(evaluation, []));

    const result = calculateDamage(evaluation);

    // 2000 base ATK * 2 MV, +46.6% Hydro, 0.5 DEF, 0.9 RES
    const nonCrit = 2000 * 1.466 * 0.5 * 0.9;
    expect(result.nonCrit).toBeCloseTo(nonCrit);
    expect(result.crit).toBeCloseTo(nonCrit * 2);
    expect(result.average).toBeCloseTo(nonCrit * 1.5);
  });

  it("routes a direct-special attack to calculateDirectSpecialReactionAttack", () => {
    const evaluation = makeDirectSpecialEvaluation();

    expect(calculateDamage(evaluation)).toEqual(
      calculateDirectSpecialReactionAttack(evaluation, []),
    );

    const result = calculateDamage(evaluation);

    // 3x lunar-charged coefficient on 2000 base, special DEF, 0.9 RES
    const nonCrit = 3 * 2000 * (99999999 / (99999999 + 950)) * 0.9;
    expect(result.nonCrit).toBeCloseTo(nonCrit);
    expect(result.crit).toBeCloseTo(nonCrit * 2);
    expect(result.average).toBeCloseTo(nonCrit * 1.5);
  });

  it("routes a transformative reaction to calculateTransformativeReaction", () => {
    const evaluation = makeTransformativeEvaluation();

    expect(calculateDamage(evaluation)).toEqual(calculateTransformativeReaction(evaluation, []));

    const result = calculateDamage(evaluation);

    // 3x hyperbloom coefficient on level multiplier, special DEF, 0.9 RES, no crit
    const nonCrit = 3 * getReactionLevelMultiplier(90) * (99999999 / (99999999 + 950)) * 0.9;
    expect(result.nonCrit).toBeCloseTo(nonCrit);
    expect(result.crit).toBeCloseTo(nonCrit);
    expect(result.average).toBeCloseTo(nonCrit);
  });

  it("throws for indirect-special reactions that need contributor contexts", () => {
    expect(() => calculateDamage(makeIndirectSpecialEvaluation())).toThrow(/contributor contexts/i);
  });

  it("resolves active effects before routing the calculation", () => {
    const evaluation = makeStandardEvaluation();
    evaluation.teamEffects = [
      {
        definition: {
          id: "test",
          name: "Test",
          recipientScope: "all-party-members",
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
    expect(viaDispatcher.nonCrit).toBeCloseTo(2000 * 1.666 * 0.45);
  });
});
