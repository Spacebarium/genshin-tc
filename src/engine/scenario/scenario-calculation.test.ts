import { describe, expect, it } from "vitest";

import { resolveStatModifiers } from "@/engine/calculation/stat-resolver";
import { makeCharacter } from "@/engine/testing/make-character";
import type { Attack, EffectDefinition } from "@/engine/types/core";

import {
  calculateScenario,
  resolveEffectApplicationTimes,
  resolveAvailableEffectsAt,
  resolveOnFieldCharacterAt,
  resolveScenarioStateAt,
} from "./scenario-calculation";
import type { EffectPeriod, Hit, Scenario } from "./types";

const pyroAttack: Attack = {
  definition: {
    id: "pyro-hit",
    name: "Pyro Hit",
    element: "pyro",
    category: "burst",
    damageFormula: { type: "standard" },
    baseDamageScalings: [{ stat: "atk", multiplier: { type: "constant", value: 1 } }],
  },
  element: "pyro",
  inputs: {},
};

function statEffect(
  id: string,
  recipient: EffectDefinition["recipient"],
  target: "flatAtk" | "atkPercent",
  value: number,
): EffectDefinition {
  return {
    id,
    name: id,
    recipient,
    contributions: [{ label: id, target, value: { type: "constant", value } }],
  };
}

function period(
  id: string,
  definition: EffectDefinition,
  providerId: string | undefined,
  startsAt = 0,
  endsAt = 10,
): EffectPeriod {
  return { id, definition, providerId, startsAt, endsAt, inputs: {} };
}

function hit(
  id: string,
  ownerId: string,
  at: number,
  options: Partial<Pick<Hit, "snapshotId" | "attack">> = {},
): Hit {
  return {
    id,
    ownerId,
    at,
    attack: options.attack ?? pyroAttack,
    snapshotId: options.snapshotId,
  };
}

function scenario(overrides: Partial<Scenario> = {}): Scenario {
  return {
    duration: 20,
    characters: [
      makeCharacter("bennett", { baseAtk: 800 }),
      makeCharacter("xiangling", { baseAtk: 1000 }),
      makeCharacter("xingqiu", { baseAtk: 900 }),
      makeCharacter("shenhe", { baseAtk: 1000 }),
    ],
    onField: [{ from: 0, characterId: "bennett" }],
    hits: [],
    snapshots: [],
    effects: [],
    transformativeReactions: [],
    specialReactionProcs: [],
    enemy: { level: 90, resistances: {} },
    ...overrides,
  };
}

function activeEffectsFor(testScenario: Scenario, time: number, characterId: string) {
  return resolveScenarioStateAt(testScenario, time).party.find(({ id }) => id === characterId)!
    .activeEffects;
}

describe("effect definition metadata", () => {
  it("does not constrain authored period uptime to definition duration", () => {
    const definition = { ...statEffect("short", "party", "flatAtk", 1), duration: 2 };
    const testScenario = scenario({
      effects: [period("long-period", definition, "bennett", 0, 10)],
    });

    expect(resolveAvailableEffectsAt(testScenario, 9)).toHaveLength(1);
  });

  it("excludes a whole effect below its constellation requirement", () => {
    const definition = {
      ...statEffect("c2", "owner", "flatAtk", 1),
      minConstellation: 2,
    };
    const effect = period("c2-period", definition, "bennett");

    expect(resolveAvailableEffectsAt(scenario({ effects: [effect] }), 1)).toHaveLength(0);

    const bennettC2 = { ...makeCharacter("bennett"), constellation: 2 };
    expect(
      resolveAvailableEffectsAt(
        scenario({
          characters: [bennettC2],
          effects: [effect],
          onField: [{ from: 0, characterId: "bennett" }],
        }),
        1,
      ),
    ).toHaveLength(1);
  });
});

describe("scenario duration and on-field state", () => {
  const onField = [
    { from: 0, characterId: "bennett" },
    { from: 3.2, characterId: "xiangling" },
    { from: 6.1, characterId: "xingqiu" },
  ] as const;

  it.each([
    [0, "bennett"],
    [3.19, "bennett"],
    [3.2, "xiangling"],
    [6.09, "xiangling"],
    [6.1, "xingqiu"],
    [9.99, "xingqiu"],
  ])("resolves the on-field character at %s", (time, characterId) => {
    expect(resolveOnFieldCharacterAt(scenario({ duration: 10, onField }), time).id).toBe(
      characterId,
    );
  });

  it.each([-0.01, 10])("rejects on-field query time %s outside the scenario", (time) => {
    expect(() => resolveOnFieldCharacterAt(scenario({ duration: 10, onField }), time)).toThrow(
      "outside scenario duration",
    );
  });

  it.each([0, -1])("rejects duration %s", (duration) => {
    expect(() => calculateScenario(scenario({ duration }))).toThrow(
      "Scenario duration must be greater than 0",
    );
  });

  it("rejects an empty on-field sequence", () => {
    expect(() =>
      calculateScenario(scenario({ onField: [] as unknown as Scenario["onField"] })),
    ).toThrow("Scenario must have at least one on-field declaration");
  });

  it("rejects an on-field sequence that does not start at 0", () => {
    expect(() =>
      calculateScenario(scenario({ onField: [{ from: 1, characterId: "bennett" }] })),
    ).toThrow("The first on-field declaration must start at 0");
  });

  it.each([
    {
      invalidOnField: [
        { from: 0, characterId: "bennett" },
        { from: 3, characterId: "xiangling" },
        { from: 3, characterId: "xingqiu" },
      ],
    },
    {
      invalidOnField: [
        { from: 0, characterId: "bennett" },
        { from: 4, characterId: "xiangling" },
        { from: 3, characterId: "xingqiu" },
      ],
    },
  ])("rejects non-increasing on-field declaration times", ({ invalidOnField }) => {
    expect(() =>
      calculateScenario(scenario({ onField: invalidOnField as unknown as Scenario["onField"] })),
    ).toThrow("On-field declaration times must be strictly increasing");
  });

  it("rejects an on-field declaration at the scenario end", () => {
    expect(() =>
      calculateScenario(
        scenario({
          duration: 10,
          onField: [
            { from: 0, characterId: "bennett" },
            { from: 10, characterId: "xiangling" },
          ],
        }),
      ),
    ).toThrow("outside scenario duration");
  });

  it("rejects an unknown on-field character", () => {
    expect(() =>
      calculateScenario(scenario({ onField: [{ from: 0, characterId: "unknown" }] })),
    ).toThrow('On-field character "unknown" was not found in scenario');
  });

  it.each([
    ["hit", { hits: [hit("late-hit", "bennett", 10)] }],
    ["snapshot", { snapshots: [{ id: "late-snapshot", at: 10 }] }],
    [
      "reaction",
      {
        transformativeReactions: [
          {
            id: "late-reaction",
            ownerId: "bennett",
            at: 10,
            reaction: "overloaded" as const,
            element: "pyro" as const,
          },
        ],
      },
    ],
    [
      "special reaction proc",
      {
        specialReactionProcs: [
          {
            id: "late-proc",
            at: 10,
            reaction: "lunar-charged" as const,
            element: "electro" as const,
            contributorIds: ["bennett"],
          },
        ],
      },
    ],
  ])("rejects a %s outside the scenario duration", (_label, overrides) => {
    expect(() => calculateScenario(scenario({ duration: 10, ...overrides }))).toThrow(
      "outside scenario duration",
    );
  });

  it.each([
    ["starting before 0", { startsAt: -1, endsAt: 5 }],
    ["ending after duration", { startsAt: 5, endsAt: 11 }],
    ["with equal boundaries", { startsAt: 5, endsAt: 5 }],
    ["ending before it starts", { startsAt: 6, endsAt: 5 }],
  ])("rejects an effect period %s", (_label, boundaries) => {
    const invalidPeriod = period(
      "invalid-period",
      statEffect("invalid", "party", "flatAtk", 1),
      "bennett",
      boundaries.startsAt,
      boundaries.endsAt,
    );
    expect(() => calculateScenario(scenario({ duration: 10, effects: [invalidPeriod] }))).toThrow();
  });
});

describe("scenario effect availability", () => {
  it("discovers active periods and continuously follows the on-field recipient", () => {
    const bennett = period(
      "bennett-field",
      statEffect("bennett-atk", "onfield", "flatAtk", 500),
      "bennett",
      2,
      8,
    );
    const testScenario = scenario({
      effects: [bennett],
      onField: [
        { from: 0, characterId: "bennett" },
        { from: 4, characterId: "xiangling" },
      ],
    });

    expect(resolveAvailableEffectsAt(testScenario, 5)).toEqual([bennett]);
    expect(resolveAvailableEffectsAt(testScenario, 1)).toEqual([]);
    expect(activeEffectsFor(testScenario, 5, "xiangling")).toHaveLength(1);
    expect(activeEffectsFor(testScenario, 5, "bennett")).toEqual([]);
    expect(activeEffectsFor(testScenario, 9, "xiangling")).toEqual([]);
  });

  it("automatically applies owner effects only to their provider", () => {
    const weapon = period(
      "self-passive",
      statEffect("self-passive", "owner", "flatAtk", 200),
      "xiangling",
    );
    const testScenario = scenario({ effects: [weapon] });

    expect(activeEffectsFor(testScenario, 5, "xiangling")).toHaveLength(1);
    expect(activeEffectsFor(testScenario, 5, "xingqiu")).toEqual([]);
  });

  it("automatically applies one party period to every party member only during uptime", () => {
    const noblesse = period(
      "noblesse",
      statEffect("noblesse", "party", "atkPercent", 0.2),
      "bennett",
      2,
      8,
    );
    const testScenario = scenario({ effects: [noblesse] });

    expect(testScenario.characters.map(({ id }) => activeEffectsFor(testScenario, 5, id))).toEqual(
      expect.arrayContaining([
        expect.arrayContaining([expect.objectContaining({ definition: noblesse.definition })]),
        expect.arrayContaining([expect.objectContaining({ definition: noblesse.definition })]),
        expect.arrayContaining([expect.objectContaining({ definition: noblesse.definition })]),
        expect.arrayContaining([expect.objectContaining({ definition: noblesse.definition })]),
      ]),
    );
    expect(activeEffectsFor(testScenario, 8, "xiangling")).toEqual([]);
  });

  it("applies party-except-owner to everyone but its provider", () => {
    const effect = period(
      "other-party",
      statEffect("other-party", "party-except-owner", "flatAtk", 1),
      "bennett",
    );
    const testScenario = scenario({ effects: [effect] });

    expect(activeEffectsFor(testScenario, 5, "bennett")).toEqual([]);
    expect(activeEffectsFor(testScenario, 5, "xiangling")).toHaveLength(1);
  });
});

describe("captured recipient grants", () => {
  const bennettPeriod = period(
    "bennett-field",
    {
      id: "bennett-atk",
      name: "Inspiration Field",
      recipient: "onfield",
      contributions: [
        {
          label: "Inspiration Field",
          target: "flatAtk",
          value: {
            type: "product",
            factors: [
              { type: "stat", subject: "effect-owner", stat: "baseAtk" },
              { type: "constant", value: 1 },
            ],
          },
        },
      ],
      timing: { grantDuration: 2.1, applicationInterval: 1 },
    },
    "bennett",
    6,
    8,
  );

  const swaps = [
    { from: 0, characterId: "bennett" },
    { from: 6, characterId: "xiangling" },
    { from: 6.4, characterId: "xingqiu" },
  ] as const;

  it("captures recipients at each application and deduplicates overlapping refreshes", () => {
    const testScenario = scenario({ effects: [bennettPeriod], onField: swaps });

    expect(resolveEffectApplicationTimes(bennettPeriod)).toEqual([6, 7]);
    expect(activeEffectsFor(testScenario, 6.5, "xiangling")).toHaveLength(1);
    expect(activeEffectsFor(testScenario, 6.5, "xingqiu")).toEqual([]);
    expect(activeEffectsFor(testScenario, 7.5, "xiangling")).toHaveLength(1);
    expect(activeEffectsFor(testScenario, 7.5, "xingqiu")).toHaveLength(1);
    expect(activeEffectsFor(testScenario, 8.15, "xiangling")).toEqual([]);
    expect(activeEffectsFor(testScenario, 8.15, "xingqiu")).toHaveLength(1);
  });

  it("lets the final grant outlive its source without granting later swap-ins", () => {
    const laterSwap = [...swaps, { from: 8.2, characterId: "shenhe" }] as const;
    const testScenario = scenario({ effects: [bennettPeriod], onField: laterSwap });

    expect(resolveAvailableEffectsAt(testScenario, 8.1)).toEqual([]);
    expect(activeEffectsFor(testScenario, 8.5, "xingqiu")).toHaveLength(1);
    expect(activeEffectsFor(testScenario, 8.5, "shenhe")).toEqual([]);
  });

  it("snapshots a retained grant after its recipient leaves the field", () => {
    const testScenario = scenario({
      effects: [bennettPeriod],
      onField: [...swaps, { from: 7.2, characterId: "shenhe" }],
      snapshots: [{ id: "xingqiu-cast", at: 7.5 }],
      hits: [hit("xingqiu-hit", "xingqiu", 10, { snapshotId: "xingqiu-cast" })],
    });

    expect(activeEffectsFor(testScenario, 7.5, "xingqiu")).toHaveLength(1);
    expect(calculateScenario(testScenario).hits["xingqiu-hit"].nonCritHit).toBe(850);
  });
});

describe("nested provider stats and applicability", () => {
  const noblesse = period(
    "noblesse",
    statEffect("noblesse", "party", "atkPercent", 0.2),
    "bennett",
  );
  const quill = period(
    "quill",
    {
      id: "icy-quill",
      name: "Icy Quill",
      recipient: "party",
      contributions: [
        {
          label: "Icy Quill",
          target: "additiveBaseDamage",
          appliesTo: { elements: ["cryo"] },
          value: {
            type: "product",
            factors: [{ type: "stat", subject: "effect-owner", stat: "atk" }],
          },
        },
      ],
    },
    "shenhe",
  );
  const cryoAttack: Attack = {
    ...pyroAttack,
    definition: { ...pyroAttack.definition, id: "cryo-hit", element: "cryo" },
    element: "cryo",
  };

  it("lets Quill read Shenhe's current party-buffed ATK", () => {
    const ayaka = makeCharacter("ayaka", { baseAtk: 100 });
    const testScenario = scenario({
      characters: [...scenario().characters, ayaka],
      effects: [noblesse, quill],
      hits: [hit("ayaka-cryo", "ayaka", 5, { attack: cryoAttack })],
    });

    expect(calculateScenario(testScenario).hits["ayaka-cryo"].nonCritHit).toBe(660);
    const state = resolveScenarioStateAt(testScenario, 5);
    const shenhe = state.party.find(({ id }) => id === "shenhe")!;
    expect(resolveStatModifiers(state, shenhe, "atkPercent")).toEqual([
      expect.objectContaining({
        target: "atkPercent",
        value: 0.2,
        label: "noblesse",
      }),
    ]);
  });

  it("excludes Quill from an ineligible non-Cryo hit", () => {
    const ayaka = makeCharacter("ayaka", { baseAtk: 100 });
    const testScenario = scenario({
      characters: [...scenario().characters, ayaka],
      effects: [noblesse, quill],
      hits: [hit("ayaka-pyro", "ayaka", 5)],
    });

    expect(calculateScenario(testScenario).hits["ayaka-pyro"].nonCritHit).toBe(60);
  });
});
