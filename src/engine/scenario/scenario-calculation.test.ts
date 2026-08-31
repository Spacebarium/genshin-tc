import { describe, expect, it } from "vitest";

import { makeCharacter } from "@/engine/testing/make-character";
import type { AttackDefinition, Effect } from "@/engine/types/core";

import { calculateScenarioAttack, resolveScenarioStateAt } from "./scenario-calculation";
import type { CharacterLane, Scenario, TimedAttack, TimedEffect } from "./types";

const attackDefinition: AttackDefinition = {
  id: "scenario-pyronado",
  name: "Scenario Pyronado",
  element: "pyro",
  category: "burst",
  damageFormula: { type: "standard" },
  baseDamageScalings: [{ stat: "atk", multiplier: { type: "constant", value: 1 } }],
};

function timedAttack(at: number, captureAt?: number): TimedAttack {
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
): TimedEffect {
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
  attacks: readonly TimedAttack[] = [],
  effects: readonly TimedEffect[] = [],
): CharacterLane {
  return {
    character: makeCharacter(id, { baseAtk }),
    attacks,
    effects,
  };
}

function scenario(
  characters: readonly CharacterLane[],
  teamEffects: readonly TimedEffect[] = [],
): Scenario {
  return {
    characters,
    teamEffects,
    enemy: { level: 90, resistances: { pyro: 0 } },
  };
}

function bennettEffect(startsAt: number, endsAt: number): TimedEffect {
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

function quillEffect(startsAt: number, endsAt: number): TimedEffect {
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
