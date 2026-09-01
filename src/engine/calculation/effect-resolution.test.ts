import { describe, expect, it } from "vitest";
import { makeCharacter } from "@/engine/testing/make-character";
import type {
  Effect,
  AttackDefinition,
  CharacterState,
  Contribution,
  InputState,
  EvaluationContext,
  CharacterBuild,
  ResolvedEffect,
  StatResolutionContext,
} from "@/engine/types/core";
import { resolveEffectContributions as resolveEffectContributionsExplicit } from "./resolve-effect-contributions";
import { createStatResolver } from "./stat-resolver";
import { matchesCondition } from "./matches-condition";
import { findEffectProvider } from "./util/effect-resolution-helpers";

{
  function resolveEffectContributions(
    effect: Effect,
    context: {
      evaluation: EvaluationContext;
      effectOwner?: CharacterState;
      recipient: CharacterState;
    },
  ) {
    const statResolver = createStatResolver(context.evaluation, context.recipient);
    return resolveEffectContributionsExplicit(effect, {
      instance: context.evaluation.instance,
      effectOwner: context.effectOwner,
      recipient: context.recipient,
      statResolver,
    });
  }

  const pyroBurst: AttackDefinition = {
    id: "test-burst",
    name: "Test Burst",
    element: "pyro",
    category: "burst",
    damageFormula: {
      type: "standard",
    },
    baseDamageScalings: [],
  };

  function makeEvaluation(attacker: CharacterBuild = makeCharacter("attacker")): EvaluationContext {
    return {
      party: [{ ...attacker, activeEffects: [] }],
      instance: {
        type: "attack",
        definition: pyroBurst,
        element: "pyro",
        inputs: {},
        owner: { ...attacker, activeEffects: [] },
      },
      enemy: {
        level: 90,
        resistances: {},
      },
    };
  }

  function makeEffect(
    contributions: readonly Contribution[],
    options: {
      inputs?: InputState;
    } = {},
  ): Effect {
    return {
      definition: {
        id: "test-effect",
        name: "Test Effect",
        application: "selected",
        contributions,
      },

      inputs: options.inputs ?? {},
    };
  }

  describe("resolveEffectContributions", () => {
    it("resolves matching contributions from an effect", () => {
      const character = makeCharacter("character");

      const effect = makeEffect([
        {
          label: "DMG Bonus",
          target: "damageBonus",
          value: {
            type: "constant",
            value: 0.2,
          },
        },

        {
          label: "ATK Bonus",
          target: "flatAtk",
          value: {
            type: "constant",
            value: 100,
          },
        },
      ]);

      const evaluation = makeEvaluation(character);
      const result = resolveEffectContributions(effect, {
        evaluation,
        effectOwner: evaluation.party[0],
        recipient: evaluation.party[0],
      });

      expect(result).toEqual([
        {
          target: "damageBonus",
          value: 0.2,
          label: "DMG Bonus",
        },
      ]);
    });

    it("omits contributions whose condition does not match", () => {
      const character = makeCharacter("character");

      const effect = makeEffect(
        [
          {
            target: "damageBonus",
            value: {
              type: "constant",
              value: 0.2,
            },
            condition: {
              type: "input-toggle",
              key: "enabled",
            },
          },
        ],
        {
          inputs: {
            enabled: false,
          },
        },
      );

      const evaluation = makeEvaluation(character);
      const result = resolveEffectContributions(effect, {
        evaluation,
        effectOwner: evaluation.party[0],
        recipient: evaluation.party[0],
      });

      expect(result).toEqual([]);
    });

    it("omits contributions whose applicability does not match", () => {
      const character = makeCharacter("character");

      const effect = makeEffect([
        {
          target: "damageBonus",
          value: {
            type: "constant",
            value: 0.2,
          },
          appliesTo: {
            attack: {
              categories: ["skill"],
            },
          },
        },
      ]);

      const evaluation = makeEvaluation(character);
      const result = resolveEffectContributions(effect, {
        evaluation,
        effectOwner: evaluation.party[0],
        recipient: evaluation.party[0],
      });

      expect(result).toEqual([]);
    });

    it("resolves values using the effect owner's stats", () => {
      const bennett = makeCharacter("bennett", {
        baseAtk: 800,
      });

      const xiangling = makeCharacter("xiangling", {
        baseAtk: 500,
      });

      const effect = makeEffect([
        {
          target: "damageBonus",
          value: {
            type: "product",

            factors: [
              {
                type: "stat",
                subject: "effect-owner",
                stat: "baseAtk",
              },
              {
                type: "constant",
                value: 0.9,
              },
            ],
          },
        },
      ]);

      const evaluation = makeEvaluation(xiangling);
      evaluation.party = [
        { ...bennett, activeEffects: [] },
        { ...xiangling, activeEffects: [] },
      ];

      const result = resolveEffectContributions(effect, {
        evaluation,
        effectOwner: evaluation.party[0],
        recipient: evaluation.party[1],
      });

      expect(result[0]?.value).toBe(720);
    });
  });
}

{
  describe("matchesCondition", () => {
    it("matches when there is no condition", () => {
      expect(matchesCondition(undefined, {})).toBe(true);
    });

    it("matches when a toggle input is enabled", () => {
      expect(
        matchesCondition(
          {
            type: "input-toggle",
            key: "enabled",
          },
          {
            enabled: true,
          },
        ),
      ).toBe(true);
    });

    it("rejects when a toggle input is disabled", () => {
      expect(
        matchesCondition(
          {
            type: "input-toggle",
            key: "enabled",
          },
          {
            enabled: false,
          },
        ),
      ).toBe(false);
    });

    it("throws when a toggle input is missing", () => {
      expect(() =>
        matchesCondition(
          {
            type: "input-toggle",
            key: "enabled",
          },
          {},
        ),
      ).toThrow("Boolean input not found: enabled");
    });

    it("matches a numeric input comparison", () => {
      expect(
        matchesCondition(
          {
            type: "input-comparison",
            key: "stacks",
            operator: ">=",
            value: 2,
          },
          {
            stacks: 3,
          },
        ),
      ).toBe(true);
    });

    it("rejects a numeric input comparison that does not match", () => {
      expect(
        matchesCondition(
          {
            type: "input-comparison",
            key: "stacks",
            operator: ">=",
            value: 2,
          },
          {
            stacks: 1,
          },
        ),
      ).toBe(false);
    });

    it("matches equality", () => {
      expect(
        matchesCondition(
          {
            type: "input-comparison",
            key: "stacks",
            operator: "==",
            value: 2,
          },
          {
            stacks: 2,
          },
        ),
      ).toBe(true);
    });

    it("throws for a missing numeric input", () => {
      expect(() =>
        matchesCondition(
          {
            type: "input-comparison",
            key: "stacks",
            operator: ">",
            value: 0,
          },
          {},
        ),
      ).toThrow("Numeric input not found: stacks");
    });

    it("throws for a boolean input used by a numeric comparison", () => {
      expect(() =>
        matchesCondition(
          {
            type: "input-comparison",
            key: "stacks",
            operator: ">",
            value: 0,
          },
          {
            stacks: true,
          },
        ),
      ).toThrow("Numeric input not found: stacks");
    });

    it("throws for a numeric input used by a toggle", () => {
      expect(() =>
        matchesCondition({ type: "input-toggle", key: "enabled" }, { enabled: 1 }),
      ).toThrow("Boolean input not found: enabled");
    });
  });
}

{
  function effect(providerId?: string): ResolvedEffect {
    return {
      definition: {
        id: "test-effect",
        name: "Test Effect",
        application: "selected",
      },
      inputs: {},
      providerId,
    };
  }

  describe("findEffectProvider", () => {
    const provider = { ...makeCharacter("provider"), activeEffects: [] };
    const context: StatResolutionContext = { party: [provider] };

    it("returns undefined when the effect has no provider ID", () => {
      expect(findEffectProvider(context, effect())).toBeUndefined();
    });

    it("returns the matching party member", () => {
      expect(findEffectProvider(context, effect(provider.id))).toBe(provider);
    });

    it("throws when the provider ID is not in the party", () => {
      expect(() => findEffectProvider(context, effect("unknown"))).toThrow(
        'Effect provider "unknown" was not found in calculation state',
      );
    });
  });
}
