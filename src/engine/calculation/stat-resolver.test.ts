import { describe, expect, it } from "vitest";

import { makeCharacter } from "@/engine/testing/make-character";
import type { CharacterState, Effect, StatResolutionContext } from "@/engine/types/core";

import { createStatResolver, resolveStatModifiers } from "./stat-resolver";

function makeEffect(contributions: Effect["definition"]["contributions"]): Effect {
  return {
    definition: {
      id: "test-effect",
      name: "Test Effect",
      application: "party",
      contributions,
    },
    inputs: {},
  };
}

function makeContext(
  characters: readonly ReturnType<typeof makeCharacter>[],
  effects: readonly Effect[],
  recipientIndex = 0,
  providerIndex = 0,
): StatResolutionContext {
  const party = characters.map<CharacterState>((character, index) => ({
    ...character,
    activeEffects:
      index === recipientIndex
        ? effects.map((effect) => ({ ...effect, providerId: characters[providerIndex].id }))
        : [],
  }));
  return { party };
}

describe("StatResolver", () => {
  it("separates ordinary and extra modifiers without creating separate stats", () => {
    const character = makeCharacter("attacker", { baseAtk: 100, flatAtk: 20 });
    const activeEffects = [
      makeEffect([
        { target: "flatAtk", value: { type: "constant", value: 30 } },
        { target: "flatAtk", extra: true, value: { type: "constant", value: 10 } },
      ]),
    ];
    const context = makeContext([character], activeEffects);
    const statResolver = createStatResolver(context, context.party[0]);
    const characterInState = context.party[0];

    expect(statResolver.read(characterInState, "atk")).toBe(160);
    expect(statResolver.readNonExtra(characterInState, "atk")).toBe(150);
  });

  it("supports an extra write derived from a non-extra composite read", () => {
    const character = makeCharacter("attacker", { baseAtk: 100 });
    const effect = makeEffect([
      {
        target: "flatAtk",
        extra: true,
        value: {
          type: "product",
          factors: [
            { type: "stat", subject: "effect-owner", stat: "atk", nonExtra: true },
            { type: "constant", value: 0.1 },
          ],
        },
      },
    ]);
    const context = makeContext([character], [effect]);
    const statResolver = createStatResolver(context, context.party[0]);
    const characterInState = context.party[0];

    expect(statResolver.readNonExtra(characterInState, "atk")).toBe(100);
    expect(statResolver.read(characterInState, "atk")).toBe(110);
  });

  it("resolves ordinary and extra damage bonus property modifiers", () => {
    const character = makeCharacter("attacker", { pyroDamageBonus: 0.466 });
    const effect = makeEffect([
      { target: "pyroDamageBonus", value: { type: "constant", value: 0.15 } },
      {
        target: "pyroDamageBonus",
        extra: true,
        value: { type: "constant", value: 0.2 },
      },
    ]);
    const context = makeContext([character], [effect]);
    const statResolver = createStatResolver(context, context.party[0]);

    expect(statResolver.read(context.party[0], "pyroDamageBonus")).toBeCloseTo(0.816);
    expect(statResolver.readNonExtra(context.party[0], "pyroDamageBonus")).toBeCloseTo(0.616);
  });

  it("allows expressions to read a non-extra damage bonus property", () => {
    const character = makeCharacter("attacker", { hydroDamageBonus: 0.4 });
    const effect = makeEffect([
      {
        target: "flatAtk",
        value: {
          type: "product",
          factors: [
            {
              type: "stat",
              subject: "effect-owner",
              stat: "hydroDamageBonus",
              nonExtra: true,
            },
            { type: "constant", value: 100 },
          ],
        },
      },
    ]);
    const context = makeContext([character], [effect]);
    const statResolver = createStatResolver(context, context.party[0]);

    expect(statResolver.read(context.party[0], "atk")).toBe(40);
  });

  it("rejects scoped elemental damage bonus properties", () => {
    const character = makeCharacter("attacker");
    const effect = makeEffect([
      {
        target: "pyroDamageBonus",
        appliesTo: { attack: { categories: ["skill"] } },
        value: { type: "constant", value: 0.2 },
      },
    ]);
    const context = makeContext([character], [effect]);
    const statResolver = createStatResolver(context, context.party[0]);

    expect(() => statResolver.read(context.party[0], "pyroDamageBonus")).toThrow(
      'Scoped property target "pyroDamageBonus" is not supported',
    );
  });

  it("uses the containing party member as the effect owner", () => {
    const owner = makeCharacter("owner", { baseAtk: 200 });
    const attacker = makeCharacter("attacker", { baseAtk: 100 });
    const effect = makeEffect([
      {
        target: "flatAtk",
        value: {
          type: "product",
          factors: [{ type: "stat", subject: "effect-owner", stat: "baseAtk" }],
        },
      },
    ]);
    const context = makeContext([owner, attacker], [effect], 1, 0);
    const statResolver = createStatResolver(context, context.party[1]);

    expect(statResolver.read(context.party[1], "atk")).toBe(300);
  });

  it("recomputes stats instead of caching resolved values", () => {
    const character = makeCharacter("attacker", { baseAtk: 100 });
    const context = makeContext([character], []);
    const statResolver = createStatResolver(context, context.party[0]);
    const characterInState = context.party[0];

    expect(statResolver.read(characterInState, "atk")).toBe(100);
    character.properties.flatAtk = 25;
    expect(statResolver.read(characterInState, "atk")).toBe(125);
  });

  it("exposes the same resolved stat modifiers consumed by StatResolver", () => {
    const bennett = makeCharacter("bennett", { baseAtk: 865 });
    const xiangling = makeCharacter("xiangling", { baseAtk: 920 });
    const effect = makeEffect([
      {
        label: "Inspiration Field",
        target: "flatAtk",
        value: {
          type: "product",
          factors: [
            { type: "stat", subject: "effect-owner", stat: "baseAtk" },
            { type: "constant", value: 0.8 },
          ],
        },
      },
    ]);
    const context = makeContext([bennett, xiangling], [effect], 1, 0);
    const recipientInState = context.party[1];
    const statResolver = createStatResolver(context, recipientInState);

    expect(resolveStatModifiers(context, recipientInState, "flatAtk")).toEqual([
      {
        target: "flatAtk",
        value: 692,
        label: "Inspiration Field",
      },
    ]);
    expect(statResolver.read(recipientInState, "atk")).toBe(1612);
  });

  it("resolves ownerless stat modifiers", () => {
    const teamEffect = makeEffect([
      { label: "Team ATK", target: "flatAtk", value: { type: "constant", value: 40 } },
    ]);
    const character = {
      ...makeCharacter("attacker", { baseAtk: 100 }),
      activeEffects: [teamEffect],
    };
    const context = { party: [character] };

    expect(resolveStatModifiers(context, character, "flatAtk")).toEqual([
      {
        target: "flatAtk",
        value: 40,
        label: "Team ATK",
      },
    ]);
    expect(createStatResolver(context, character).read(character, "atk")).toBe(140);
  });

  it("excludes inactive conditional stat modifiers", () => {
    const character = makeCharacter("attacker", { baseAtk: 100 });
    const effect: Effect = {
      definition: {
        id: "conditional-effect",
        name: "Conditional Effect",
        application: "party",
        contributions: [
          {
            target: "flatAtk",
            condition: { type: "input-toggle", key: "enabled" },
            value: { type: "constant", value: 50 },
          },
        ],
      },
      inputs: { enabled: false },
    };
    const context = makeContext([character], [effect]);

    expect(resolveStatModifiers(context, context.party[0], "flatAtk")).toEqual([]);
    expect(createStatResolver(context, context.party[0]).read(context.party[0], "atk")).toBe(100);
  });

  it("gates individual contributions by the provider's constellation", () => {
    const effect = makeEffect([
      { target: "flatAtk", value: { type: "constant", value: 100 } },
      {
        target: "flatAtk",
        value: { type: "constant", value: 20 },
        minConstellation: 1,
      },
    ]);

    const c0 = makeContext([makeCharacter("bennett"), makeCharacter("recipient")], [effect], 1, 0);
    expect(resolveStatModifiers(c0, c0.party[1], "flatAtk").map(({ value }) => value)).toEqual([
      100,
    ]);

    const bennettC1 = { ...makeCharacter("bennett"), constellation: 1 };
    const c1 = makeContext([bennettC1, makeCharacter("recipient")], [effect], 1, 0);
    expect(resolveStatModifiers(c1, c1.party[1], "flatAtk").map(({ value }) => value)).toEqual([
      100, 20,
    ]);
  });
});
