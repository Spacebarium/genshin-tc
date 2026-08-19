import { describe, expect, it } from "vitest";

import type { CharacterState, EvaluationContext, ResolvedContribution } from "@/engine/types/core";

import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import { calculateTransformativeReaction } from "./calculate-transformative-reaction";

function makeCharacter(): CharacterState {
  return {
    id: "attacker",
    level: 90,
    constellation: 0,
    talentLevels: {
      normal: 1,
      skill: 1,
      burst: 1,
    },
    calculation: {
      stats: {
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
      },
      damageBonusesByElement: {},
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
      attacker: makeCharacter(),
      occurrence: {
        type: "transformative-reaction",
        reaction: "hyperbloom",
        element: "dendro",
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
    attacker.calculation.stats.em = 1000;

    const evaluation: EvaluationContext = {
      attacker,
      occurrence: {
        type: "transformative-reaction",
        reaction: "hyperbloom",
        element: "dendro",
      },
      enemy: {
        level: 90,
        resistances: {
          dendro: 0.1,
        },
      },
    };

    const contributions: ResolvedContribution[] = [
      contribution({ type: "reaction-bonus" }, 0.2),
      contribution({ type: "reaction-additive-base-damage" }, 100),
      contribution({ type: "transformative-reaction-crit-rate" }, 0.25),
      contribution({ type: "transformative-reaction-crit-damage" }, 1),
      contribution({ type: "defense-reduction" }, 0.2),
      contribution({ type: "resistance-reduction" }, 0.2),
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
