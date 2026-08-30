import { describe, expect, it } from "vitest";

import type {
  AttackDefinition,
  CharacterState,
  EvaluationContext,
  ResolvedContribution,
  SpecialReaction,
} from "@/engine/types/core";

import { buildDirectSpecialReactionDamageInputs as buildDirectSpecialReactionDamageInputsExplicit } from "./build-direct-special-reaction-damage-inputs";
import { createStatResolver, statsForCharacter } from "./stat-resolver";

function buildDirectSpecialReactionDamageInputs(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
) {
  if (evaluation.instance.type !== "attack") throw new Error("Expected attack instance");
  const stats = createStatResolver(evaluation, evaluation.instance.owner);
  return buildDirectSpecialReactionDamageInputsExplicit(
    evaluation.instance,
    evaluation.party,
    evaluation.enemy,
    contributions,
    stats,
    statsForCharacter(stats, evaluation.instance.owner),
  );
}

function makeCharacter(overrides: Partial<CharacterState["properties"]> = {}): CharacterState {
  return {
    id: "attacker",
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
      ...overrides,
    },
    weapon: {
      refinement: 1,
    },
  };
}

function makeAttack(
  reaction: SpecialReaction = "lunar-charged",
  overrides: Partial<AttackDefinition> = {},
): AttackDefinition {
  return {
    id: "test-attack",
    name: "Test Attack",
    element: "electro",
    category: "skill",
    damageFormula: {
      type: "direct-special",
      reaction,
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

function makeEvaluation(
  options: {
    attacker?: CharacterState;
    attack?: AttackDefinition;
    element?: "pyro" | "hydro" | "cryo" | "electro" | "dendro" | "anemo" | "geo";
    enemyLevel?: number;
    resistance?: number;
  } = {},
): EvaluationContext {
  const attacker = options.attacker ?? makeCharacter();
  const attack = options.attack ?? makeAttack();
  const element = options.element ?? "electro";

  return {
    party: [{ ...attacker, activeEffects: [] }],
    teamEffects: [],
    instance: {
      type: "attack",
      definition: attack,
      element,
      inputs: {},
      owner: { ...attacker, activeEffects: [] },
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

describe("buildDirectSpecialReactionDamageInputs", () => {
  it("builds direct special reaction inputs", () => {
    const result = buildDirectSpecialReactionDamageInputs(makeEvaluation(), []);

    expect(result.baseDamage).toBe(2000);
    expect(result.reactionCoefficient).toBe(3);
    expect(result.emBonus).toBe(0);
    expect(result.reactionBonus).toBe(0);
    expect(result.reactionBaseDamageBonus).toBe(0);
    expect(result.reactionAdditiveBaseDamage).toBe(0);
    expect(result.elevation).toBe(1);
    expect(result.critRate).toBe(0.5);
    expect(result.critDamage).toBe(1);
    expect(result.resistanceMultiplier).toBe(0.9);

    expect(result.defenseMultiplier).toBeCloseTo(99999999 / (99999999 + 950));
  });

  it.each([
    ["lunar-charged", 3],
    ["lunar-bloom", 1],
    ["lunar-crystallize", 1.6],
    ["stellar-conduct", 1],
    ["stellar-swirl", 1],
  ] as const)("uses the direct %s base reaction coefficient", (reaction, expected) => {
    const result = buildDirectSpecialReactionDamageInputs(
      makeEvaluation({
        attack: makeAttack(reaction),
      }),
      [],
    );

    expect(result.reactionCoefficient).toBe(expected);
  });

  it("uses a special reaction coefficient override", () => {
    const result = buildDirectSpecialReactionDamageInputs(
      makeEvaluation({
        attack: makeAttack("stellar-conduct"),
      }),
      [contribution("specialReactionCoefficientOverride", 1.7)],
    );

    expect(result.reactionCoefficient).toBe(1.7);
  });

  it("calculates special reaction EM bonus", () => {
    const result = buildDirectSpecialReactionDamageInputs(
      makeEvaluation({
        attacker: makeCharacter({
          em: 1000,
        }),
      }),
      [],
    );

    expect(result.emBonus).toBe(2);
  });

  it("sums special reaction bonus channels", () => {
    const result = buildDirectSpecialReactionDamageInputs(makeEvaluation(), [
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
    const result = buildDirectSpecialReactionDamageInputs(makeEvaluation(), [
      contribution("elevation", 0.25),
      contribution("elevation", 0.15),
    ]);

    expect(result.elevation).toBeCloseTo(1.4);
  });

  it("uses attacker crit stats", () => {
    const result = buildDirectSpecialReactionDamageInputs(
      makeEvaluation({
        attacker: makeCharacter({
          critRate: 0.75,
          critDamage: 1.8,
        }),
      }),
      [],
    );

    expect(result.critRate).toBe(0.75);
    expect(result.critDamage).toBe(1.8);
  });

  it("applies special defense reduction and ignore", () => {
    const result = buildDirectSpecialReactionDamageInputs(makeEvaluation(), [
      contribution("defenseReduction", 0.2),
      contribution("defenseIgnore", 0.25),
    ]);

    const defense = 950 * 0.8 * 0.75;

    expect(result.defenseMultiplier).toBeCloseTo(99999999 / (99999999 + defense));
  });

  it("uses the runtime damage element for resistance", () => {
    const evaluation = makeEvaluation({
      element: "cryo",
      resistance: 0.2,
    });

    evaluation.enemy.resistances.electro = 0.9;

    const result = buildDirectSpecialReactionDamageInputs(evaluation, []);

    expect(result.resistanceMultiplier).toBeCloseTo(0.8);
  });

  it("applies resistance reduction", () => {
    const result = buildDirectSpecialReactionDamageInputs(
      makeEvaluation({
        resistance: 0.1,
      }),
      [contribution("resistanceReduction", 0.4)],
    );

    expect(result.resistanceMultiplier).toBeCloseTo(1.15);
  });

  it("uses shared attack base damage resolution", () => {
    const attack = makeAttack("lunar-charged", {
      baseDamageScalings: [
        {
          stat: "atk",
          multiplier: {
            type: "constant",
            value: 1.5,
          },
        },
        {
          stat: "em",
          multiplier: {
            type: "constant",
            value: 0.5,
          },
        },
      ],
      formulaModifiers: {
        baseDamageMultiplier: {
          type: "constant",
          value: 2,
        },
      },
    });

    const result = buildDirectSpecialReactionDamageInputs(
      makeEvaluation({
        attacker: makeCharacter({
          em: 200,
        }),
        attack,
      }),
      [],
    );

    expect(result.baseDamage).toBe((1000 * 1.5 + 200 * 0.5) * 2);
  });

  it("does not use ordinary damage bonus", () => {
    const attacker = makeCharacter();

    attacker.properties.electroDamageBonus = 5;
    attacker.properties.allDamageBonus = 5;

    const result = buildDirectSpecialReactionDamageInputs(
      makeEvaluation({
        attacker,
      }),
      [contribution("damageBonus", 10)],
    );

    expect(result).not.toHaveProperty("damageBonus");
  });

  it("adds intrinsic additive damage to reaction additive contributions", () => {
    const attack = makeAttack("lunar-charged", {
      formulaModifiers: {
        additiveBaseDamage: {
          type: "product",
          factors: [
            { type: "stat", subject: "damage-owner", stat: "atk" },
            { type: "constant", value: 0.1 },
          ],
        },
      },
    });

    const result = buildDirectSpecialReactionDamageInputs(makeEvaluation({ attack }), [
      contribution("reactionAdditiveBaseDamage", 25),
      contribution("additiveBaseDamage", 1000),
    ]);

    expect(result.reactionAdditiveBaseDamage).toBe(125);
  });

  it("rejects a standard attack", () => {
    const attack = makeAttack("lunar-charged", {
      damageFormula: {
        type: "standard",
      },
    });

    expect(() =>
      buildDirectSpecialReactionDamageInputs(
        makeEvaluation({
          attack,
        }),
        [],
      ),
    ).toThrow();
  });

  it("rejects a non-attack damage instance", () => {
    const evaluation: EvaluationContext = {
      party: [{ ...makeCharacter(), activeEffects: [] }],
      teamEffects: [],
      instance: {
        type: "transformative-reaction",
        reaction: "hyperbloom",
        element: "dendro",
        owner: { ...makeCharacter(), activeEffects: [] },
      },
      enemy: {
        level: 90,
        resistances: {},
      },
    };

    expect(() => buildDirectSpecialReactionDamageInputs(evaluation, [])).toThrow();
  });
});
