import { describe, expect, it } from "vitest";
import type {
  CharacterPropertyKey,
  CharacterStatKey,
  CharacterState,
  AttackCategory,
  AttackDefinition,
  EvaluationContext,
  ResolvedContribution,
} from "@/engine/types/core";
import { DAMAGE_ELEMENTS } from "@/engine/constants/elements";
import { makeCharacter } from "@/engine/testing/make-character";
import { getElementDamageBonusProperty } from "@/engine/calculation/character-properties";
import type { DamageElement } from "@/engine/constants/elements";
import { buildStandardDamageInputs as buildStandardDamageInputsExplicit } from "./build-standard-damage-inputs";
import { buildDirectSpecialReactionDamageInputs as buildDirectSpecialReactionDamageInputsExplicit } from "./build-direct-special-reaction-damage-inputs";
import { buildTransformativeReactionDamageInputs as buildTransformativeReactionDamageInputsExplicit } from "./build-transformative-reaction-damage-inputs";
import { createStatResolver } from "./stat-resolver";

{
  function makeState(
    properties: Partial<Record<CharacterPropertyKey, number>> = {},
  ): CharacterState {
    return {
      ...makeCharacter("test", {
        baseHp: 10_000,
        flatHp: 0,
        hpPercent: 0,

        baseAtk: 900,
        flatAtk: 300,
        atkPercent: 0.5,

        baseDef: 700,
        flatDef: 0,
        defPercent: 0,

        em: 0,
        critRate: 0.05,
        critDamage: 0.5,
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

        ...properties,
      }),
      activeEffects: [],
    };
  }

  function readCharacterStat(character: CharacterState, stat: CharacterStatKey): number {
    const owner = { ...character, activeEffects: [] };
    const evaluation = {
      party: [owner],
      instance: {
        type: "attack" as const,
        owner,
        definition: {
          id: "test",
          name: "Test",
          element: "physical" as const,
          category: "normal" as const,
          damageFormula: { type: "standard" as const },
          baseDamageScalings: [],
        },
        element: "physical" as const,
        inputs: {},
      },
      enemy: { level: 90, resistances: {} },
    };

    return createStatResolver(evaluation, owner).read(owner, stat);
  }

  describe("readCharacterStat", () => {
    it("reads base ATK without including ATK% or flat ATK", () => {
      const state = makeState();

      expect(readCharacterStat(state, "baseAtk")).toBe(900);
    });

    it("derives total ATK from base ATK, ATK%, and flat ATK", () => {
      const state = makeState();

      // 900 * (1 + 0.5) + 300
      expect(readCharacterStat(state, "atk")).toBe(1650);
    });

    it("changing flat ATK changes total ATK but not base ATK", () => {
      const before = makeState({ flatAtk: 300 });
      const after = makeState({ flatAtk: 800 });

      expect(readCharacterStat(before, "baseAtk")).toBe(900);
      expect(readCharacterStat(after, "baseAtk")).toBe(900);

      expect(readCharacterStat(before, "atk")).toBe(1650);
      expect(readCharacterStat(after, "atk")).toBe(2150);
    });

    it("changing ATK% changes total ATK but not base ATK", () => {
      const before = makeState({ atkPercent: 0.5 });
      const after = makeState({ atkPercent: 1.5 });

      expect(readCharacterStat(before, "baseAtk")).toBe(900);
      expect(readCharacterStat(after, "baseAtk")).toBe(900);

      expect(readCharacterStat(before, "atk")).toBe(1650);
      expect(readCharacterStat(after, "atk")).toBe(2550);
    });

    it("derives total HP from base HP, HP%, and flat HP", () => {
      const state = makeState({ hpPercent: 0.2, flatHp: 500 });

      // 10000 * (1 + 0.2) + 500
      expect(readCharacterStat(state, "hp")).toBe(12500);
    });

    it("derives total DEF from base DEF, DEF%, and flat DEF", () => {
      const state = makeState({ defPercent: 0.25, flatDef: 200 });

      // 700 * (1 + 0.25) + 200
      expect(readCharacterStat(state, "def")).toBe(1075);
    });

    it.each([
      ["em", 80],
      ["critRate", 0.2],
      ["critDamage", 1.4],
      ["energyRecharge", 1.2],
      ["healingBonus", 0.15],
      ["baseHp", 9999],
      ["baseDef", 555],
    ] as const)("reads %s directly from properties", (stat, value) => {
      const state = makeState({ [stat]: value });

      expect(readCharacterStat(state, stat)).toBe(value);
    });
  });

  describe("getElementDamageBonusProperty", () => {
    it.each(DAMAGE_ELEMENTS)("maps %s to its damage bonus property", (element) => {
      expect(getElementDamageBonusProperty(element)).toBe(`${element}DamageBonus`);
    });
  });
}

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

  function makeStandardEvaluation(
    element: DamageElement,
    category: AttackCategory,
  ): EvaluationContext {
    const attacker = makeCharacter("attacker");

    const definition: AttackDefinition = {
      id: "test-standard",
      name: "Test Standard",
      element,
      category,
      damageFormula: { type: "standard" },
      baseDamageScalings: [],
    };
    const owner = { ...attacker, activeEffects: [] };

    return {
      party: [owner],
      instance: {
        type: "attack",
        owner,
        definition,
        element,
        inputs: {},
      },
      enemy: { level: 90, resistances: { [element]: 0 } },
    };
  }

  function makeDirectSpecialEvaluation(element: DamageElement): EvaluationContext {
    const attacker = makeCharacter("attacker");

    const definition: AttackDefinition = {
      id: "test-special",
      name: "Test Special",
      element,
      category: "skill",
      damageFormula: { type: "direct-special", reaction: "lunar-charged" },
      baseDamageScalings: [],
    };
    const owner = { ...attacker, activeEffects: [] };

    return {
      party: [owner],
      instance: {
        type: "attack",
        owner,
        definition,
        element,
        inputs: {},
      },
      enemy: { level: 90, resistances: { [element]: 0 } },
    };
  }

  function makeTransformativeEvaluation(element: DamageElement): EvaluationContext {
    const attacker = makeCharacter("attacker");

    return {
      party: [{ ...attacker, activeEffects: [] }],
      instance: {
        type: "transformative-reaction",
        reaction: "hyperbloom",
        element,
        owner: { ...attacker, activeEffects: [] },
      },
      enemy: { level: 90, resistances: { [element]: 0 } },
    };
  }

  function damageBonusContribution(value: number): ResolvedContribution {
    return {
      target: "damageBonus",
      value,
    };
  }

  describe("elemental damage bonus property", () => {
    it("physical DMG bonus affects physical standard damage only", () => {
      const attacker = makeCharacter("attacker");
      attacker.properties.physicalDamageBonus = 0.3;

      const physical = makeStandardEvaluation("physical", "charged");
      physical.party[0].properties = attacker.properties;
      expect(buildStandardDamageInputs(physical, []).damageBonus).toBeCloseTo(0.3);

      const pyro = makeStandardEvaluation("pyro", "charged");
      pyro.party[0].properties = attacker.properties;
      expect(buildStandardDamageInputs(pyro, []).damageBonus).toBeCloseTo(0);
    });

    it("sums inherent pyro DMG bonus with a damage bonus contribution", () => {
      const attacker = makeCharacter("attacker");
      attacker.properties.pyroDamageBonus = 0.4;

      const pyro = makeStandardEvaluation("pyro", "normal");
      pyro.party[0].properties = attacker.properties;

      const result = buildStandardDamageInputs(pyro, [damageBonusContribution(0.2)]);

      expect(result.damageBonus).toBeCloseTo(0.6);
    });

    it("ignores elemental DMG bonus for direct-special damage", () => {
      const withBonus = makeDirectSpecialEvaluation("pyro");
      withBonus.party[0].properties.pyroDamageBonus = 0.5;

      const without = makeDirectSpecialEvaluation("pyro");

      expect(buildDirectSpecialReactionDamageInputs(withBonus, [])).toEqual(
        buildDirectSpecialReactionDamageInputs(without, []),
      );
    });

    it("ignores elemental DMG bonus for transformative damage", () => {
      const withBonus = makeTransformativeEvaluation("dendro");
      withBonus.party[0].properties.dendroDamageBonus = 0.5;

      const without = makeTransformativeEvaluation("dendro");

      expect(buildTransformativeReactionDamageInputs(withBonus, [])).toEqual(
        buildTransformativeReactionDamageInputs(without, []),
      );
    });
  });
}
