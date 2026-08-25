import { describe, expect, it } from "vitest";

import type {
  AttackDefinition,
  EvaluationContext,
  ResolvedContribution,
  TalentKey,
  ValueExpression,
} from "@/engine/types/core";

import { makeCharacter } from "@/engine/testing/make-character";
import { calculateStandardAttack as calculateStandardAttackExplicit } from "./calculate-standard-attack";
import { createStatResolver } from "./stat-resolver";

function calculateStandardAttack(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
) {
  if (evaluation.instance.type !== "attack") throw new Error("Expected attack instance");
  const stats = createStatResolver(evaluation, evaluation.instance.owner);
  return calculateStandardAttackExplicit(evaluation, evaluation.instance, contributions, stats);
}

function talentMultiplier(talent: TalentKey, values: readonly number[]): ValueExpression {
  return {
    type: "product",
    factors: [
      {
        type: "talent",
        subject: "damage-owner",
        talent,
        values,
      },
    ],
  };
}

function makeAttack(overrides: Partial<AttackDefinition> = {}): AttackDefinition {
  return {
    id: "test-skill",
    name: "Test Skill",
    element: "hydro",
    category: "skill",

    damageFormula: {
      type: "standard",
    },

    baseDamageScalings: [
      {
        stat: "atk",
        multiplier: talentMultiplier("skill", [-1, 2]),
      },
    ],

    ...overrides,
  };
}

function makeEvaluation(attack: AttackDefinition): EvaluationContext {
  const attacker = makeCharacter("attacker", {
    baseAtk: 1000,
    critRate: 0.5,
    critDamage: 1,
  });

  attacker.properties.hydroDamageBonus = 0.466;
  const owner = { character: attacker, activeEffects: [] };

  return {
    party: [owner],
    teamEffects: [],

    instance: {
      type: "attack",
      owner,
      definition: attack,
      element: "hydro",
      inputs: {},
    },
    enemy: {
      level: 90,
      resistances: {
        hydro: 0.1,
      },
    },
  };
}

function contribution(target: ResolvedContribution["target"], value: number): ResolvedContribution {
  return {
    target,
    value,

    source: {
      type: "system",
      id: "test",
    },
  };
}

describe("calculateStandardAttack", () => {
  it("builds standard inputs and calculates final damage", () => {
    const attack = makeAttack();
    const evaluation = makeEvaluation(attack);

    const contributions = [contribution("damageBonus", 0.2)];

    const result = calculateStandardAttack(evaluation, contributions);

    /*
     * MV base damage:
     *   1000 ATK × 2.0
     *   = 2000
     *
     * DMG Bonus:
     *   46.6% Hydro
     *   + 20% contextual
     *   = 66.6%
     *
     * DEF:
     *   level 90 vs level 90
     *   = 0.5
     *
     * RES:
     *   10% Hydro RES
     *   = 0.9
     *
     * Non-crit:
     *   2000
     *   × 1.666
     *   × 0.5
     *   × 0.9
     *   = 1499.4
     *
     * Crit:
     *   1499.4 × (1 + 1.0)
     *   = 2998.8
     *
     * Average:
     *   1499.4 × (1 + 0.5 × 1.0)
     *   = 2249.1
     */

    expect(result.nonCrit).toBeCloseTo(1499.4);
    expect(result.crit).toBeCloseTo(2998.8);
    expect(result.average).toBeCloseTo(2249.1);
  });

  it("carries reaction and defensive contributions through the full standard pipeline", () => {
    const attack = makeAttack({
      element: "pyro",
    });

    const evaluation = makeEvaluation(attack);

    evaluation.instance = {
      type: "attack",
      owner: evaluation.party[0],
      definition: attack,
      element: "pyro",
      reaction: "vaporize",
      inputs: {},
    };

    evaluation.party[0].character.properties.hydroDamageBonus = 0;
    evaluation.party[0].character.properties.pyroDamageBonus = 0.5;
    evaluation.enemy.resistances.pyro = 0.1;

    const contributions = [
      contribution("resistanceReduction", 0.4),
      contribution("defenseReduction", 0.2),
    ];

    const result = calculateStandardAttack(evaluation, contributions);

    /*
     * Base:
     *   1000 × 2 = 2000
     *
     * DMG Bonus:
     *   × 1.5
     *
     * DEF:
     *   attacker term = 190
     *   enemy term = 190 × 0.8 = 152
     *   multiplier = 190 / (190 + 152)
     *
     * RES:
     *   10% - 40% = -30%
     *   multiplier = 1.15
     *
     * Vaporize:
     *   Pyro-triggered = 1.5
     */

    const defenseMultiplier = 190 / (190 + 152);
    const expectedNonCrit = 2000 * 1.5 * defenseMultiplier * 1.15 * 1.5;

    expect(result.nonCrit).toBeCloseTo(expectedNonCrit);
    expect(result.crit).toBeCloseTo(expectedNonCrit * 2);
    expect(result.average).toBeCloseTo(expectedNonCrit * 1.5);
  });

  it("rejects an attack that does not use the standard formula", () => {
    const attack = makeAttack({
      damageFormula: {
        type: "direct-special",
        reaction: "lunar-bloom",
      },
    });

    const evaluation = makeEvaluation(attack);

    expect(() => calculateStandardAttack(evaluation, [])).toThrow(
      /expected standard damage formula/i,
    );
  });
});
