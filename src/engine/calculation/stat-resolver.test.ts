import { describe, expect, it } from "vitest";

import { makeCharacter } from "@/engine/testing/make-character";
import type { ActiveEffect, EvaluationContext } from "@/engine/types/core";

import { createStatResolver } from "./stat-resolver";

function makeEffect(contributions: ActiveEffect["definition"]["contributions"]): ActiveEffect {
  return {
    definition: {
      id: "test-effect",
      name: "Test Effect",
      recipientScope: "all-party-members",
      contributions,
    },
    inputs: {},
  };
}

function makeEvaluation(
  characters: readonly ReturnType<typeof makeCharacter>[],
  effects: readonly ActiveEffect[],
  ownerIndex = 0,
): EvaluationContext {
  const party = characters.map((character, index) => ({
    ...character,
    activeEffects: index === 0 ? effects : [],
  }));
  return {
    party,
    teamEffects: [],
    instance: {
      type: "attack",
      owner: party[ownerIndex],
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
    enemy: { level: 90, resistances: {} },
  };
}

describe("StatResolver", () => {
  it("separates ordinary and extra contributions without creating separate stats", () => {
    const character = makeCharacter("attacker", { baseAtk: 100, flatAtk: 20 });
    const effects = [
      makeEffect([
        { target: "flatAtk", value: { type: "constant", value: 30 } },
        { target: "flatAtk", extra: true, value: { type: "constant", value: 10 } },
      ]),
    ];
    const evaluation = makeEvaluation([character], effects);
    const stats = createStatResolver(evaluation, evaluation.party[0]);
    const characterState = evaluation.party[0];

    expect(stats.read(characterState, "atk")).toBe(160);
    expect(stats.readNonExtra(characterState, "atk")).toBe(150);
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
    const evaluation = makeEvaluation([character], [effect]);
    const stats = createStatResolver(evaluation, evaluation.party[0]);
    const characterState = evaluation.party[0];

    expect(stats.readNonExtra(characterState, "atk")).toBe(100);
    expect(stats.read(characterState, "atk")).toBe(110);
  });

  it("resolves ordinary and extra damage bonus property contributions", () => {
    const character = makeCharacter("attacker", { pyroDamageBonus: 0.466 });
    const effect = makeEffect([
      { target: "pyroDamageBonus", value: { type: "constant", value: 0.15 } },
      {
        target: "pyroDamageBonus",
        extra: true,
        value: { type: "constant", value: 0.2 },
      },
    ]);
    const evaluation = makeEvaluation([character], [effect]);
    const stats = createStatResolver(evaluation, evaluation.party[0]);

    expect(stats.read(evaluation.party[0], "pyroDamageBonus")).toBeCloseTo(0.816);
    expect(stats.readNonExtra(evaluation.party[0], "pyroDamageBonus")).toBeCloseTo(0.616);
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
    const evaluation = makeEvaluation([character], [effect]);
    const stats = createStatResolver(evaluation, evaluation.party[0]);

    expect(stats.read(evaluation.party[0], "atk")).toBe(40);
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
    const evaluation = makeEvaluation([character], [effect]);
    const stats = createStatResolver(evaluation, evaluation.party[0]);

    expect(() => stats.read(evaluation.party[0], "pyroDamageBonus")).toThrow(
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
    const evaluation = makeEvaluation([owner, attacker], [effect], 1);
    const stats = createStatResolver(evaluation, evaluation.party[1]);

    expect(stats.read(evaluation.party[1], "atk")).toBe(300);
  });

  it("recomputes stats instead of caching resolved values", () => {
    const character = makeCharacter("attacker", { baseAtk: 100 });
    const evaluation = makeEvaluation([character], []);
    const stats = createStatResolver(evaluation, evaluation.party[0]);
    const characterState = evaluation.party[0];

    expect(stats.read(characterState, "atk")).toBe(100);
    character.properties.flatAtk = 25;
    expect(stats.read(characterState, "atk")).toBe(125);
  });
});
