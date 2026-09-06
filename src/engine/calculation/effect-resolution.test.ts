import { describe, expect, it } from "vitest";
import { eq, inputToggle, prod, stat } from "@/engine/expression";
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
        recipient: "onfield",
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
          value: 0.2,
        },

        {
          label: "ATK Bonus",
          target: "flatAtk",
          value: 100,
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

    it("gates contributions with a numeric branch", () => {
      const character = makeCharacter("character");

      const effect = makeEffect(
        [
          {
            target: "damageBonus",
            value: eq(inputToggle("enabled"), true, 0.2),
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

      expect(result).toEqual([{ target: "damageBonus", value: 0.0, label: undefined }]);
    });

    it("omits contributions whose applicability does not match", () => {
      const character = makeCharacter("character");

      const effect = makeEffect([
        {
          target: "damageBonus",
          value: 0.2,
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
          value: prod(stat("effect-owner", "baseAtk"), 0.9),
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
  function effect(providerId?: string): ResolvedEffect {
    return {
      definition: {
        id: "test-effect",
        name: "Test Effect",
        recipient: "onfield",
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
