import { describe, expect, it } from "vitest";

import { makeCharacter } from "@/engine/testing/make-character";
import type { Effect, EffectRecipientScope, StatResolutionContext } from "@/engine/types/core";

import { createStatResolver, resolveStatModifiers } from "./stat-resolver";

function makeEffect(
  contributions: Effect["definition"]["contributions"],
  recipientScope: EffectRecipientScope = "all-party-members",
): Effect {
  return {
    definition: {
      id: "test-effect",
      name: "Test Effect",
      recipientScope,
      contributions,
    },
    inputs: {},
  };
}

function makeContext(
  characters: readonly ReturnType<typeof makeCharacter>[],
  activeEffects: readonly Effect[],
): StatResolutionContext {
  const party = characters.map((character, index) => ({
    ...character,
    activeEffects: index === 0 ? activeEffects : [],
  }));
  return { party, teamEffects: [] };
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
    const context = makeContext([owner, attacker], [effect]);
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
    const context = makeContext([bennett, xiangling], [effect]);
    const recipientInState = context.party[1];
    const statResolver = createStatResolver(context, recipientInState);

    expect(resolveStatModifiers(context, recipientInState, "flatAtk")).toEqual([
      {
        target: "flatAtk",
        value: 692,
        source: { type: "effect", effectId: "test-effect", ownerId: "bennett" },
        label: "Inspiration Field",
      },
    ]);
    expect(statResolver.read(recipientInState, "atk")).toBe(1612);
  });

  it("resolves ownerless team stat modifiers", () => {
    const character = { ...makeCharacter("attacker", { baseAtk: 100 }), activeEffects: [] };
    const teamEffect = makeEffect([
      { label: "Team ATK", target: "flatAtk", value: { type: "constant", value: 40 } },
    ]);
    const context = { party: [character], teamEffects: [teamEffect] };

    expect(resolveStatModifiers(context, character, "flatAtk")).toEqual([
      {
        target: "flatAtk",
        value: 40,
        source: { type: "effect", effectId: "test-effect", ownerId: undefined },
        label: "Team ATK",
      },
    ]);
    expect(createStatResolver(context, character).read(character, "atk")).toBe(140);
  });

  it("preserves source, all-party, and other-party recipient scopes", () => {
    const activeEffects: Effect[] = [
      makeEffect([{ target: "flatAtk", value: { type: "constant", value: 10 } }], "source"),
      makeEffect([{ target: "flatAtk", value: { type: "constant", value: 20 } }]),
      makeEffect(
        [{ target: "flatAtk", value: { type: "constant", value: 30 } }],
        "other-party-members",
      ),
    ];
    const context = makeContext(
      [makeCharacter("owner", { baseAtk: 100 }), makeCharacter("other", { baseAtk: 100 })],
      activeEffects,
    );

    expect(
      resolveStatModifiers(context, context.party[0], "flatAtk").map(({ value }) => value),
    ).toEqual([10, 20]);
    expect(
      resolveStatModifiers(context, context.party[1], "flatAtk").map(({ value }) => value),
    ).toEqual([20, 30]);
  });

  it("excludes inactive conditional stat modifiers", () => {
    const character = makeCharacter("attacker", { baseAtk: 100 });
    const effect: Effect = {
      definition: {
        id: "conditional-effect",
        name: "Conditional Effect",
        recipientScope: "all-party-members",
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
});
