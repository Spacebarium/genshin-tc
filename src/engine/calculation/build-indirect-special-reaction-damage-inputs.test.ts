import { describe, expect, it } from "vitest";

import type {
  CharacterState,
  EvaluationContext,
  ResolvedContribution,
  SpecialReaction,
} from "@/engine/types/core";

import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import { buildIndirectSpecialReactionDamageInputs } from "./build-indirect-special-reaction-damage-inputs";

function makeCharacter(
  overrides: Partial<CharacterState["calculation"]["properties"]> = {},
): CharacterState {
  return {
    id: "attacker",
    level: 90,
    constellation: 0,
    talentLevels: {
      normal: 10,
      skill: 10,
      burst: 10,
    },
    calculation: {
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
        ...overrides,
      },
    },
    weapon: {
      refinement: 1,
    },
  };
}

function makeEvaluation(
  options: {
    attacker?: CharacterState;
    reaction?: SpecialReaction;
    element?: "anemo" | "cryo" | "electro" | "geo";
    enemyLevel?: number;
    resistance?: number;
  } = {},
): EvaluationContext {
  const attacker = options.attacker ?? makeCharacter();
  const reaction = options.reaction ?? "stellar-swirl";
  const element = options.element ?? "anemo";

  return {
    attacker,
    instance: {
      type: "indirect-special-reaction",
      reaction,
      element,
    },
    enemy: {
      level: options.enemyLevel ?? 90,
      resistances: {
        [element]: options.resistance ?? 0.1,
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

describe("buildIndirectSpecialReactionDamageInputs", () => {
  it("builds plain indirect special reaction inputs", () => {
    const result = buildIndirectSpecialReactionDamageInputs(makeEvaluation(), []);

    expect(result.levelMultiplier).toBe(getReactionLevelMultiplier(90));
    expect(result.reactionCoefficient).toBe(0.75);
    expect(result.emBonus).toBe(0);
    expect(result.reactionBonus).toBe(0);
    expect(result.reactionBaseDamageBonus).toBe(0);
    expect(result.reactionAdditiveBaseDamage).toBe(0);
    expect(result.elevation).toBe(1);
    expect(result.critRate).toBe(0.5);
    expect(result.critDamage).toBe(1);
    expect(result.defenseMultiplier).toBeCloseTo(99999999 / (99999999 + 950));
    expect(result.resistanceMultiplier).toBeCloseTo(0.9);
  });

  it.each([
    ["lunar-charged", 3],
    ["lunar-crystallize", 1.6],
    ["stellar-swirl", 0.75],
  ] as const)("uses the indirect %s base reaction coefficient", (reaction, expected) => {
    const result = buildIndirectSpecialReactionDamageInputs(
      makeEvaluation({
        reaction,
      }),
      [],
    );

    expect(result.reactionCoefficient).toBe(expected);
  });

  it("uses a special reaction coefficient override", () => {
    const result = buildIndirectSpecialReactionDamageInputs(
      makeEvaluation({
        reaction: "stellar-swirl",
        element: "cryo",
      }),
      [contribution("specialReactionCoefficientOverride", 3)],
    );

    expect(result.reactionCoefficient).toBe(3);
  });

  it("calculates special reaction EM bonus", () => {
    const result = buildIndirectSpecialReactionDamageInputs(
      makeEvaluation({
        attacker: makeCharacter({
          em: 1000,
        }),
      }),
      [],
    );

    expect(result.emBonus).toBe(2);
  });

  it("sums indirect special reaction channels", () => {
    const result = buildIndirectSpecialReactionDamageInputs(makeEvaluation(), [
      contribution("reactionBonus", 0.2),
      contribution("reactionBonus", 0.1),
      contribution("specialReactionBaseDamageBonus", 0.3),
      contribution("specialReactionBaseDamageBonus", 0.15),
      contribution("reactionAdditiveBaseDamage", 100),
      contribution("reactionAdditiveBaseDamage", 50),
    ]);

    expect(result.reactionBonus).toBeCloseTo(0.3);
    expect(result.reactionBaseDamageBonus).toBeCloseTo(0.45);
    expect(result.reactionAdditiveBaseDamage).toBe(150);
  });

  it("builds elevation multiplier", () => {
    const result = buildIndirectSpecialReactionDamageInputs(makeEvaluation(), [
      contribution("elevation", 0.25),
      contribution("elevation", 0.15),
    ]);

    expect(result.elevation).toBeCloseTo(1.4);
  });

  it("adds applicable crit contributions", () => {
    const result = buildIndirectSpecialReactionDamageInputs(
      makeEvaluation({
        attacker: makeCharacter({
          critRate: 0.4,
          critDamage: 1.2,
        }),
      }),
      [contribution("critRate", 0.15), contribution("critDamage", 0.6)],
    );

    expect(result.critRate).toBeCloseTo(0.55);
    expect(result.critDamage).toBeCloseTo(1.8);
  });

  it("applies special defense reduction and ignore", () => {
    const result = buildIndirectSpecialReactionDamageInputs(makeEvaluation(), [
      contribution("defenseReduction", 0.2),
      contribution("defenseIgnore", 0.25),
    ]);

    const defense = 950 * 0.8 * 0.75;

    expect(result.defenseMultiplier).toBeCloseTo(99999999 / (99999999 + defense));
  });

  it("uses the instance element for resistance", () => {
    const evaluation = makeEvaluation({
      reaction: "stellar-swirl",
      element: "cryo",
      resistance: 0.2,
    });

    evaluation.enemy.resistances.anemo = 0.9;
    const result = buildIndirectSpecialReactionDamageInputs(evaluation, []);

    expect(result.resistanceMultiplier).toBeCloseTo(0.8);
  });

  it("applies resistance reduction", () => {
    const result = buildIndirectSpecialReactionDamageInputs(
      makeEvaluation({
        resistance: 0.1,
      }),
      [contribution("resistanceReduction", 0.4)],
    );

    expect(result.resistanceMultiplier).toBeCloseTo(1.15);
  });

  it("rejects indirect lunar-bloom", () => {
    expect(() =>
      buildIndirectSpecialReactionDamageInputs(
        makeEvaluation({
          reaction: "lunar-bloom",
        }),
        [],
      ),
    ).toThrow("lunar-bloom does not support indirect special reaction damage");
  });

  it("rejects indirect stellar-conduct", () => {
    expect(() =>
      buildIndirectSpecialReactionDamageInputs(
        makeEvaluation({
          reaction: "stellar-conduct",
        }),
        [],
      ),
    ).toThrow("stellar-conduct does not support indirect special reaction damage");
  });

  it("rejects a non-indirect-special damage instance", () => {
    const evaluation: EvaluationContext = {
      attacker: makeCharacter(),
      instance: {
        type: "transformative-reaction",
        reaction: "hyperbloom",
        element: "dendro",
      },
      enemy: {
        level: 90,
        resistances: {},
      },
    };

    expect(() => buildIndirectSpecialReactionDamageInputs(evaluation, [])).toThrow(
      "Expected indirect special reaction damage instance",
    );
  });
});
