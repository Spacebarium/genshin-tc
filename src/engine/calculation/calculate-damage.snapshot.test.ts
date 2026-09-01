import { describe, expect, it } from "vitest";

import { makeCharacter } from "@/engine/testing/make-character";
import type {
  Effect,
  ResolvedEffect,
  AttackDefinition,
  AttackEvaluationContext,
  CharacterState,
} from "@/engine/types/core";

import { calculateAttackDamage } from "./calculate-damage";
import { getReactionLevelMultiplier } from "./get-reaction-level-multiplier";
import { createStatResolver } from "./stat-resolver";

const standardAttack: AttackDefinition = {
  id: "snapshot-test-pyronado",
  name: "Snapshot Test Pyronado",
  element: "pyro",
  category: "burst",
  damageFormula: { type: "standard" },
  baseDamageScalings: [{ stat: "atk", multiplier: { type: "constant", value: 1 } }],
};

const directSpecialAttack: AttackDefinition = {
  ...standardAttack,
  id: "snapshot-test-lunar-charged",
  name: "Snapshot Test Lunar-Charged",
  element: "electro",
  damageFormula: { type: "direct-special", reaction: "lunar-charged" },
};

function character(
  id: string,
  properties: Parameters<typeof makeCharacter>[1] = {},
  activeEffects: readonly ResolvedEffect[] = [],
): CharacterState {
  return { ...makeCharacter(id, properties), activeEffects };
}

function withEffect(
  recipient: CharacterState,
  effect: Effect,
  provider: CharacterState,
): CharacterState {
  return { ...recipient, activeEffects: [{ ...effect, providerId: provider.id }] };
}

function evaluation(
  owner: CharacterState,
  options: {
    party?: readonly CharacterState[];
    attack?: AttackDefinition;
    reaction?: AttackEvaluationContext["instance"]["reaction"];
    enemyLevel?: number;
    resistance?: number;
  } = {},
): AttackEvaluationContext {
  const attack = options.attack ?? standardAttack;
  return {
    party: options.party ?? [owner],
    instance: {
      type: "attack",
      owner,
      definition: attack,
      reaction: options.reaction,
      element: attack.element,
      inputs: {},
    },
    enemy: {
      level: options.enemyLevel ?? 90,
      resistances: { [attack.element]: options.resistance ?? 0 },
    },
  };
}

function bennettEffect(multiplier = 1): Effect {
  return {
    definition: {
      id: "bennett-inspiration-field",
      name: "Bennett Inspiration Field",
      application: "party",
      contributions: [
        {
          target: "flatAtk",
          value: {
            type: "product",
            factors: [
              { type: "stat", subject: "effect-owner", stat: "baseAtk" },
              { type: "constant", value: multiplier },
            ],
          },
        },
      ],
    },
    inputs: {},
  };
}

function quillEffect(multiplier = 1): Effect {
  return {
    definition: {
      id: "shenhe-icy-quill",
      name: "Shenhe Icy Quill",
      application: "party",
      contributions: [
        {
          target: "additiveBaseDamage",
          appliesTo: { elements: ["pyro"] },
          value: {
            type: "product",
            factors: [
              { type: "stat", subject: "effect-owner", stat: "atk" },
              { type: "constant", value: multiplier },
            ],
          },
        },
      ],
    },
    inputs: {},
  };
}

function capturedResolver(capture: AttackEvaluationContext, currentOwner: CharacterState) {
  return createStatResolver(capture, currentOwner);
}

describe("calculateAttackDamage snapshots", () => {
  describe("game mechanics", () => {
    it("uses the captured scaling stat for a snapshotting attack", () => {
      const captured = evaluation(character("xiangling", { baseAtk: 2000 }));
      const current = evaluation(character("xiangling", { baseAtk: 1000 }));

      const result = calculateAttackDamage(
        current,
        capturedResolver(captured, current.instance.owner),
      );

      expect(result.nonCritHit).toBeCloseTo(1000); // 2000 ATK * 0.5 DEF
    });

    it("retains Bennett ATK that was active at Pyronado capture", () => {
      const capturedBennett = character("bennett", { baseAtk: 1000 });
      const capturedXiangling = withEffect(
        character("xiangling", { baseAtk: 1000 }),
        bennettEffect(),
        capturedBennett,
      );
      const captured = evaluation(capturedXiangling, {
        party: [capturedXiangling, capturedBennett],
      });
      const currentXiangling = character("xiangling", { baseAtk: 1000 });
      const current = evaluation(currentXiangling);

      const result = calculateAttackDamage(current, capturedResolver(captured, currentXiangling));

      expect(result.nonCritHit).toBeCloseTo(1000); // (1000 + 1000 Bennett) * 0.5
    });

    it("does not retroactively gain Bennett ATK after Pyronado capture", () => {
      const captured = evaluation(character("xiangling", { baseAtk: 1000 }));
      const currentBennett = character("bennett", { baseAtk: 2000 });
      const currentXiangling = withEffect(
        character("xiangling", { baseAtk: 1000 }),
        bennettEffect(),
        currentBennett,
      );
      const current = evaluation(currentXiangling, { party: [currentXiangling, currentBennett] });

      const result = calculateAttackDamage(current, capturedResolver(captured, currentXiangling));

      expect(result.nonCritHit).toBeCloseTo(500);
    });

    it("uses captured CRIT Rate and CRIT DMG", () => {
      const captured = evaluation(
        character("xiangling", { baseAtk: 1000, critRate: 1, critDamage: 1 }),
      );
      const current = evaluation(
        character("xiangling", { baseAtk: 1000, critRate: 0, critDamage: 0 }),
      );

      const result = calculateAttackDamage(
        current,
        capturedResolver(captured, current.instance.owner),
      );

      expect(result.nonCritHit).toBeCloseTo(500);
      expect(result.critHit).toBeCloseTo(1000);
      expect(result.averageHit).toBeCloseTo(1000);
    });

    it("uses captured attack-owned elemental DMG Bonus", () => {
      const captured = evaluation(character("xiangling", { baseAtk: 1000, pyroDamageBonus: 1 }));
      const current = evaluation(character("xiangling", { baseAtk: 1000 }));

      const result = calculateAttackDamage(
        current,
        capturedResolver(captured, current.instance.owner),
      );

      expect(result.nonCritHit).toBeCloseTo(1000);
    });

    it.each([
      { reaction: "vaporize" as const, multiplier: 1.5 },
      { reaction: "melt" as const, multiplier: 2 },
    ])("uses captured EM for $reaction", ({ reaction, multiplier }) => {
      const captured = evaluation(character("xiangling", { baseAtk: 1000, em: 500 }));
      const current = evaluation(character("xiangling", { baseAtk: 1000 }), {
        reaction,
      });

      const result = calculateAttackDamage(
        current,
        capturedResolver(captured, current.instance.owner),
      );
      const amplifyingMultiplier = multiplier * (1 + (2.78 * 500) / 1900);

      expect(result.nonCritHit).toBeCloseTo(500 * amplifyingMultiplier);
    });

    it.each([
      { reaction: "aggravate" as const, element: "electro" as const, coefficient: 1.15 },
      { reaction: "spread" as const, element: "dendro" as const, coefficient: 1.25 },
    ])(
      "uses live EM for $reaction rather than captured EM",
      ({ reaction, element, coefficient }) => {
        const captured = evaluation(character("attacker", { baseAtk: 1000, em: 0 }));
        const current = evaluation(character("attacker", { baseAtk: 1000, em: 500 }), {
          attack: { ...standardAttack, element },
          reaction,
        });

        const result = calculateAttackDamage(
          current,
          capturedResolver(captured, current.instance.owner),
        );
        const additiveDamage =
          coefficient * getReactionLevelMultiplier(90) * (1 + (5 * 500) / 1700);

        expect(result.nonCritHit).toBeCloseTo((1000 + additiveDamage) * 0.5);
      },
    );

    it("can gain a Shenhe-style contextual additive contribution after capture", () => {
      const captured = evaluation(character("xiangling", { baseAtk: 1000 }));
      const shenhe = character("shenhe", { baseAtk: 1000 });
      const currentXiangling = withEffect(
        character("xiangling", { baseAtk: 1000 }),
        quillEffect(),
        shenhe,
      );
      const current = evaluation(currentXiangling, { party: [currentXiangling, shenhe] });

      const result = calculateAttackDamage(current, capturedResolver(captured, currentXiangling));

      expect(result.nonCritHit).toBeCloseTo(1000); // (1000 captured ATK + 1000 Quill) * 0.5
    });

    it("loses a Shenhe-style contextual contribution when it is no longer active", () => {
      const capturedShenhe = character("shenhe", { baseAtk: 3000 });
      const capturedXiangling = withEffect(
        character("xiangling", { baseAtk: 1000 }),
        quillEffect(),
        capturedShenhe,
      );
      const captured = evaluation(capturedXiangling, {
        party: [capturedXiangling, capturedShenhe],
      });
      const current = evaluation(character("xiangling", { baseAtk: 1000 }));

      const result = calculateAttackDamage(
        current,
        capturedResolver(captured, current.instance.owner),
      );

      expect(result.nonCritHit).toBeCloseTo(500);
    });

    it("reads the Shenhe-style contribution owner's current ATK", () => {
      const capturedXiangling = character("xiangling", { baseAtk: 1000 });
      const capturedShenhe = character("shenhe", { baseAtk: 1000 });
      const captured = evaluation(capturedXiangling, {
        party: [capturedXiangling, capturedShenhe],
      });
      const currentShenhe = character("shenhe", { baseAtk: 3000 });
      const currentXiangling = withEffect(
        character("xiangling", { baseAtk: 1000 }),
        quillEffect(),
        currentShenhe,
      );
      const current = evaluation(currentXiangling, {
        party: [currentXiangling, currentShenhe],
      });

      const result = calculateAttackDamage(current, capturedResolver(captured, currentXiangling));

      expect(result.nonCritHit).toBeCloseTo(2000); // (1000 captured ATK + 3000 live Quill) * 0.5
    });

    it("keeps enemy resistance and defense state live", () => {
      const captured = evaluation(character("xiangling", { baseAtk: 1000 }));
      const ownerA = character("xiangling", { baseAtk: 3000 });
      const ownerB = character("xiangling", { baseAtk: 3000 });
      const lowResistance = evaluation(ownerA, { enemyLevel: 90, resistance: 0.1 });
      const highResistance = evaluation(ownerB, { enemyLevel: 100, resistance: 0.5 });
      const resolver = capturedResolver(captured, ownerA);

      const lowResult = calculateAttackDamage(lowResistance, resolver);
      const highResult = calculateAttackDamage(highResistance, resolver);

      expect(lowResult.nonCritHit).toBeCloseTo(1000 * 0.5 * 0.9);
      expect(highResult.nonCritHit).toBeCloseTo(1000 * (190 / 390) * 0.5);
    });
  });

  describe("engine contracts", () => {
    it("defaults to live state when no capture resolver is supplied", () => {
      const current = evaluation(
        character("xiangling", { baseAtk: 3000, critRate: 0.5, critDamage: 1 }),
      );

      expect(calculateAttackDamage(current)).toEqual(
        calculateAttackDamage(current, createStatResolver(current, current.instance.owner)),
      );
      expect(calculateAttackDamage(current).nonCritHit).toBeCloseTo(1500);
    });

    it("reconciles distinct historical and current character objects by ID", () => {
      const capturedOwner = character("xiangling", { baseAtk: 2000 });
      const currentOwner = character("xiangling", { baseAtk: 5000 });
      expect(capturedOwner).not.toBe(currentOwner);

      const resolver = capturedResolver(evaluation(capturedOwner), currentOwner);

      expect(resolver.read(currentOwner, "atk")).toBe(2000);
    });

    it("resolves a captured property effect owner's stat from historical state", () => {
      const capturedBennett = character("bennett", { baseAtk: 1000 });
      const capturedXiangling = withEffect(
        character("xiangling", { baseAtk: 1000 }),
        bennettEffect(),
        capturedBennett,
      );
      const captured = evaluation(capturedXiangling, {
        party: [capturedXiangling, capturedBennett],
      });
      const currentBennett = character("bennett", { baseAtk: 4000 });
      const currentXiangling = withEffect(
        character("xiangling", { baseAtk: 1000 }),
        bennettEffect(),
        currentBennett,
      );
      const current = evaluation(currentXiangling, {
        party: [currentXiangling, currentBennett],
      });

      const resolver = capturedResolver(captured, currentXiangling);

      expect(createStatResolver(current, currentXiangling).read(currentXiangling, "atk")).toBe(
        5000,
      );
      expect(resolver.read(currentXiangling, "atk")).toBe(2000);
    });

    it("uses the supplied attack resolver for direct-special attack-owned channels", () => {
      const captured = evaluation(
        character("attacker", {
          baseAtk: 1000,
          em: 500,
          critRate: 1,
          critDamage: 1,
        }),
        { attack: directSpecialAttack },
      );
      const current = evaluation(
        character("attacker", {
          baseAtk: 3000,
          em: 0,
          critRate: 0,
          critDamage: 0,
        }),
        { attack: directSpecialAttack },
      );

      const result = calculateAttackDamage(
        current,
        capturedResolver(captured, current.instance.owner),
      );
      const specialDefense = 99999999 / (99999999 + 950);
      const expectedNonCrit = 3 * 1000 * (1 + (6 * 500) / 2500) * specialDefense;

      expect(result.nonCritHit).toBeCloseTo(expectedNonCrit);
      expect(result.critHit).toBeCloseTo(expectedNonCrit * 2);
      expect(result.averageHit).toBeCloseTo(expectedNonCrit * 2);
    });
  });
});
