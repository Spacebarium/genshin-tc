import { describe, expect, it } from "vitest";
import type { DamageElement } from "@/engine/constants/elements";
import type {
  CharacterState,
  EvaluationContext,
  ResolvedContribution,
  TransformativeReaction,
  TransformativeReactionDamageInputs,
} from "@/engine/types/core";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import { buildTransformativeReactionDamageInputs as buildTransformativeReactionDamageInputsExplicit } from "./build-transformative-reaction-damage-inputs";
import { createStatResolver } from "./stat-resolver";
import { calculateTransformativeReactionDamage } from "./calculate-transformative-reaction-damage";

{
  function buildTransformativeReactionDamageInputs(
    evaluation: EvaluationContext,
    contributions: readonly ResolvedContribution[],
  ) {
    if (evaluation.instance.type !== "transformative-reaction") {
      throw new Error("Expected transformative reaction damage context");
    }
    const stats = createStatResolver(evaluation, evaluation.instance.owner);
    return buildTransformativeReactionDamageInputsExplicit(
      evaluation.instance,
      evaluation.enemy,
      contributions,
      stats,
    );
  }

  function makeCharacter(
    id: string,
    overrides: Partial<CharacterState["properties"]> = {},
  ): CharacterState {
    return {
      key: "bennett",
      id,
      weaponType: "sword",
      characterGroups: [],
      level: 90,
      constellation: 0,
      talentLevels: {
        normal: 1,
        skill: 1,
        burst: 1,
      },
      activeEffects: [],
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
        commonDamageBonus: 0,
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
    reaction: TransformativeReaction,
    options: {
      element?: DamageElement;
      em?: number;
      resistance?: number;
      level?: number;
      enemyLevel?: number;
    } = {},
  ): EvaluationContext {
    const attacker = makeCharacter("attacker", {
      em: options.em ?? 0,
    });
    attacker.level = options.level ?? 90;
    const element = options.element ?? "dendro";

    return {
      party: [{ ...attacker, activeEffects: [] }],
      instance: {
        type: "transformative-reaction",
        reaction,
        element,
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

  describe("buildTransformativeReactionDamageInputs", () => {
    it("builds plain transformative reaction inputs", () => {
      const result = buildTransformativeReactionDamageInputs(makeEvaluation("hyperbloom"), []);

      expect(result).toEqual({
        levelMultiplier: getReactionLevelMultiplier(90),
        reactionCoefficient: 3,
        emBonus: 0,
        reactionBonus: 0,
        reactionAdditiveBaseDamage: 0,
        critRate: 0,
        critDamage: 0,
        defenseMultiplier: 99999999 / (99999999 + 950),
        resistanceMultiplier: 0.9,
      });
    });

    it.each([
      ["burning", 0.25],
      ["swirl", 0.6],
      ["superconduct", 1.5],
      ["electro-charged", 2],
      ["bloom", 2],
      ["overloaded", 2.75],
      ["burgeon", 3],
      ["hyperbloom", 3],
      ["shatter", 3],
    ] satisfies readonly [TransformativeReaction, number][])(
      "uses %s coefficient",
      (reaction, coefficient) => {
        const result = buildTransformativeReactionDamageInputs(makeEvaluation(reaction), []);

        expect(result.reactionCoefficient).toBe(coefficient);
      },
    );

    it("uses attacker level multiplier", () => {
      const result = buildTransformativeReactionDamageInputs(
        makeEvaluation("hyperbloom", {
          level: 80,
        }),
        [],
      );

      expect(result.levelMultiplier).toBe(getReactionLevelMultiplier(80));
    });

    it("calculates transformative EM bonus", () => {
      const result = buildTransformativeReactionDamageInputs(
        makeEvaluation("hyperbloom", {
          em: 1000,
        }),
        [],
      );

      expect(result.emBonus).toBeCloseTo((16 * 1000) / 3000);
    });

    it("sums reaction bonus", () => {
      const result = buildTransformativeReactionDamageInputs(makeEvaluation("hyperbloom"), [
        contribution("reactionBonus", 0.1),
        contribution("reactionBonus", 0.2),
      ]);

      expect(result.reactionBonus).toBeCloseTo(0.3);
    });

    it("sums reaction additive base damage", () => {
      const result = buildTransformativeReactionDamageInputs(makeEvaluation("hyperbloom"), [
        contribution("reactionAdditiveBaseDamage", 100),
        contribution("reactionAdditiveBaseDamage", 50),
      ]);

      expect(result.reactionAdditiveBaseDamage).toBe(150);
    });

    it("uses transformative reaction crit only", () => {
      const evaluation = makeEvaluation("hyperbloom");

      evaluation.party[0].properties.critRate = 0.8;
      evaluation.party[0].properties.critDamage = 2;

      const result = buildTransformativeReactionDamageInputs(evaluation, [
        contribution("critRate", 0.25),
        contribution("critDamage", 0.5),
      ]);

      expect(result.critRate).toBe(0.25);
      expect(result.critDamage).toBe(0.5);
    });

    it("uses runtime reaction damage element for resistance", () => {
      const evaluation = makeEvaluation("swirl", {
        element: "pyro",
        resistance: 0.2,
      });

      evaluation.enemy.resistances.anemo = 0.9;

      const result = buildTransformativeReactionDamageInputs(evaluation, []);

      expect(result.resistanceMultiplier).toBeCloseTo(0.8);
    });

    it("applies resistance reduction", () => {
      const result = buildTransformativeReactionDamageInputs(
        makeEvaluation("hyperbloom", {
          resistance: 0.1,
        }),
        [contribution("resistanceReduction", 0.4)],
      );

      expect(result.resistanceMultiplier).toBeCloseTo(1.15);
    });

    it("uses high resistance formula", () => {
      const result = buildTransformativeReactionDamageInputs(
        makeEvaluation("hyperbloom", {
          resistance: 0.8,
        }),
        [],
      );

      expect(result.resistanceMultiplier).toBeCloseTo(1 / 4.2);
    });

    it("uses transformative defense multiplier", () => {
      const result = buildTransformativeReactionDamageInputs(makeEvaluation("hyperbloom"), []);

      expect(result.defenseMultiplier).toBeCloseTo(99999999 / (99999999 + 950));
    });

    it("applies defense reduction and defense ignore", () => {
      const result = buildTransformativeReactionDamageInputs(makeEvaluation("hyperbloom"), [
        contribution("defenseReduction", 0.2),
        contribution("defenseIgnore", 0.25),
      ]);

      const defense = 950 * 0.8 * 0.75;

      expect(result.defenseMultiplier).toBeCloseTo(99999999 / (99999999 + defense));
    });

    it("ignores ordinary damage bonus and attacker crit", () => {
      const evaluation = makeEvaluation("hyperbloom");

      evaluation.party[0].properties.critRate = 0.8;
      evaluation.party[0].properties.critDamage = 2;

      const result = buildTransformativeReactionDamageInputs(evaluation, [
        contribution("damageBonus", 5),
      ]);

      expect(result.reactionBonus).toBe(0);
      expect(result.critRate).toBe(0);
      expect(result.critDamage).toBe(0);
    });

    it("uses enemy level for transformative defense", () => {
      const result = buildTransformativeReactionDamageInputs(
        makeEvaluation("hyperbloom", {
          enemyLevel: 100,
        }),
        [],
      );

      expect(result.defenseMultiplier).toBeCloseTo(99999999 / (99999999 + 1000));
    });

    it("rejects non-transformative damage context", () => {
      const evaluation: EvaluationContext = {
        party: [{ ...makeCharacter("attacker"), activeEffects: [] }],
        instance: {
          type: "attack",
          definition: {
            id: "test",
            name: "Test",
            element: "pyro",
            category: "skill",
            damageFormula: {
              type: "standard",
            },
            baseDamageScalings: [],
          },
          element: "pyro",
          inputs: {},
          owner: { ...makeCharacter("attacker"), activeEffects: [] },
        },
        enemy: {
          level: 90,
          resistances: {},
        },
      };

      expect(() => buildTransformativeReactionDamageInputs(evaluation, [])).toThrow();
    });
  });
}

{
  function makeInputs(
    overrides: Partial<TransformativeReactionDamageInputs> = {},
  ): TransformativeReactionDamageInputs {
    return {
      levelMultiplier: 100,
      reactionCoefficient: 3,
      emBonus: 0,
      reactionBonus: 0,
      reactionAdditiveBaseDamage: 0,
      critRate: 0,
      critDamage: 0,
      defenseMultiplier: 1,
      resistanceMultiplier: 1,
      ...overrides,
    };
  }

  describe("calculateTransformativeReactionDamage", () => {
    it("calculates base transformative damage", () => {
      const result = calculateTransformativeReactionDamage(makeInputs());

      expect(result.nonCritHit).toBe(300);
      expect(result.critHit).toBe(300);
      expect(result.averageHit).toBe(300);
    });

    it("applies EM bonus and reaction bonus", () => {
      const result = calculateTransformativeReactionDamage(
        makeInputs({
          emBonus: 0.5,
          reactionBonus: 0.2,
        }),
      );

      expect(result.nonCritHit).toBeCloseTo(3 * 100 * 1.7);
    });

    it("adds reaction additive base damage after reaction scaling", () => {
      const result = calculateTransformativeReactionDamage(
        makeInputs({
          reactionAdditiveBaseDamage: 50,
        }),
      );

      expect(result.nonCritHit).toBe(350);
    });

    it("applies defense and resistance multipliers", () => {
      const result = calculateTransformativeReactionDamage(
        makeInputs({
          defenseMultiplier: 0.99999,
          resistanceMultiplier: 0.9,
        }),
      );

      expect(result.nonCritHit).toBeCloseTo(300 * 0.99999 * 0.9);
    });

    it("calculates transformative reaction crit", () => {
      const result = calculateTransformativeReactionDamage(
        makeInputs({
          critRate: 0.25,
          critDamage: 1,
        }),
      );

      expect(result.nonCritHit).toBe(300);
      expect(result.critHit).toBe(600);
      expect(result.averageHit).toBe(375);
    });

    it("clamps crit rate below zero", () => {
      const result = calculateTransformativeReactionDamage(
        makeInputs({
          critRate: -1,
          critDamage: 1,
        }),
      );

      expect(result.averageHit).toBe(300);
    });

    it("clamps crit rate above one", () => {
      const result = calculateTransformativeReactionDamage(
        makeInputs({
          critRate: 2,
          critDamage: 1,
        }),
      );

      expect(result.averageHit).toBe(600);
    });
  });
}
