import { describe, expect, it } from "vitest";
import type {
  AttackDefinition,
  CharacterState,
  EvaluationContext,
  ResolvedContribution,
  TalentKey,
  ValueExpression,
  StandardDamageInputs,
} from "@/engine/types/core";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import { buildStandardDamageInputs as buildStandardDamageInputsExplicit } from "./build-standard-damage-inputs";
import { createStatResolver } from "./stat-resolver";
import { calculateStandardDamage } from "./calculate-standard-damage";

{
  function buildStandardDamageInputs(
    evaluation: EvaluationContext,
    contributions: readonly ResolvedContribution[],
  ) {
    if (evaluation.instance.type !== "attack") throw new Error("Expected attack instance");
    const stats = createStatResolver(evaluation, evaluation.instance.owner);
    return buildStandardDamageInputsExplicit(
      evaluation.instance,
      evaluation.enemy,
      contributions,
      stats,
      stats,
    );
  }

  function makeCharacter(
    id: string,
    overrides: Partial<CharacterState["properties"]> = {},
  ): CharacterState {
    return {
      id,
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
      id: "test-attack",
      name: "Test Attack",
      element: "pyro",
      category: "skill",
      damageFormula: {
        type: "standard",
      },
      baseDamageScalings: [
        {
          stat: "atk",
          multiplier: talentMultiplier("skill", [-1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2]),
        },
      ],
      ...overrides,
    };
  }

  function makeEvaluation(
    options: {
      attacker?: CharacterState;
      attack?: AttackDefinition;
      element?: "pyro" | "hydro" | "cryo" | "electro" | "dendro";
      reaction?: "vaporize" | "melt" | "aggravate" | "spread";
      enemyLevel?: number;
      resistance?: number;
    } = {},
  ): EvaluationContext {
    const attacker = options.attacker ?? makeCharacter("attacker");

    const attack = options.attack ?? makeAttack();

    const element = options.element ?? "pyro";

    return {
      party: [{ ...attacker, activeEffects: [] }],
      instance: {
        type: "attack",
        definition: attack,
        element,
        reaction: options.reaction,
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

  describe("buildStandardDamageInputs", () => {
    it("builds plain standard damage inputs", () => {
      const result = buildStandardDamageInputs(makeEvaluation(), []);

      expect(result.baseDamage).toBe(2000);
      expect(result.additiveBaseDamage).toBe(0);
      expect(result.damageBonus).toBe(0);
      expect(result.critRate).toBe(0.5);
      expect(result.critDamage).toBe(1);
      expect(result.defenseMultiplier).toBe(0.5);
      expect(result.resistanceMultiplier).toBe(0.9);
      expect(result.amplifyingMultiplier).toBe(1);
    });

    it("sums multiple motion value scalings", () => {
      const attack = makeAttack({
        baseDamageScalings: [
          {
            stat: "atk",
            multiplier: talentMultiplier("skill", [-1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2]),
          },
          {
            stat: "em",
            multiplier: talentMultiplier("skill", [-1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.5]),
          },
        ],
      });

      const attacker = makeCharacter("attacker", {
        em: 200,
      });

      const result = buildStandardDamageInputs(
        makeEvaluation({
          attacker,
          attack,
        }),
        [],
      );

      expect(result.baseDamage).toBe(2100);
    });

    it("uses the talent matching the attack category", () => {
      const attacker = makeCharacter("attacker");

      attacker.talentLevels.skill = 2;

      const attack = makeAttack({
        baseDamageScalings: [
          {
            stat: "atk",
            multiplier: talentMultiplier("skill", [-1, 1, 3]),
          },
        ],
      });

      const result = buildStandardDamageInputs(
        makeEvaluation({
          attacker,
          attack,
        }),
        [],
      );

      expect(result.baseDamage).toBe(3000);
    });

    it("applies intrinsic base damage multiplier", () => {
      const attack = makeAttack({
        formulaModifiers: {
          baseDamageMultiplier: {
            type: "constant",
            value: 1.6,
          },
        },
      });

      const result = buildStandardDamageInputs(
        makeEvaluation({
          attack,
        }),
        [],
      );

      expect(result.baseDamage).toBe(3200);
    });

    it("multiplies intrinsic and contextual base damage multipliers", () => {
      const attack = makeAttack({
        formulaModifiers: {
          baseDamageMultiplier: {
            type: "constant",
            value: 2.2,
          },
        },
      });

      const result = buildStandardDamageInputs(
        makeEvaluation({
          attack,
        }),
        [contribution("baseDamageMultiplier", 2)],
      );

      expect(result.baseDamage).toBeCloseTo(2000 * 2.2 * 2);
    });

    it("multiplies multiple contextual base damage multipliers", () => {
      const result = buildStandardDamageInputs(makeEvaluation(), [
        contribution("baseDamageMultiplier", 1.5),
        contribution("baseDamageMultiplier", 2),
      ]);

      expect(result.baseDamage).toBe(2000 * 1.5 * 2);
    });

    it("adds intrinsic and contextual additive base damage", () => {
      const attack = makeAttack({
        formulaModifiers: {
          additiveBaseDamage: {
            type: "constant",
            value: 100,
          },
        },
      });

      const result = buildStandardDamageInputs(
        makeEvaluation({
          attack,
        }),
        [contribution("additiveBaseDamage", 200)],
      );

      expect(result.additiveBaseDamage).toBe(300);
    });

    it("adds all, elemental, and contextual damage bonus", () => {
      const attacker = makeCharacter("attacker");

      attacker.properties.allDamageBonus = 0.2;
      attacker.properties.pyroDamageBonus = 0.3;

      const result = buildStandardDamageInputs(
        makeEvaluation({
          attacker,
        }),
        [contribution("damageBonus", 0.2)],
      );

      expect(result.damageBonus).toBeCloseTo(0.7);
    });

    it("uses runtime element for damage bonus", () => {
      const attacker = makeCharacter("attacker");

      attacker.properties.pyroDamageBonus = 0.2;
      attacker.properties.hydroDamageBonus = 0.5;
      attacker.properties.allDamageBonus = 0.1;

      const result = buildStandardDamageInputs(
        makeEvaluation({
          attacker,
          element: "hydro",
        }),
        [],
      );

      expect(result.damageBonus).toBe(0.6);
    });

    it("applies defense reduction and defense ignore", () => {
      const result = buildStandardDamageInputs(makeEvaluation(), [
        contribution("defenseReduction", 0.2),
        contribution("defenseIgnore", 0.25),
      ]);

      const attackerTerm = 190;
      const enemyTerm = 190 * 0.8 * 0.75;

      expect(result.defenseMultiplier).toBeCloseTo(attackerTerm / (attackerTerm + enemyTerm));
    });

    it("uses runtime element for resistance", () => {
      const evaluation = makeEvaluation({
        element: "hydro",
        resistance: 0.2,
      });

      evaluation.enemy.resistances.pyro = 0.9;

      const result = buildStandardDamageInputs(evaluation, []);

      expect(result.resistanceMultiplier).toBeCloseTo(0.8);
    });

    it("applies resistance reduction", () => {
      const result = buildStandardDamageInputs(
        makeEvaluation({
          resistance: 0.1,
        }),
        [contribution("resistanceReduction", 0.4)],
      );

      expect(result.resistanceMultiplier).toBeCloseTo(1.15);
    });

    it("uses the high resistance formula", () => {
      const result = buildStandardDamageInputs(
        makeEvaluation({
          resistance: 0.8,
        }),
        [],
      );

      expect(result.resistanceMultiplier).toBeCloseTo(1 / 4.2);
    });

    it("builds vaporize multiplier", () => {
      const attacker = makeCharacter("attacker", {
        em: 100,
      });

      const result = buildStandardDamageInputs(
        makeEvaluation({
          attacker,
          element: "hydro",
          reaction: "vaporize",
        }),
        [contribution("reactionBonus", 0.2)],
      );

      const emBonus = (2.78 * 100) / 1500;

      expect(result.amplifyingMultiplier).toBeCloseTo(2 * (1 + emBonus + 0.2));
    });

    it("builds melt multiplier", () => {
      const result = buildStandardDamageInputs(
        makeEvaluation({
          element: "cryo",
          reaction: "melt",
        }),
        [],
      );

      expect(result.amplifyingMultiplier).toBe(1.5);
    });

    it("adds aggravate base damage", () => {
      const attacker = makeCharacter("attacker", {
        em: 200,
      });

      const result = buildStandardDamageInputs(
        makeEvaluation({
          attacker,
          element: "electro",
          reaction: "aggravate",
        }),
        [contribution("reactionBonus", 0.1)],
      );

      const emBonus = (5 * 200) / 1400;
      const expected = 1.15 * getReactionLevelMultiplier(90) * (1 + emBonus + 0.1);

      expect(result.additiveBaseDamage).toBeCloseTo(expected);
      expect(result.amplifyingMultiplier).toBe(1);
    });

    it("adds spread base damage", () => {
      const result = buildStandardDamageInputs(
        makeEvaluation({
          element: "dendro",
          reaction: "spread",
        }),
        [],
      );

      expect(result.additiveBaseDamage).toBeCloseTo(1.25 * getReactionLevelMultiplier(90));
    });

    it("rejects invalid aggravate element", () => {
      expect(() =>
        buildStandardDamageInputs(
          makeEvaluation({
            element: "pyro",
            reaction: "aggravate",
          }),
          [],
        ),
      ).toThrow();
    });

    it("rejects invalid vaporize element", () => {
      expect(() =>
        buildStandardDamageInputs(
          makeEvaluation({
            element: "electro",
            reaction: "vaporize",
          }),
          [],
        ),
      ).toThrow();
    });

    it("rejects non-attack damage context", () => {
      const evaluation: EvaluationContext = {
        party: [{ ...makeCharacter("attacker"), activeEffects: [] }],
        instance: {
          type: "transformative-reaction",
          reaction: "hyperbloom",
          element: "dendro",
          owner: { ...makeCharacter("attacker"), activeEffects: [] },
        },
        enemy: {
          level: 90,
          resistances: {},
        },
      };

      expect(() => buildStandardDamageInputs(evaluation, [])).toThrow();
    });
  });
}

{
  function makeInputs(overrides: Partial<StandardDamageInputs> = {}): StandardDamageInputs {
    return {
      baseDamage: 1000,
      additiveBaseDamage: 0,
      damageBonus: 0,
      critRate: 0,
      critDamage: 0,
      defenseMultiplier: 1,
      resistanceMultiplier: 1,
      amplifyingMultiplier: 1,
      ...overrides,
    };
  }

  describe("calculateStandardDamage", () => {
    it("calculates plain base damage", () => {
      const result = calculateStandardDamage(makeInputs());

      expect(result.nonCritHit).toBe(1000);
      expect(result.critHit).toBe(1000);
      expect(result.averageHit).toBe(1000);
    });

    it("adds additive base damage to base damage", () => {
      const result = calculateStandardDamage(
        makeInputs({
          baseDamage: 1500,
          additiveBaseDamage: 500,
        }),
      );

      expect(result.nonCritHit).toBe(2000);
    });

    it("applies damage bonus", () => {
      const result = calculateStandardDamage(
        makeInputs({
          damageBonus: 0.5,
        }),
      );

      expect(result.nonCritHit).toBe(1500);
    });

    it("applies defense and resistance multipliers", () => {
      const result = calculateStandardDamage(
        makeInputs({
          defenseMultiplier: 0.5,
          resistanceMultiplier: 0.9,
        }),
      );

      expect(result.nonCritHit).toBeCloseTo(450);
    });

    it("applies amplifying multiplier", () => {
      const result = calculateStandardDamage(
        makeInputs({
          amplifyingMultiplier: 2,
        }),
      );

      expect(result.nonCritHit).toBe(2000);
    });

    it("calculates crit damage", () => {
      const result = calculateStandardDamage(
        makeInputs({
          critDamage: 1.5,
        }),
      );

      expect(result.nonCritHit).toBe(1000);
      expect(result.critHit).toBe(2500);
    });

    it("calculates average damage from crit rate", () => {
      const result = calculateStandardDamage(
        makeInputs({
          critRate: 0.5,
          critDamage: 1,
        }),
      );

      expect(result.nonCritHit).toBe(1000);
      expect(result.critHit).toBe(2000);
      expect(result.averageHit).toBe(1500);
    });

    it("caps effective crit rate at 100%", () => {
      const result = calculateStandardDamage(
        makeInputs({
          critRate: 1.5,
          critDamage: 1,
        }),
      );

      expect(result.averageHit).toBe(2000);
    });

    it("floors effective crit rate at 0%", () => {
      const result = calculateStandardDamage(
        makeInputs({
          critRate: -0.5,
          critDamage: 1,
        }),
      );

      expect(result.averageHit).toBe(1000);
    });

    it("combines all standard damage stages", () => {
      const result = calculateStandardDamage(
        makeInputs({
          baseDamage: 1500,
          additiveBaseDamage: 500,
          damageBonus: 0.5,
          critRate: 0.5,
          critDamage: 1,
          defenseMultiplier: 0.5,
          resistanceMultiplier: 0.9,
          amplifyingMultiplier: 2,
        }),
      );

      // Base:
      // 1000 * 1.5 + 500 = 2000
      //
      // Non-crit:
      // 2000 * 1.5 * 0.5 * 0.9 * 2 = 2700
      //
      // Crit:
      // 2700 * 2 = 5400
      //
      // Average:
      // 2700 * (1 + 0.5 * 1) = 4050

      expect(result.nonCritHit).toBeCloseTo(2700);
      expect(result.critHit).toBeCloseTo(5400);
      expect(result.averageHit).toBeCloseTo(4050);
    });
  });
}
