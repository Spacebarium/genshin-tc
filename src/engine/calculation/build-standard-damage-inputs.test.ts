import { describe, expect, it } from "vitest";

import type {
  AttackDefinition,
  EvaluationContext,
  ResolvedContribution,
} from "@/engine/types/core";

import { buildStandardDamageInputs } from "./build-standard-damage-inputs";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";

import { makeCharacter } from "@/engine/testing/make-character";

function makeAttack(overrides: Partial<AttackDefinition> = {}): AttackDefinition {
  return {
    id: "test-attack",
    name: "Test Attack",
    element: "physical",
    category: "normal",

    damageFormula: {
      type: "standard",
    },

    motionValues: [
      {
        stat: "atk",
        multipliers: [-1, 1],
      },
    ],

    ...overrides,
  };
}

function makeEvaluation(
  attack: AttackDefinition,
  options: {
    element?: EvaluationContext["damage"] extends infer T
      ? T extends { type: "attack"; element: infer E }
        ? E
        : never
      : never;
    reaction?: "vaporize" | "melt" | "aggravate" | "spread";
  } = {},
): EvaluationContext {
  const attacker = makeCharacter("attacker", {
    baseAtk: 1000,
    critRate: 0.5,
    critDamage: 1,
  });

  return {
    attacker,

    damage: {
      type: "attack",
      definition: attack,
      element: options.element ?? attack.element,
      reaction: options.reaction,
      inputs: {},
    },

    enemy: {
      level: 90,
      resistances: {
        physical: 0.1,
        pyro: 0.1,
        hydro: 0.1,
        electro: 0.1,
        cryo: 0.1,
        anemo: 0.1,
        geo: 0.1,
        dendro: 0.1,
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

describe("buildStandardDamageInputs", () => {
  it("builds inputs for a plain standard attack", () => {
    const attack = makeAttack();
    const evaluation = makeEvaluation(attack);
    const result = buildStandardDamageInputs(evaluation, []);

    expect(result).toEqual({
      motionValueBaseDamage: 1000,
      baseDamageMultiplier: 1,
      additiveBaseDamage: 0,
      damageBonus: 0,

      critRate: 0.5,
      critDamage: 1,

      defenseMultiplier: 0.5,
      resistanceMultiplier: 0.9,

      amplifyingMultiplier: 1,
    });
  });

  it("sums multiple motion value tables", () => {
    const attack = makeAttack({
      motionValues: [
        {
          stat: "atk",
          multipliers: [-1, 0.5],
        },
        {
          stat: "atk",
          multipliers: [-1, 0.75],
        },
      ],
    });

    const evaluation = makeEvaluation(attack);
    const result = buildStandardDamageInputs(evaluation, []);

    expect(result.motionValueBaseDamage).toBe(1250);
  });

  it("uses the motion value's scaling stat", () => {
    const attack = makeAttack({
      motionValues: [
        {
          stat: "hp",
          multipliers: [-1, 0.1],
        },
      ],
    });

    const evaluation = makeEvaluation(attack);
    evaluation.attacker.calculation.stats.baseHp = 20_000;
    const result = buildStandardDamageInputs(evaluation, []);

    expect(result.motionValueBaseDamage).toBe(2000);
  });

  it("uses the runtime attack element for materialized damage bonus", () => {
    const attack = makeAttack({
      element: "physical",
    });
    const evaluation = makeEvaluation(attack, {
      element: "pyro",
    });

    evaluation.attacker.calculation.damageBonusesByElement.pyro = 0.466;
    evaluation.attacker.calculation.damageBonusesByElement.physical = 0.25;
    const result = buildStandardDamageInputs(evaluation, []);

    expect(result.damageBonus).toBeCloseTo(0.466);
  });

  it("does not use damage bonus for the attack definition's original element after infusion", () => {
    const attack = makeAttack({
      element: "physical",
    });
    const evaluation = makeEvaluation(attack, {
      element: "pyro",
    });

    evaluation.attacker.calculation.damageBonusesByElement.physical = 0.5;
    const result = buildStandardDamageInputs(evaluation, []);

    expect(result.damageBonus).toBe(0);
  });

  it("adds contextual damage bonus to materialized elemental damage bonus", () => {
    const attack = makeAttack({
      element: "hydro",
    });

    const evaluation = makeEvaluation(attack);
    evaluation.attacker.calculation.damageBonusesByElement.hydro = 0.466;

    const contributions = [
      contribution(
        {
          type: "damage-bonus",
        },
        0.2,
      ),
    ];

    const result = buildStandardDamageInputs(evaluation, contributions);

    expect(result.damageBonus).toBeCloseTo(0.666);
  });

  it("resolves an intrinsic base damage multiplier", () => {
    const attack = makeAttack({
      formulaModifiers: {
        baseDamageMultiplier: {
          type: "constant",
          value: 1.6,
        },
      },
    });

    const evaluation = makeEvaluation(attack);
    const result = buildStandardDamageInputs(evaluation, []);

    expect(result.baseDamageMultiplier).toBe(1.6);
  });

  it("resolves an attack input used by an intrinsic base damage multiplier", () => {
    const attack = makeAttack({
      formulaModifiers: {
        baseDamageMultiplier: {
          type: "input-lookup",
          key: "hits",
          values: {
            1: {
              type: "constant",
              value: 1,
            },
            2: {
              type: "constant",
              value: 1.2,
            },
            3: {
              type: "constant",
              value: 1.5,
            },
          },
        },
      },
    });

    const evaluation = makeEvaluation(attack);

    if (evaluation.damage.type !== "attack") {
      throw new Error("Expected attack context");
    }

    evaluation.damage.inputs = {
      hits: 3,
    };

    const result = buildStandardDamageInputs(evaluation, []);

    expect(result.baseDamageMultiplier).toBe(1.5);
  });

  it("resolves a contextual base damage multiplier contribution", () => {
    const attack = makeAttack();
    const evaluation = makeEvaluation(attack);

    const contributions = [
      contribution(
        {
          type: "base-damage-multiplier",
        },
        1.5,
      ),
    ];

    const result = buildStandardDamageInputs(evaluation, contributions);

    expect(result.baseDamageMultiplier).toBe(1.5);
  });

  it("sums intrinsic and contextual additive base damage", () => {
    const attack = makeAttack({
      formulaModifiers: {
        additiveBaseDamage: {
          type: "constant",
          value: 300,
        },
      },
    });

    const evaluation = makeEvaluation(attack);

    const contributions = [
      contribution(
        {
          type: "additive-base-damage",
        },
        500,
      ),
      contribution(
        {
          type: "additive-base-damage",
        },
        200,
      ),
    ];

    const result = buildStandardDamageInputs(evaluation, contributions);

    expect(result.additiveBaseDamage).toBe(1000);
  });

  it("uses the runtime element when resolving enemy resistance", () => {
    const attack = makeAttack({
      element: "physical",
    });

    const evaluation = makeEvaluation(attack, {
      element: "pyro",
    });

    evaluation.enemy.resistances.physical = 0.5;
    evaluation.enemy.resistances.pyro = 0.1;

    const result = buildStandardDamageInputs(evaluation, []);

    expect(result.resistanceMultiplier).toBeCloseTo(0.9);
  });

  it("applies resistance reduction", () => {
    const attack = makeAttack({
      element: "electro",
    });

    const evaluation = makeEvaluation(attack);

    const contributions = [
      contribution(
        {
          type: "resistance-reduction",
        },
        0.4,
      ),
    ];

    const result = buildStandardDamageInputs(evaluation, contributions);

    // Base Electro RES 10% - 40% shred = -30%.
    // Negative RES multiplier = 1 - (-0.30 / 2) = 1.15.
    expect(result.resistanceMultiplier).toBeCloseTo(1.15);
  });

  it("applies defense reduction", () => {
    const attack = makeAttack();
    const evaluation = makeEvaluation(attack);

    const contributions = [
      contribution(
        {
          type: "defense-reduction",
        },
        0.3,
      ),
    ];

    const result = buildStandardDamageInputs(evaluation, contributions);

    const attackerTerm = 90 + 100;
    const enemyTerm = (90 + 100) * (1 - 0.3);

    const expected = attackerTerm / (attackerTerm + enemyTerm);

    expect(result.defenseMultiplier).toBeCloseTo(expected);
  });

  it("applies defense ignore separately from defense reduction", () => {
    const attack = makeAttack();
    const evaluation = makeEvaluation(attack);

    const contributions = [
      contribution(
        {
          type: "defense-reduction",
        },
        0.2,
      ),
      contribution(
        {
          type: "defense-ignore",
        },
        0.4,
      ),
    ];

    const result = buildStandardDamageInputs(evaluation, contributions);

    const attackerTerm = 90 + 100;
    const enemyTerm = (90 + 100) * (1 - 0.2) * (1 - 0.4);
    const expected = attackerTerm / (attackerTerm + enemyTerm);

    expect(result.defenseMultiplier).toBeCloseTo(expected);
  });

  describe("amplifying reactions", () => {
    it("uses the forward Vaporize multiplier for Hydro-triggered Vaporize", () => {
      const attack = makeAttack({
        element: "hydro",
      });
      const evaluation = makeEvaluation(attack, {
        reaction: "vaporize",
      });

      const result = buildStandardDamageInputs(evaluation, []);

      expect(result.amplifyingMultiplier).toBe(2);
    });

    it("uses the reverse Vaporize multiplier for Pyro-triggered Vaporize", () => {
      const attack = makeAttack({
        element: "pyro",
      });
      const evaluation = makeEvaluation(attack, {
        reaction: "vaporize",
      });

      const result = buildStandardDamageInputs(evaluation, []);

      expect(result.amplifyingMultiplier).toBe(1.5);
    });

    it("uses the forward Melt multiplier for Pyro-triggered Melt", () => {
      const attack = makeAttack({
        element: "pyro",
      });
      const evaluation = makeEvaluation(attack, {
        reaction: "melt",
      });

      const result = buildStandardDamageInputs(evaluation, []);

      expect(result.amplifyingMultiplier).toBe(2);
    });

    it("uses the reverse Melt multiplier for Cryo-triggered Melt", () => {
      const attack = makeAttack({
        element: "cryo",
      });
      const evaluation = makeEvaluation(attack, {
        reaction: "melt",
      });

      const result = buildStandardDamageInputs(evaluation, []);

      expect(result.amplifyingMultiplier).toBe(1.5);
    });

    it("includes Reaction Bonus in an amplifying reaction", () => {
      const attack = makeAttack({
        element: "hydro",
      });
      const evaluation = makeEvaluation(attack, {
        reaction: "vaporize",
      });

      const contributions = [
        contribution(
          {
            type: "reaction-bonus",
          },
          0.25,
        ),
      ];

      const result = buildStandardDamageInputs(evaluation, contributions);

      // EM = 0, so:
      // 2 × (1 + 0 + 0.25)
      expect(result.amplifyingMultiplier).toBe(2.5);
    });
  });

  describe("catalyze reactions", () => {
    it("adds Aggravate damage to additive base damage", () => {
      const attack = makeAttack({
        element: "electro",
      });
      const evaluation = makeEvaluation(attack, {
        reaction: "aggravate",
      });

      const result = buildStandardDamageInputs(evaluation, []);
      const levelMultiplier = getReactionLevelMultiplier(evaluation.attacker.level);

      expect(result.additiveBaseDamage).toBeCloseTo(1.15 * levelMultiplier);
      expect(result.amplifyingMultiplier).toBe(1);
    });

    it("adds Spread damage to additive base damage", () => {
      const attack = makeAttack({
        element: "dendro",
      });
      const evaluation = makeEvaluation(attack, {
        reaction: "spread",
      });

      const result = buildStandardDamageInputs(evaluation, []);
      const levelMultiplier = getReactionLevelMultiplier(evaluation.attacker.level);

      expect(result.additiveBaseDamage).toBeCloseTo(1.25 * levelMultiplier);
      expect(result.amplifyingMultiplier).toBe(1);
    });

    it("includes Reaction Bonus in Catalyze additive base damage", () => {
      const attack = makeAttack({
        element: "electro",
      });
      const evaluation = makeEvaluation(attack, {
        reaction: "aggravate",
      });
      const contributions = [
        contribution(
          {
            type: "reaction-bonus",
          },
          0.2,
        ),
      ];

      const result = buildStandardDamageInputs(evaluation, contributions);
      const levelMultiplier = getReactionLevelMultiplier(evaluation.attacker.level);

      expect(result.additiveBaseDamage).toBeCloseTo(1.15 * levelMultiplier * 1.2);
    });

    it("does not use an amplifying multiplier for Aggravate", () => {
      const attack = makeAttack({
        element: "electro",
      });
      const evaluation = makeEvaluation(attack, {
        reaction: "aggravate",
      });

      const result = buildStandardDamageInputs(evaluation, []);

      expect(result.amplifyingMultiplier).toBe(1);
    });
  });

  it("rejects a direct special-reaction attack", () => {
    const attack = makeAttack({
      damageFormula: {
        type: "direct-special",
        reaction: "lunar-bloom",
      },
    });

    const evaluation = makeEvaluation(attack);

    expect(() => buildStandardDamageInputs(evaluation, [])).toThrow(
      /does not use the standard damage formula/i,
    );
  });

  it("rejects a non-attack damage context", () => {
    const attacker = makeCharacter("attacker");

    const evaluation: EvaluationContext = {
      attacker,

      damage: {
        type: "transformative-reaction",
        reaction: "bloom",
      },

      enemy: {
        level: 90,
        resistances: {},
      },
    };

    expect(() => buildStandardDamageInputs(evaluation, [])).toThrow(/attack damage context/i);
  });
});
