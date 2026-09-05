import { describe, expect, it } from "vitest";
import type {
  AttackDefinition,
  CharacterState,
  EvaluationContext,
  ResolvedContribution,
  SpecialReaction,
  DirectSpecialReactionDamageInputs,
  SpecialReactionProc,
  IndirectSpecialReactionDamageInputs,
  SpecialReactionProcEvaluationContext,
  IndirectSpecialReactionContributionResult,
} from "@/engine/types/core";
import { buildDirectSpecialReactionDamageInputs as buildDirectSpecialReactionDamageInputsExplicit } from "./build-direct-special-reaction-damage-inputs";
import { createStatResolver } from "./stat-resolver";
import { calculateDirectSpecialReactionDamage } from "./calculate-direct-special-reaction-damage";
import { buildIndirectSpecialReactionDamageInputs as buildIndirectSpecialReactionDamageInputsExplicit } from "./build-indirect-special-reaction-damage-inputs";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import { calculateIndirectSpecialReactionContribution } from "./calculate-indirect-special-reaction-contribution";
import { calculateDamage } from "./calculate-damage";
import { calculateIndirectSpecialReaction } from "./calculate-indirect-special-reaction";
import { aggregateIndirectSpecialReactionDamage } from "./aggregate-indirect-special-reaction-damage";

{
  function buildDirectSpecialReactionDamageInputs(
    evaluation: EvaluationContext,
    contributions: readonly ResolvedContribution[],
  ) {
    if (evaluation.instance.type !== "attack") throw new Error("Expected attack instance");
    const stats = createStatResolver(evaluation, evaluation.instance.owner);
    return buildDirectSpecialReactionDamageInputsExplicit(
      evaluation.instance,
      evaluation.enemy,
      contributions,
      stats,
    );
  }

  function makeCharacter(overrides: Partial<CharacterState["properties"]> = {}): CharacterState {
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

  function contribution(
    target: ResolvedContribution["target"],
    value: number,
  ): ResolvedContribution {
    return {
      target,
      value,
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
        baseDamageMultiplier: {
          type: "constant",
          value: 2,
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
        additiveBaseDamage: {
          type: "product",
          factors: [
            { type: "stat", subject: "damage-owner", stat: "atk" },
            { type: "constant", value: 0.1 },
          ],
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
}

{
  function makeInputs(
    overrides: Partial<DirectSpecialReactionDamageInputs> = {},
  ): DirectSpecialReactionDamageInputs {
    return {
      baseDamage: 1000,
      reactionCoefficient: 3,
      emBonus: 0,
      reactionBonus: 0,
      reactionBaseDamageBonus: 0,
      reactionAdditiveBaseDamage: 0,
      elevation: 1,
      critRate: 0.5,
      critDamage: 1,
      defenseMultiplier: 1,
      resistanceMultiplier: 1,
      ...overrides,
    };
  }

  describe("calculateDirectSpecialReactionDamage", () => {
    it("calculates plain direct special reaction damage", () => {
      const result = calculateDirectSpecialReactionDamage(makeInputs());

      expect(result.nonCritHit).toBe(3000);
      expect(result.critHit).toBe(6000);
      expect(result.averageHit).toBe(4500);
    });

    it("applies all direct special reaction formula channels", () => {
      const result = calculateDirectSpecialReactionDamage(
        makeInputs({
          baseDamage: 1000,
          reactionCoefficient: 1.6,
          emBonus: 0.2,
          reactionBonus: 0.3,
          reactionBaseDamageBonus: 0.25,
          reactionAdditiveBaseDamage: 100,
          elevation: 1.2,
          critRate: 0.4,
          critDamage: 1.5,
          defenseMultiplier: 0.9,
          resistanceMultiplier: 0.8,
        }),
      );

      const baseDamage = 1.6 * 1000 * 1.25 * 1.5 + 100;
      const nonCrit = baseDamage * 1.2 * 0.9 * 0.8;

      expect(result.nonCritHit).toBeCloseTo(nonCrit);
      expect(result.critHit).toBeCloseTo(nonCrit * 2.5);
      expect(result.averageHit).toBeCloseTo(nonCrit * (1 + 0.4 * 1.5));
    });

    it("applies reaction additive base damage after reaction bonus multipliers", () => {
      const result = calculateDirectSpecialReactionDamage(
        makeInputs({
          baseDamage: 100,
          reactionCoefficient: 2,
          reactionBaseDamageBonus: 1,
          emBonus: 1,
          reactionAdditiveBaseDamage: 50,
          elevation: 2,
          critRate: 0,
          defenseMultiplier: 1,
          resistanceMultiplier: 1,
        }),
      );

      const expected = (2 * 100 * 2 * 2 + 50) * 2;

      expect(result.nonCritHit).toBe(expected);
    });

    it("clamps crit rate above one", () => {
      const result = calculateDirectSpecialReactionDamage(
        makeInputs({
          critRate: 2,
          critDamage: 1.5,
        }),
      );

      expect(result.averageHit).toBe(result.critHit);
    });

    it("clamps crit rate below zero", () => {
      const result = calculateDirectSpecialReactionDamage(
        makeInputs({
          critRate: -1,
          critDamage: 1.5,
        }),
      );

      expect(result.averageHit).toBe(result.nonCritHit);
    });
  });
}

{
  function buildIndirectSpecialReactionDamageInputs(
    evaluation: EvaluationContext,
    contributions: readonly ResolvedContribution[],
  ) {
    const [contributor] = evaluation.party;
    if (contributor === undefined) throw new Error("Expected a contributor");
    if (evaluation.instance.type !== "special-reaction-proc") {
      throw new Error("Expected indirect special reaction damage instance");
    }
    const stats = createStatResolver(evaluation, contributor);
    return buildIndirectSpecialReactionDamageInputsExplicit(
      evaluation.instance,
      contributor,
      evaluation.enemy,
      contributions,
      stats,
    );
  }

  function makeCharacter(overrides: Partial<CharacterState["properties"]> = {}): CharacterState {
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
        ...overrides,
      },
      weapon: {
        refinement: 1,
      },
    };
  }

  function makeEvaluation(
    options: {
      attacker?: CharacterState;
      reaction?: SpecialReactionProc;
      element?: "anemo" | "cryo" | "electro" | "geo";
      enemyLevel?: number;
      resistance?: number;
    } = {},
  ): EvaluationContext {
    const attacker = options.attacker ?? makeCharacter();
    const reaction = options.reaction ?? "stellar-swirl";
    const element = options.element ?? "anemo";
    const contributor = { ...attacker, activeEffects: [] };

    return {
      party: [contributor],
      instance: {
        type: "special-reaction-proc",
        contributors: [contributor],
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

  function contribution(
    target: ResolvedContribution["target"],
    value: number,
  ): ResolvedContribution {
    return {
      target,
      value,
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

    it("rejects a non-indirect-special damage instance", () => {
      const evaluation: EvaluationContext = {
        party: [{ ...makeCharacter(), activeEffects: [] }],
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

      expect(() => buildIndirectSpecialReactionDamageInputs(evaluation, [])).toThrow(
        "Expected indirect special reaction damage instance",
      );
    });
  });
}

{
  function makeInputs(
    overrides: Partial<IndirectSpecialReactionDamageInputs> = {},
  ): IndirectSpecialReactionDamageInputs {
    return {
      levelMultiplier: 1000,
      reactionCoefficient: 3,
      emBonus: 0,
      reactionBonus: 0,
      reactionBaseDamageBonus: 0,
      reactionAdditiveBaseDamage: 0,
      elevation: 1,
      critRate: 0.5,
      critDamage: 1,
      defenseMultiplier: 1,
      resistanceMultiplier: 1,
      ...overrides,
    };
  }

  describe("calculateIndirectSpecialReactionContribution", () => {
    it("calculates a plain indirect special reaction contribution", () => {
      const result = calculateIndirectSpecialReactionContribution(makeInputs());

      expect(result.nonCrit).toBe(3000);
      expect(result.crit).toBe(6000);
      expect(result.critRate).toBe(0.5);
    });

    it("applies reaction base damage bonus multiplicatively to the level-scaled base", () => {
      const result = calculateIndirectSpecialReactionContribution(
        makeInputs({
          reactionBaseDamageBonus: 0.5,
        }),
      );

      expect(result.nonCrit).toBe(4500);
    });

    it("adds EM bonus and reaction bonus together", () => {
      const result = calculateIndirectSpecialReactionContribution(
        makeInputs({
          emBonus: 0.4,
          reactionBonus: 0.2,
        }),
      );

      expect(result.nonCrit).toBe(4800);
    });

    it("applies reaction additive base damage after multiplicative reaction scaling", () => {
      const result = calculateIndirectSpecialReactionContribution(
        makeInputs({
          reactionAdditiveBaseDamage: 500,
        }),
      );

      expect(result.nonCrit).toBe(3500);
    });

    it("applies elevation after base damage calculation", () => {
      const result = calculateIndirectSpecialReactionContribution(
        makeInputs({
          elevation: 1.25,
        }),
      );

      expect(result.nonCrit).toBe(3750);
    });

    it("applies defense and resistance multipliers", () => {
      const result = calculateIndirectSpecialReactionContribution(
        makeInputs({
          defenseMultiplier: 0.8,
          resistanceMultiplier: 0.9,
        }),
      );

      expect(result.nonCrit).toBeCloseTo(2160);
    });

    it("calculates crit damage from the final non-crit contribution", () => {
      const result = calculateIndirectSpecialReactionContribution(
        makeInputs({
          critDamage: 1.5,
        }),
      );

      expect(result.nonCrit).toBe(3000);
      expect(result.crit).toBe(7500);
    });

    it("clamps crit rate below zero", () => {
      const result = calculateIndirectSpecialReactionContribution(
        makeInputs({
          critRate: -0.25,
        }),
      );

      expect(result.critRate).toBe(0);
    });

    it("clamps crit rate above one", () => {
      const result = calculateIndirectSpecialReactionContribution(
        makeInputs({
          critRate: 1.25,
        }),
      );

      expect(result.critRate).toBe(1);
    });

    it("combines all formula terms in the correct order", () => {
      const result = calculateIndirectSpecialReactionContribution(
        makeInputs({
          levelMultiplier: 2000,
          reactionCoefficient: 3,
          reactionBaseDamageBonus: 0.25,
          emBonus: 0.5,
          reactionBonus: 0.2,
          reactionAdditiveBaseDamage: 400,
          elevation: 1.1,
          defenseMultiplier: 0.8,
          resistanceMultiplier: 0.9,
          critRate: 0.6,
          critDamage: 1.4,
        }),
      );

      const baseDamage = 3 * 2000 * 1.25 * 1.7 + 400;
      const nonCrit = baseDamage * 1.1 * 0.8 * 0.9;

      expect(result.nonCrit).toBeCloseTo(nonCrit);
      expect(result.crit).toBeCloseTo(nonCrit * 2.4);
      expect(result.critRate).toBe(0.6);
    });
  });
}

{
  function makeCharacter(
    id: string,
    overrides: Partial<CharacterState["properties"]> = {},
  ): CharacterState {
    return {
      id,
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
        critRate: 0,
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

  function makeEvaluation(
    characters: readonly CharacterState[],
  ): SpecialReactionProcEvaluationContext {
    return {
      party: characters,
      instance: {
        type: "special-reaction-proc",
        contributors: characters,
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

      const result = calculateDamage(evaluation);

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

      expect(result.nonCritHit).toBeGreaterThan(0);
      expect(result.averageHit).toBe(result.nonCritHit);
    });

    it("passes contributor-specific contributions through independently", () => {
      const first = makeCharacter("first", {
        critRate: 0,
      });
      const second = makeCharacter("second", {
        critRate: 0,
      });
      const evaluation = makeEvaluation([first, second]);

      const withoutBonus = calculateDamage(evaluation);
      evaluation.party[0].activeEffects = [
        {
          definition: {
            id: "test-bonus",
            name: "Test Bonus",
            recipient: "owner",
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

      const withBonus = calculateDamage(evaluation);

      expect(withBonus.nonCritHit).toBeGreaterThan(withoutBonus.nonCritHit);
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

      const result = calculateDamage(evaluation);

      expect(result.averageHit).toBeGreaterThan(result.nonCritHit);
      expect(result.averageHit).toBeLessThan(result.critHit);
    });

    it("rejects an empty contributor list", () => {
      expect(() => calculateIndirectSpecialReaction(makeEvaluation([]))).toThrow(
        "Expected at least 1 indirect special reaction contributor",
      );
    });
  });
}

{
  function contribution(
    nonCrit: number,
    crit: number,
    critRate: number,
  ): IndirectSpecialReactionContributionResult {
    return {
      nonCrit,
      crit,
      critRate,
    };
  }

  describe("aggregateIndirectSpecialReactionDamage", () => {
    it("applies only the first weight for one contributor", () => {
      const result = aggregateIndirectSpecialReactionDamage([contribution(100, 200, 0.5)]);

      expect(result.nonCritHit).toBe(60);
      expect(result.critHit).toBe(120);

      // 50% × 60 + 50% × 120
      expect(result.averageHit).toBe(90);
    });

    it("ranks contributors from highest damage to lowest", () => {
      const result = aggregateIndirectSpecialReactionDamage([
        contribution(100, 200, 0),
        contribution(300, 600, 0),
        contribution(200, 400, 0),
      ]);

      // 300 × 0.60
      // 200 × 0.30
      // 100 × 0.05
      expect(result.nonCritHit).toBe(245);
    });

    it("does not renormalize weights when fewer than four contributors exist", () => {
      const result = aggregateIndirectSpecialReactionDamage([
        contribution(200, 400, 0),
        contribution(100, 200, 0),
      ]);

      // 200 × 0.60
      // 100 × 0.30
      //
      // The unused 0.05 + 0.05
      // is not redistributed.
      expect(result.nonCritHit).toBe(150);
    });

    it("applies all four contribution weights", () => {
      const result = aggregateIndirectSpecialReactionDamage([
        contribution(100, 200, 0),
        contribution(400, 800, 0),
        contribution(200, 400, 0),
        contribution(300, 600, 0),
      ]);

      // 400 × 0.60 = 240
      // 300 × 0.30 =  90
      // 200 × 0.05 =  10
      // 100 × 0.05 =   5
      expect(result.nonCritHit).toBe(345);
    });

    it("calculates nonCrit with every contributor using their non-crit value", () => {
      const result = aggregateIndirectSpecialReactionDamage([
        contribution(100, 500, 0.5),
        contribution(200, 300, 0.5),
      ]);

      // rank:
      // 200 × 0.60
      // 100 × 0.30
      expect(result.nonCritHit).toBe(150);
    });

    it("calculates crit with every contributor using their crit value", () => {
      const result = aggregateIndirectSpecialReactionDamage([
        contribution(100, 500, 0.5),
        contribution(200, 300, 0.5),
      ]);

      // rank changes:
      // 500 × 0.60
      // 300 × 0.30
      expect(result.critHit).toBe(390);
    });

    it("equals nonCrit when every contributor has zero crit rate", () => {
      const result = aggregateIndirectSpecialReactionDamage([
        contribution(100, 300, 0),
        contribution(150, 250, 0),
      ]);

      expect(result.averageHit).toBe(result.nonCritHit);
    });

    it("equals crit when every contributor has 100% crit rate", () => {
      const result = aggregateIndirectSpecialReactionDamage([
        contribution(100, 300, 1),
        contribution(150, 250, 1),
      ]);

      expect(result.averageHit).toBe(result.critHit);
    });

    it("calculates exact average when crit outcomes change contributor ranking", () => {
      const result = aggregateIndirectSpecialReactionDamage([
        contribution(100, 300, 0.5),
        contribution(150, 200, 0.5),
      ]);

      /*
       * Four equally likely states:
       *
       * A NC, B NC:
       *   150 × .60 + 100 × .30
       *   = 120
       *
       * A C, B NC:
       *   300 × .60 + 150 × .30
       *   = 225
       *
       * A NC, B C:
       *   200 × .60 + 100 × .30
       *   = 150
       *
       * A C, B C:
       *   300 × .60 + 200 × .30
       *   = 240
       *
       * average =
       *   (120 + 225 + 150 + 240) / 4
       *   = 183.75
       */

      expect(result.nonCritHit).toBe(120);
      expect(result.critHit).toBe(240);
      expect(result.averageHit).toBe(183.75);
    });

    it("uses each crit state's actual probability", () => {
      const result = aggregateIndirectSpecialReactionDamage([
        contribution(100, 300, 0.25),
        contribution(150, 200, 0.75),
      ]);

      /*
       * NN:
       * P = .75 × .25 = .1875
       * damage = 120
       *
       * CN:
       * P = .25 × .25 = .0625
       * damage = 225
       *
       * NC:
       * P = .75 × .75 = .5625
       * damage = 150
       *
       * CC:
       * P = .25 × .75 = .1875
       * damage = 240
       */

      const expected = 0.1875 * 120 + 0.0625 * 225 + 0.5625 * 150 + 0.1875 * 240;

      expect(result.averageHit).toBeCloseTo(expected);
    });

    it("supports four contributors with independent crit outcomes", () => {
      const result = aggregateIndirectSpecialReactionDamage([
        contribution(100, 200, 0),
        contribution(200, 400, 1),
        contribution(300, 600, 0),
        contribution(400, 800, 1),
      ]);

      /*
       * Realized values are deterministic:
       *
       * A = 100
       * B = 400
       * C = 300
       * D = 800
       *
       * Ranked:
       * 800 × .60 = 480
       * 400 × .30 = 120
       * 300 × .05 = 15
       * 100 × .05 = 5
       */
      expect(result.averageHit).toBe(620);
    });

    it("rejects zero contributors", () => {
      expect(() => aggregateIndirectSpecialReactionDamage([])).toThrow(
        "Expected at least 1 indirect special reaction contributor",
      );
    });

    it("rejects more than four contributors", () => {
      const contributors = [
        contribution(100, 200, 0.5),
        contribution(100, 200, 0.5),
        contribution(100, 200, 0.5),
        contribution(100, 200, 0.5),
        contribution(100, 200, 0.5),
      ];

      expect(() => aggregateIndirectSpecialReactionDamage(contributors)).toThrow(
        "Expected at most 4 indirect special reaction contributors",
      );
    });
  });
}
