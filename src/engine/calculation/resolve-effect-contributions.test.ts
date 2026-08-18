import { describe, expect, it } from "vitest";

import { makeCharacter } from "@/engine/testing/make-character";
import type {
  ActiveEffect,
  AttackDefinition,
  CharacterState,
  Contribution,
  EffectInputState,
  EffectRecipientScope,
  EvaluationContext,
} from "@/engine/types/core";

import { resolveEffectContributions } from "./resolve-effect-contributions";

const pyroBurst: AttackDefinition = {
  id: "test-burst",
  name: "Test Burst",
  element: "pyro",
  category: "burst",
  damageFormula: {
    type: "standard",
  },
  motionValues: [],
};

function makeEvaluation(attacker: CharacterState = makeCharacter("attacker")): EvaluationContext {
  return {
    attacker,
    damage: {
      type: "attack",
      definition: pyroBurst,
    },
    enemy: {
      resistanceReduction: {},
      defenseReduction: 0,
    },
    activeEffects: [],
  };
}

function makeEffect(
  ownerId: string,
  contributions: readonly Contribution[],
  options: {
    recipientScope?: EffectRecipientScope;
    inputs?: EffectInputState;
  } = {},
): ActiveEffect {
  return {
    definition: {
      id: "test-effect",
      name: "Test Effect",
      recipientScope: options.recipientScope ?? "all-party-members",
      contributions,
    },

    ownerId,
    inputs: options.inputs ?? {},
  };
}

describe("resolveEffectContributions", () => {
  it("resolves matching contributions from an effect", () => {
    const character = makeCharacter("character");

    const effect = makeEffect(character.id, [
      {
        label: "DMG Bonus",
        target: {
          type: "damage-bonus",
        },
        value: {
          type: "constant",
          value: 0.2,
        },
      },

      {
        label: "ATK Bonus",
        target: {
          type: "stat",
          stat: "flatAtk",
        },
        value: {
          type: "constant",
          value: 100,
        },
      },
    ]);

    const result = resolveEffectContributions(effect, {
      evaluation: makeEvaluation(character),
      effectOwner: character,
      recipient: character,
    });

    expect(result).toEqual([
      {
        target: {
          type: "damage-bonus",
        },
        value: 0.2,
        source: {
          type: "effect",
          effectId: "test-effect",
          ownerId: "character",
        },
        label: "DMG Bonus",
      },

      {
        target: {
          type: "stat",
          stat: "flatAtk",
        },
        value: 100,
        source: {
          type: "effect",
          effectId: "test-effect",
          ownerId: "character",
        },
        label: "ATK Bonus",
      },
    ]);
  });

  it("omits contributions whose condition does not match", () => {
    const character = makeCharacter("character");

    const effect = makeEffect(
      character.id,
      [
        {
          target: {
            type: "damage-bonus",
          },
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

    const result = resolveEffectContributions(effect, {
      evaluation: makeEvaluation(character),
      effectOwner: character,
      recipient: character,
    });

    expect(result).toEqual([]);
  });

  it("omits contributions whose applicability does not match", () => {
    const character = makeCharacter("character");

    const effect = makeEffect(character.id, [
      {
        target: {
          type: "damage-bonus",
        },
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

    const result = resolveEffectContributions(effect, {
      evaluation: makeEvaluation(character),
      effectOwner: character,
      recipient: character,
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

    const effect = makeEffect(bennett.id, [
      {
        target: {
          type: "stat",
          stat: "flatAtk",
        },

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

    const result = resolveEffectContributions(effect, {
      evaluation: makeEvaluation(xiangling),
      effectOwner: bennett,
      recipient: xiangling,
    });

    expect(result[0]?.value).toBe(720);
  });

  it("returns no contributions when the effect does not apply to the recipient", () => {
    const owner = makeCharacter("owner");
    const recipient = makeCharacter("recipient");

    const effect = makeEffect(
      owner.id,
      [
        {
          target: {
            type: "damage-bonus",
          },
          value: {
            type: "constant",
            value: 0.2,
          },
        },
        {
          target: {
            type: "stat",
            stat: "flatAtk",
          },
          value: {
            type: "constant",
            value: 100,
          },
        },
      ],
      {
        recipientScope: "source",
      },
    );

    const result = resolveEffectContributions(effect, {
      evaluation: makeEvaluation(recipient),
      effectOwner: owner,
      recipient,
    });

    expect(result).toEqual([]);
  });

  it("resolves an other-party-members effect for another character", () => {
    const owner = makeCharacter("owner");
    const recipient = makeCharacter("recipient");

    const effect = makeEffect(
      owner.id,
      [
        {
          target: {
            type: "damage-bonus",
          },
          value: {
            type: "constant",
            value: 0.2,
          },
        },
      ],
      {
        recipientScope: "other-party-members",
      },
    );

    const result = resolveEffectContributions(effect, {
      evaluation: makeEvaluation(recipient),
      effectOwner: owner,
      recipient,
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.value).toBe(0.2);
  });

  it("throws when the supplied effect owner does not match the active effect", () => {
    const actualOwner = makeCharacter("actual-owner");
    const wrongOwner = makeCharacter("wrong-owner");

    const effect = makeEffect(actualOwner.id, []);

    expect(() =>
      resolveEffectContributions(effect, {
        evaluation: makeEvaluation(actualOwner),
        effectOwner: wrongOwner,
        recipient: actualOwner,
      }),
    ).toThrow("Effect owner mismatch: expected actual-owner, received wrong-owner");
  });
});
