import { describe, expect, it } from "vitest";

import { makeCharacter } from "@/engine/testing/make-character";
import type { AttackDefinition, Effect } from "@/engine/types/core";
import { getReactionLevelMultiplier } from "@/engine/calculation/get-reaction-level-multiplier";

import {
  calculateScenario,
  calculateScenarioAttack,
  calculateScenarioSpecialReactionProc,
  calculateScenarioTransformativeReaction,
  resolveScenarioStateAt,
} from "./scenario-calculation";
import type {
  CharacterLane,
  EffectSpan,
  Scenario,
  ScenarioAttack,
  ScenarioSpecialReactionProc,
  ScenarioTransformativeReaction,
} from "./types";

const attackDefinition: AttackDefinition = {
  id: "scenario-pyronado",
  name: "Scenario Pyronado",
  element: "pyro",
  category: "burst",
  damageFormula: { type: "standard" },
  baseDamageScalings: [{ stat: "atk", multiplier: { type: "constant", value: 1 } }],
};

function timedAttack(at: number, captureAt?: number): ScenarioAttack {
  return {
    at,
    captureAt,
    definition: attackDefinition,
    element: "pyro",
    inputs: {},
  };
}

function timedEffect(
  id: string,
  startsAt: number,
  endsAt: number,
  contributions: Effect["definition"]["contributions"] = [],
): EffectSpan {
  return {
    startsAt,
    endsAt,
    definition: {
      id,
      name: id,
      recipientScope: "all-party-members",
      contributions,
    },
    inputs: {},
  };
}

function lane(
  id: string,
  baseAtk: number,
  attacks: readonly ScenarioAttack[] = [],
  effects: readonly EffectSpan[] = [],
  transformativeReactions: readonly ScenarioTransformativeReaction[] = [],
): CharacterLane {
  return {
    character: makeCharacter(id, { baseAtk }),
    attacks,
    transformativeReactions,
    effects,
  };
}

function scenario(
  characters: readonly CharacterLane[],
  teamEffects: readonly EffectSpan[] = [],
  specialReactionProcs: readonly ScenarioSpecialReactionProc[] = [],
): Scenario {
  return {
    characters,
    teamEffects,
    specialReactionProcs,
    enemy: { level: 90, resistances: { pyro: 0 } },
  };
}

function bennettEffect(startsAt: number, endsAt: number): EffectSpan {
  return timedEffect("bennett-field", startsAt, endsAt, [
    {
      target: "flatAtk",
      value: {
        type: "product",
        factors: [
          { type: "stat", subject: "effect-owner", stat: "baseAtk" },
          { type: "constant", value: 1 },
        ],
      },
    },
  ]);
}

function quillEffect(startsAt: number, endsAt: number): EffectSpan {
  return timedEffect("shenhe-quill", startsAt, endsAt, [
    {
      target: "additiveBaseDamage",
      appliesTo: { elements: ["pyro"] },
      value: {
        type: "product",
        factors: [
          { type: "stat", subject: "effect-owner", stat: "atk" },
          { type: "constant", value: 1 },
        ],
      },
    },
  ]);
}

describe("resolveScenarioStateAt", () => {
  const laneEffect = timedEffect("lane-effect", 5, 10);
  const teamEffect = timedEffect("team-effect", 5, 10);
  const firstLane = lane("first", 1000, [], [laneEffect]);
  const secondLane = lane("second", 2000);
  const testScenario = scenario([firstLane, secondLane], [teamEffect]);

  it.each([
    { time: 4.999, active: false, label: "before startsAt" },
    { time: 5, active: true, label: "exactly at startsAt" },
    { time: 7, active: true, label: "between start and end" },
    { time: 10, active: false, label: "exactly at endsAt" },
  ])("resolves lane and team effects $label", ({ time, active }) => {
    const state = resolveScenarioStateAt(testScenario, time);

    expect(state.party[0].activeEffects).toHaveLength(active ? 1 : 0);
    expect(state.teamEffects).toHaveLength(active ? 1 : 0);
  });

  it("preserves scenario lane order and strips timeline fields from effects", () => {
    const state = resolveScenarioStateAt(testScenario, 5);

    expect(state.party.map((character) => character.id)).toEqual(["first", "second"]);
    expect(state.party[0].activeEffects[0]).toEqual({
      definition: laneEffect.definition,
      inputs: laneEffect.inputs,
    });
    expect(state.teamEffects[0]).toEqual({
      definition: teamEffect.definition,
      inputs: teamEffect.inputs,
    });
  });
});

describe("calculateScenarioAttack", () => {
  it("applies an effect only when it is active at a live attack's hit time", () => {
    const activeAttack = timedAttack(5);
    const inactiveAttack = timedAttack(10);
    const atkEffect = timedEffect("live-atk", 0, 10, [
      { target: "flatAtk", value: { type: "constant", value: 1000 } },
    ]);
    const attackerLane = lane("attacker", 1000, [activeAttack, inactiveAttack], [atkEffect]);
    const testScenario = scenario([attackerLane]);

    expect(
      calculateScenarioAttack(testScenario, attackerLane, activeAttack).nonCritHit,
    ).toBeCloseTo(1000);
    expect(
      calculateScenarioAttack(testScenario, attackerLane, inactiveAttack).nonCritHit,
    ).toBeCloseTo(500);
  });

  it("retains Bennett ATK captured before the effect expires", () => {
    const attack = timedAttack(12, 5);
    const attackerLane = lane("xiangling", 1000, [attack]);
    const bennettLane = lane("bennett", 1000, [], [bennettEffect(0, 10)]);
    const testScenario = scenario([attackerLane, bennettLane]);

    const result = calculateScenarioAttack(testScenario, attackerLane, attack);

    expect(result.nonCritHit).toBeCloseTo(1000); // (1000 ATK + 1000 Bennett) * 0.5 DEF
  });

  it("uses captured attack stats with a Shenhe-style effect gained before the hit", () => {
    const attack = timedAttack(10, 5);
    const attackerLane = lane("attacker", 1000, [attack]);
    const shenheLane = lane("shenhe", 2000, [], [quillEffect(8, 12)]);
    const testScenario = scenario([attackerLane, shenheLane]);

    const result = calculateScenarioAttack(testScenario, attackerLane, attack);

    expect(result.nonCritHit).toBeCloseTo(1500); // (1000 captured ATK + 2000 live Quill) * 0.5
  });

  it("does not retain a Shenhe-style effect that expired after capture", () => {
    const attack = timedAttack(10, 5);
    const attackerLane = lane("attacker", 1000, [attack]);
    const shenheLane = lane("shenhe", 2000, [], [quillEffect(0, 8)]);
    const testScenario = scenario([attackerLane, shenheLane]);

    const result = calculateScenarioAttack(testScenario, attackerLane, attack);

    expect(result.nonCritHit).toBeCloseTo(500);
  });
});

describe("calculateScenarioTransformativeReaction", () => {
  it("uses its containing lane owner and EM effects active at the reaction time", () => {
    const activeReaction: ScenarioTransformativeReaction = {
      at: 5,
      reaction: "hyperbloom",
      element: "dendro",
    };
    const expiredReaction: ScenarioTransformativeReaction = {
      ...activeReaction,
      at: 10,
    };
    const emEffect = timedEffect("trigger-em", 0, 10, [
      { target: "em", value: { type: "constant", value: 400 } },
    ]);
    emEffect.definition.recipientScope = "source";
    const triggerLane = lane("trigger", 0, [], [emEffect], [activeReaction, expiredReaction]);
    triggerLane.character.properties.em = 100;
    const otherLane = lane("other", 0);
    otherLane.character.properties.em = 1000;
    const testScenario = scenario([triggerLane, otherLane]);
    const specialDefense = 99999999 / (99999999 + 950);
    const levelMultiplier = getReactionLevelMultiplier(90);

    const active = calculateScenarioTransformativeReaction(
      testScenario,
      triggerLane,
      activeReaction,
    );
    const expired = calculateScenarioTransformativeReaction(
      testScenario,
      triggerLane,
      expiredReaction,
    );

    expect(active.nonCritHit).toBeCloseTo(
      3 * levelMultiplier * (1 + (16 * 500) / 2500) * specialDefense,
    );
    expect(expired.nonCritHit).toBeCloseTo(
      3 * levelMultiplier * (1 + (16 * 100) / 2100) * specialDefense,
    );
  });
});

describe("calculateScenarioSpecialReactionProc", () => {
  it("resolves and aggregates each contributor's state at the proc time", () => {
    const activeProc: ScenarioSpecialReactionProc = {
      at: 5,
      reaction: "lunar-charged",
      element: "electro",
      contributorIds: ["a", "b"],
    };
    const expiredProc: ScenarioSpecialReactionProc = { ...activeProc, at: 10 };
    const emEffect = timedEffect("a-em", 0, 10, [
      { target: "em", value: { type: "constant", value: 500 } },
    ]);
    emEffect.definition.recipientScope = "source";
    const contributorA = lane("a", 0, [], [emEffect]);
    const contributorB = lane("b", 0);
    contributorB.character.properties.em = 1000;
    const testScenario = scenario([contributorA, contributorB], [], [activeProc, expiredProc]);
    const specialDefense = 99999999 / (99999999 + 950);
    const base = 3 * getReactionLevelMultiplier(90) * specialDefense;
    const contributorBValue = base * (1 + (6 * 1000) / 3000);
    const activeAValue = base * (1 + (6 * 500) / 2500);
    const expiredAValue = base;

    const active = calculateScenarioSpecialReactionProc(testScenario, activeProc);
    const expired = calculateScenarioSpecialReactionProc(testScenario, expiredProc);

    expect(active.nonCritHit).toBeCloseTo(contributorBValue * 0.6 + activeAValue * 0.3);
    expect(expired.nonCritHit).toBeCloseTo(contributorBValue * 0.6 + expiredAValue * 0.3);
  });

  it("rejects empty, duplicate, and unknown contributor IDs", () => {
    const contributor = lane("known", 0);
    const testScenario = scenario([contributor]);
    const proc: ScenarioSpecialReactionProc = {
      at: 0,
      reaction: "lunar-charged",
      element: "electro",
      contributorIds: [],
    };

    expect(() => calculateScenarioSpecialReactionProc(testScenario, proc)).toThrow(
      "at least one special reaction proc contributor ID",
    );
    expect(() =>
      calculateScenarioSpecialReactionProc(testScenario, {
        ...proc,
        contributorIds: ["known", "known"],
      }),
    ).toThrow("contributor IDs must be unique");
    expect(() =>
      calculateScenarioSpecialReactionProc(testScenario, {
        ...proc,
        contributorIds: ["missing"],
      }),
    ).toThrow('Character "missing" was not found');
  });
});

describe("calculateScenario", () => {
  it("preserves declaration order when calculating every damage event", () => {
    const firstAttack = timedAttack(2);
    const secondAttack = timedAttack(4);
    const reaction: ScenarioTransformativeReaction = {
      at: 3,
      reaction: "hyperbloom",
      element: "dendro",
    };
    const proc: ScenarioSpecialReactionProc = {
      at: 5,
      reaction: "lunar-charged",
      element: "electro",
      contributorIds: ["first", "second"],
    };
    const firstLane = lane("first", 1000, [firstAttack, secondAttack], [], [reaction]);
    const secondLane = lane("second", 2000);
    const testScenario = scenario([firstLane, secondLane], [], [proc]);

    const results = calculateScenario(testScenario);

    expect(results.characters).toHaveLength(2);
    expect(results.characters[0].attacks).toHaveLength(2);
    expect(results.characters[0].attacks[0].nonCritHit).toBeCloseTo(500);
    expect(results.characters[0].attacks[1].nonCritHit).toBeCloseTo(500);
    expect(results.characters[0].transformativeReactions).toHaveLength(1);
    expect(results.characters[1].attacks).toEqual([]);
    expect(results.specialReactionProcs).toHaveLength(1);
  });
});
