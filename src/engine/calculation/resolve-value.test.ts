import { describe, expect, it } from "vitest";

import { resolveValue } from "@/engine/calculation/resolve-value";
import { createAttackValueContext } from "@/engine/calculation/util/attack-damage-helpers";
import { createStatResolver } from "@/engine/calculation/stat-resolver";
import { makeCharacter } from "@/engine/testing/make-character";
import type {
  CharacterState,
  CharacterSubject,
  ResolvedCharacter,
  ValueResolutionContext,
} from "@/engine/types/core";

type TestValueContext = {
  effectOwner?: ResolvedCharacter;
  damageOwner: ResolvedCharacter;
  party?: readonly ResolvedCharacter[];
  inputs: ValueResolutionContext["inputs"];
};

function makeValueContext(input: TestValueContext): ValueResolutionContext {
  const characters = [
    ...(input.party ?? []),
    input.effectOwner,
    input.damageOwner,
  ].filter(
    (character, index, all): character is ResolvedCharacter =>
      character !== undefined && all.indexOf(character) === index,
  );
  const indexOf = (character: ResolvedCharacter): number => characters.indexOf(character);
  const party = characters.map((character) => ({ ...character, activeEffects: [] }));
  const owner = party[indexOf(input.damageOwner)];
  const evaluation = {
    party,
    teamEffects: [],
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
      inputs: input.inputs,
    },
    enemy: { level: 90, resistances: {} },
  };
  const stats = createStatResolver(evaluation, owner);
  const memberOf = (character: ResolvedCharacter) => party[indexOf(character)];

  return {
    effectOwner: input.effectOwner === undefined ? undefined : memberOf(input.effectOwner),
    damageOwner: memberOf(input.damageOwner),
    party,
    inputs: input.inputs,
    stats,
  };
}

describe("resolveValue", () => {
  it("does not allow recipient as a character subject", () => {
    // @ts-expect-error recipient is internal effect-application state only.
    const subject: CharacterSubject = "recipient";

    expect(subject).toBe("recipient");
  });

  it("creates attack value contexts with the evaluation party", () => {
    const owner: CharacterState = { ...makeCharacter("owner"), activeEffects: [] };
    const support: CharacterState = { ...makeCharacter("support"), activeEffects: [] };
    const party = [owner, support] as const;
    const stats = {
      read: () => 0,
      readNonExtra: () => 0,
    };

    const context = createAttackValueContext(
      {
        type: "attack",
        owner,
        definition: {
          id: "test",
          name: "Test",
          element: "physical",
          category: "normal",
          damageFormula: { type: "standard" },
          baseDamageScalings: [],
        },
        element: "physical",
        inputs: {},
      },
      party,
      stats,
    );

    expect(context.party).toBe(party);
    expect(context.damageOwner).toBe(owner);
  });

  it("reads Base ATK from the effect owner", () => {
    const bennett = makeCharacter("bennett", { baseAtk: 900 });

    const context = makeValueContext({
      effectOwner: bennett,
      damageOwner: bennett,
      inputs: {},
    });

    const result = resolveValue(
      {
        type: "product",
        factors: [
          {
            type: "stat",
            subject: "effect-owner",
            stat: "baseAtk",
          },
          {
            type: "constant",
            value: 1.2,
          },
        ],
      },
      context,
    );

    // 900 * 1.2
    expect(result).toBe(1080);
  });

  it("reads the effect owner's stats instead of the recipient's stats", () => {
    const shenhe = makeCharacter("shenhe", {
      baseAtk: 1000,
      flatAtk: 500,
      atkPercent: 0.5,
    });

    const ayaka = makeCharacter("ayaka", {
      baseAtk: 700,
      flatAtk: 100,
      atkPercent: 0.2,
    });

    const context = makeValueContext({
      effectOwner: shenhe,
      damageOwner: ayaka,
      inputs: {},
    });

    const result = resolveValue(
      {
        type: "product",
        factors: [
          {
            type: "stat",
            subject: "effect-owner",
            stat: "atk",
          },
        ],
      },
      context,
    );

    // Shenhe: 1000 * 1.5 + 500 = 2000
    // Ayaka:   700 * 1.2 + 100 = 940
    expect(result).toBe(2000);
  });

  it("reads only the portion of a stat above its baseline", () => {
    const character = makeCharacter("test", {
      em: 300,
    });

    const context = makeValueContext({
      damageOwner: character,
      inputs: {},
    });

    const result = resolveValue(
      {
        type: "product",
        factors: [
          {
            type: "stat",
            subject: "damage-owner",
            stat: "em",
            baseline: 100,
          },
        ],
      },
      context,
    );

    expect(result).toBe(200);
  });

  it("does not return a negative value when the stat is below its baseline", () => {
    const character = makeCharacter("test", {
      em: 50,
    });

    const context = makeValueContext({
      damageOwner: character,
      inputs: {},
    });

    const result = resolveValue(
      {
        type: "product",
        factors: [
          {
            type: "stat",
            subject: "damage-owner",
            stat: "em",
            baseline: 100,
          },
        ],
      },
      context,
    );

    expect(result).toBe(0);
  });

  it("reads a value using the character's talent level", () => {
    const character = makeCharacter("test");

    character.talentLevels.skill = 3;

    const context = makeValueContext({
      damageOwner: character,
      inputs: {},
    });

    const result = resolveValue(
      {
        type: "product",
        factors: [
          {
            type: "talent",
            subject: "damage-owner",
            talent: "skill",
            values: [-1, 1.0, 1.1, 1.2, 1.3],
          },
        ],
      },
      context,
    );

    expect(result).toBe(1.2);
  });

  it("reads a value using the character's weapon refinement", () => {
    const character = makeCharacter("test");

    character.weapon.refinement = 4;

    const context = makeValueContext({
      damageOwner: character,
      inputs: {},
    });

    const result = resolveValue(
      {
        type: "product",
        factors: [
          {
            type: "refinement",
            subject: "damage-owner",
            values: [-1, 0.1, 0.125, 0.15, 0.175, 0.2],
          },
        ],
      },
      context,
    );

    expect(result).toBe(0.175);
  });

  it("combines stat and talent factors in a product", () => {
    const character = makeCharacter("test", {
      baseAtk: 1000,
      flatAtk: 0,
      atkPercent: 0,
    });

    character.talentLevels.skill = 3;

    const context = makeValueContext({
      effectOwner: character,
      damageOwner: character,
      inputs: {},
    });

    const result = resolveValue(
      {
        type: "product",
        factors: [
          {
            type: "stat",
            subject: "effect-owner",
            stat: "atk",
          },
          {
            type: "talent",
            subject: "effect-owner",
            talent: "skill",
            values: [-1, 0.5, 0.6, 0.7],
          },
        ],
      },
      context,
    );

    expect(result).toBe(700);
  });

  it("reads a numeric input as a product factor", () => {
    const character = makeCharacter("test");

    const context = makeValueContext({
      damageOwner: character,
      inputs: {
        stacks: 3,
      },
    });

    const result = resolveValue(
      {
        type: "product",
        factors: [
          {
            type: "constant",
            value: 100,
          },
          {
            type: "input",
            key: "stacks",
          },
        ],
      },
      context,
    );

    expect(result).toBe(300);
  });

  it("rejects a boolean input used as a numeric factor", () => {
    const character = makeCharacter("test");

    const context = makeValueContext({
      damageOwner: character,
      inputs: {
        enabled: true,
      },
    });

    expect(() =>
      resolveValue(
        {
          type: "product",
          factors: [
            {
              type: "input",
              key: "enabled",
            },
          ],
        },
        context,
      ),
    ).toThrow("Numeric input not found: enabled");
  });

  it("looks up a value from a numeric input", () => {
    const character = makeCharacter("test");

    const context = makeValueContext({
      damageOwner: character,
      inputs: {
        level: 2,
      },
    });

    const result = resolveValue(
      {
        type: "input-lookup",
        key: "level",
        values: {
          1: {
            type: "constant",
            value: 100,
          },
          2: {
            type: "constant",
            value: 200,
          },
          3: {
            type: "constant",
            value: 300,
          },
        },
      },
      context,
    );

    expect(result).toBe(200);
  });

  it("resolves the selected lookup value as a value expression", () => {
    const character = makeCharacter("test", {
      baseAtk: 1000,
      flatAtk: 0,
      atkPercent: 0,
    });

    const context = makeValueContext({
      damageOwner: character,
      inputs: {
        mode: 2,
      },
    });

    const result = resolveValue(
      {
        type: "input-lookup",
        key: "mode",
        values: {
          1: {
            type: "constant",
            value: 100,
          },

          2: {
            type: "product",
            factors: [
              {
                type: "stat",
                subject: "damage-owner",
                stat: "atk",
              },
              {
                type: "constant",
                value: 0.5,
              },
            ],
          },
        },
      },
      context,
    );

    expect(result).toBe(500);
  });

  it("throws when an input lookup has no matching value", () => {
    const character = makeCharacter("test");

    const context = makeValueContext({
      damageOwner: character,
      inputs: {
        mode: 4,
      },
    });

    expect(() =>
      resolveValue(
        {
          type: "input-lookup",
          key: "mode",
          values: {
            1: {
              type: "constant",
              value: 100,
            },
            2: {
              type: "constant",
              value: 200,
            },
          },
        },
        context,
      ),
    ).toThrow('No lookup value for input "mode": 4');
  });

  it("multiplies a value expression by the selected stack count", () => {
    const character = makeCharacter("test");

    const context = makeValueContext({
      damageOwner: character,
      inputs: {
        stacks: 3,
      },
    });

    const result = resolveValue(
      {
        type: "stacked",
        key: "stacks",
        valuePerStack: {
          type: "constant",
          value: 100,
        },
      },
      context,
    );

    expect(result).toBe(300);
  });

  it("resolves valuePerStack as a full value expression", () => {
    const character = makeCharacter("test", {
      baseAtk: 1000,
      flatAtk: 0,
      atkPercent: 0,
    });

    const context = makeValueContext({
      damageOwner: character,
      inputs: {
        stacks: 2,
      },
    });

    const result = resolveValue(
      {
        type: "stacked",
        key: "stacks",
        valuePerStack: {
          type: "product",
          factors: [
            {
              type: "stat",
              subject: "damage-owner",
              stat: "atk",
            },
            {
              type: "constant",
              value: 0.1,
            },
          ],
        },
      },
      context,
    );

    expect(result).toBe(200);
  });

  it("selects the first matching input branch", () => {
    const character = makeCharacter("test");

    const context = makeValueContext({
      damageOwner: character,
      inputs: {
        stacks: 3,
      },
    });

    const result = resolveValue(
      {
        type: "input-branch",
        key: "stacks",
        cases: [
          {
            operator: "<",
            value: 2,
            result: {
              type: "constant",
              value: 100,
            },
          },
          {
            operator: ">=",
            value: 2,
            result: {
              type: "constant",
              value: 200,
            },
          },
        ],
      },
      context,
    );

    expect(result).toBe(200);
  });

  it("supports equality branches", () => {
    const character = makeCharacter("test");

    const context = makeValueContext({
      damageOwner: character,
      inputs: {
        mode: 2,
      },
    });

    const result = resolveValue(
      {
        type: "input-branch",
        key: "mode",
        cases: [
          {
            operator: "==",
            value: 1,
            result: {
              type: "constant",
              value: 100,
            },
          },
          {
            operator: "==",
            value: 2,
            result: {
              type: "constant",
              value: 200,
            },
          },
        ],
      },
      context,
    );

    expect(result).toBe(200);
  });

  it("throws when no input branch matches", () => {
    const character = makeCharacter("test");

    const context = makeValueContext({
      damageOwner: character,
      inputs: {
        mode: 3,
      },
    });

    expect(() =>
      resolveValue(
        {
          type: "input-branch",
          key: "mode",
          cases: [
            {
              operator: "==",
              value: 1,
              result: {
                type: "constant",
                value: 100,
              },
            },
            {
              operator: "==",
              value: 2,
              result: {
                type: "constant",
                value: 200,
              },
            },
          ],
        },
        context,
      ),
    ).toThrow('No branch matched input "mode": 3');
  });

  it("caps a value at its maximum", () => {
    const character = makeCharacter("test");

    const context = makeValueContext({
      damageOwner: character,
      inputs: {},
    });

    const result = resolveValue(
      {
        type: "capped",
        value: {
          type: "constant",
          value: 500,
        },
        maximum: {
          type: "constant",
          value: 300,
        },
      },
      context,
    );

    expect(result).toBe(300);
  });

  it("leaves a value unchanged when it is below the maximum", () => {
    const character = makeCharacter("test");

    const context = makeValueContext({
      damageOwner: character,
      inputs: {},
    });

    const result = resolveValue(
      {
        type: "capped",
        value: {
          type: "constant",
          value: 200,
        },
        maximum: {
          type: "constant",
          value: 300,
        },
      },
      context,
    );

    expect(result).toBe(200);
  });

  it("supports a maximum that is itself a value expression", () => {
    const character = makeCharacter("test", {
      baseAtk: 1000,
      flatAtk: 0,
      atkPercent: 0,
    });

    const context = makeValueContext({
      damageOwner: character,
      inputs: {},
    });

    const result = resolveValue(
      {
        type: "capped",
        value: {
          type: "constant",
          value: 800,
        },
        maximum: {
          type: "product",
          factors: [
            {
              type: "stat",
              subject: "damage-owner",
              stat: "atk",
            },
            {
              type: "constant",
              value: 0.5,
            },
          ],
        },
      },
      context,
    );

    expect(result).toBe(500);
  });

  it("throws when 'effect-owner' is referenced but no owner is bound", () => {
    const attacker = makeCharacter("attacker");

    const context = makeValueContext({
      damageOwner: attacker,
      inputs: {},
    });

    expect(() =>
      resolveValue(
        {
          type: "product",
          factors: [
            {
              type: "stat",
              subject: "effect-owner",
              stat: "atk",
            },
          ],
        },
        context,
      ),
    ).toThrow('"effect-owner" cannot be resolved because this effect has no character owner');
  });
});

