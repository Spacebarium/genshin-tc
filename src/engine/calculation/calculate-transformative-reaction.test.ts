import { describe, expect, it } from "vitest";

import type { CharacterState, EvaluationContext, ResolvedContribution } from "@/engine/types/core";

import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import { calculateTransformativeReaction as calculateTransformativeReactionExplicit } from "./calculate-transformative-reaction";
import { createStatResolver } from "./stat-resolver";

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
        normal: 1,
        skill: 1,
        burst: 1,
      },
    },
    properties: {
      baseHp: 0,
      flatHp: 0,
      hpPercent: 0,
      baseAtk: 0,
      flatAtk: 0,
      atkPercent: 0,
      baseDef: 0,
      flatDef: 0,
      defPercent: 0,
      em: 0,
      critRate: 0,
      critDamage: 0,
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

describe("calculateTransformativeReaction", () => {
  it("calculates transformative reaction damage end to end", () => {
    const evaluation: EvaluationContext = {
      party: [{ character: makeCharacter(), activeEffects: [] }],
      teamEffects: [],
      instance: {
      type: "transformative-reaction",
          reaction: "hyperbloom",
          element: "dendro",
      owner: { character: makeCharacter(), activeEffects: [] }
    },
    enemy: {
        level: 90,
        resistances: {
          dendro: 0.1,
        },
      },
    };

    const result = calculateTransformativeReaction(evaluation, []);
    const baseDamage = 3 * getReactionLevelMultiplier(90);
    const defenseMultiplier = 99999999 / (99999999 + 950);
    const expected = baseDamage * defenseMultiplier * 0.9;

    expect(result.nonCrit).toBeCloseTo(expected);
    expect(result.crit).toBeCloseTo(expected);
    expect(result.average).toBeCloseTo(expected);
  });

  it("composes reaction bonuses, crit, defense, and resistance", () => {
    const attacker = makeCharacter();
    attacker.properties.em = 1000;

    const evaluation: EvaluationContext = {
      party: [{ character: attacker, activeEffects: [] }],
      teamEffects: [],
      instance: {
      type: "transformative-reaction",
          reaction: "hyperbloom",
          element: "dendro",
      owner: { character: attacker, activeEffects: [] }
    },
    enemy: {
        level: 90,
        resistances: {
          dendro: 0.1,
        },
      },
    };

    const contributions: ResolvedContribution[] = [
      contribution("reactionBonus", 0.2),
      contribution("reactionAdditiveBaseDamage", 100),
      contribution("critRate", 0.25),
      contribution("critDamage", 1),
      contribution("defenseReduction", 0.2),
      contribution("resistanceReduction", 0.2),
    ];

    const result = calculateTransformativeReaction(evaluation, contributions);
    const emBonus = (16 * 1000) / 3000;
    const baseDamage = 3 * getReactionLevelMultiplier(90) * (1 + emBonus + 0.2) + 100;
    const defense = 950 * 0.8;
    const defenseMultiplier = 99999999 / (99999999 + defense);
    const resistanceMultiplier = 1.05;
    const nonCrit = baseDamage * defenseMultiplier * resistanceMultiplier;

    expect(result.nonCrit).toBeCloseTo(nonCrit);
    expect(result.crit).toBeCloseTo(nonCrit * 2);
    expect(result.average).toBeCloseTo(nonCrit * 1.25);
  });
});
