import { describe, expect, it } from "vitest";

import { resolveStatModifiers } from "@/engine/calculation/stat-resolver";
import type { CharacterKey } from "@/engine/sheets/generated-data";
import { makeCharacter } from "@/engine/testing/make-character";
import type { Attack, EffectDefinition } from "@/engine/types/core";

import {
  calculateScenario,
  resolveActiveEffectPeriodsAt,
  resolveEffectApplicationTimes,
  resolveOnFieldCharacterAt,
  resolveScenarioStateAt,
} from "./scenario-calculation";
import type { EffectPeriod, Hit, Scenario, ScenarioCharacter } from "./types";

const pyroAttack: Attack = {
  definition: {
    id: "pyro-hit",
    name: "Pyro Hit",
    element: "pyro",
    category: "burst",
    damageFormula: { type: "standard" },
    baseDamageScalings: [{ stat: "atk", multiplier: 1 }],
  },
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
    contributions: [{ label: id, target, value }],
  };
}

function character(
  id: string,
  properties: Parameters<typeof makeCharacter>[1] = {},
  overrides: Partial<ScenarioCharacter> = {},
): ScenarioCharacter {
  return {
    build: makeCharacter(id, properties),
    hits: [],
    snapshots: [],
    effects: [],
    transformativeReactions: [],
    ...overrides,
  };
}

function period(
  id: string,
  definition: EffectDefinition,
  startsAt = 0,
  endsAt = 10,
): EffectPeriod {
  return { id, definition, startsAt, endsAt, inputs: {} };
}

function hit(
  id: string,
  at: number,
  options: Partial<Pick<Hit, "snapshotId" | "attack">> = {},
): Hit {
  return {
    id,
    at,
    attack: options.attack ?? pyroAttack,
    snapshotId: options.snapshotId,
  };
}

type ScenarioOverrides = Omit<Partial<Scenario>, "characters"> & {
  characters?: Partial<Record<CharacterKey, Partial<ScenarioCharacter>>>;
};

function scenario(overrides: ScenarioOverrides = {}): Scenario {
  const { characters: characterOverrides, ...rest } = overrides;
  const defaults: Partial<Record<CharacterKey, ScenarioCharacter>> = {
    bennett: character("bennett", { baseAtk: 800 }),
    xiangling: character("xiangling", { baseAtk: 1000 }),
    xingqiu: character("xingqiu", { baseAtk: 900 }),
    shenhe: character("shenhe", { baseAtk: 1000 }),
  };

  const keys = [
    ...Object.keys(defaults),
    ...Object.keys(characterOverrides ?? {}),
  ] as CharacterKey[];
  const characters: Partial<Record<CharacterKey, ScenarioCharacter>> = {};
  for (const key of keys) {
    characters[key] = {
      ...(defaults[key] ?? character(key)),
      ...characterOverrides?.[key],
    };
  }

  return {
    duration: 20,
    characters,
    onField: [{ from: 0, character: "bennett" }],
    globalEffects: [],
    specialReactionProcs: [],
    enemy: { level: 90, resistances: {} },
    ...rest,
  };
}

function activeEffectsFor(testScenario: Scenario, time: number, characterKey: CharacterKey) {
  return resolveScenarioStateAt(testScenario, time).characters[characterKey]!.activeEffects;
}

describe("effect definition metadata", () => {
  it("does not constrain authored period uptime to definition duration", () => {
    const definition = { ...statEffect("short", "party", "flatAtk", 1), duration: 2 };
    const testScenario = scenario({
      characters: { bennett: { effects: [period("long-period", definition, 0, 10)] } },
    });

    expect(resolveActiveEffectPeriodsAt(testScenario, 9)).toHaveLength(1);
  });

  it("excludes a whole effect below its constellation requirement", () => {
    const definition = {
      ...statEffect("c2", "owner", "flatAtk", 1),
      minConstellation: 2,
    };
    const effect = period("c2-period", definition);

    expect(
      resolveActiveEffectPeriodsAt(
        scenario({ characters: { bennett: { effects: [effect] } } }),
        1,
      ),
    ).toHaveLength(0);

    expect(
      resolveActiveEffectPeriodsAt(
        scenario({
          characters: {
            bennett: {
              build: { ...makeCharacter("bennett"), constellation: 2 },
              effects: [effect],
            },
          },
        }),
        1,
      ),
    ).toHaveLength(1);
  });
});

describe("scenario duration and on-field state", () => {
  const onField = [
    { from: 0, character: "bennett" },
    { from: 3.2, character: "xiangling" },
    { from: 6.1, character: "xingqiu" },
  ] as const;

  it.each([
    [0, "bennett"],
    [3.19, "bennett"],
    [3.2, "xiangling"],
    [6.09, "xiangling"],
    [6.1, "xingqiu"],
    [9.99, "xingqiu"],
  ])("resolves the on-field character at %s", (time, characterKey) => {
    expect(resolveOnFieldCharacterAt(scenario({ duration: 10, onField }), time)).toBe(
      characterKey,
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
      calculateScenario(scenario({ onField: [{ from: 1, character: "bennett" }] })),
    ).toThrow("The first on-field declaration must start at 0");
  });

  it.each([
    {
      invalidOnField: [
        { from: 0, character: "bennett" },
        { from: 3, character: "xiangling" },
        { from: 3, character: "xingqiu" },
      ],
    },
    {
      invalidOnField: [
        { from: 0, character: "bennett" },
        { from: 4, character: "xiangling" },
        { from: 3, character: "xingqiu" },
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
            { from: 0, character: "bennett" },
            { from: 10, character: "xiangling" },
          ],
        }),
      ),
    ).toThrow("outside scenario duration");
  });

  it("rejects an unknown on-field character", () => {
    expect(() =>
      calculateScenario(
        scenario({ onField: [{ from: 0, character: "unknown" as CharacterKey }] }),
      ),
    ).toThrow('On-field character "unknown" was not found in scenario');
  });

  const timelineCases: [string, ScenarioOverrides][] = [
    ["hit", { characters: { bennett: { hits: [hit("late-hit", 10)] } } }],
    [
      "snapshot",
      { characters: { bennett: { snapshots: [{ id: "late-snapshot", at: 10 }] } } },
    ],
    [
      "reaction",
      {
        characters: {
          bennett: {
            transformativeReactions: [
              { id: "late-reaction", at: 10, reaction: "overloaded", element: "pyro" },
            ],
          },
        },
      },
    ],
    [
      "special reaction proc",
      {
        specialReactionProcs: [
          {
            id: "late-proc",
            at: 10,
            reaction: "lunar-charged",
            element: "electro",
            contributors: ["bennett"],
          },
        ],
      },
    ],
  ];

  it.each(timelineCases)("rejects a %s outside the scenario duration", (_label, overrides) => {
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
      boundaries.startsAt,
      boundaries.endsAt,
    );
    expect(() =>
      calculateScenario(
        scenario({ duration: 10, characters: { bennett: { effects: [invalidPeriod] } } }),
      ),
    ).toThrow();
  });
});

describe("scenario effect availability", () => {
  it("discovers active periods and continuously follows the on-field recipient", () => {
    const bennett = period(
      "bennett-field",
      statEffect("bennett-atk", "onfield", "flatAtk", 500),
      2,
      8,
    );
    const testScenario = scenario({
      characters: { bennett: { effects: [bennett] } },
      onField: [
        { from: 0, character: "bennett" },
        { from: 4, character: "xiangling" },
      ],
    });

    expect(resolveActiveEffectPeriodsAt(testScenario, 5)).toEqual([["bennett", bennett]]);
    expect(resolveActiveEffectPeriodsAt(testScenario, 1)).toEqual([]);
    expect(activeEffectsFor(testScenario, 5, "xiangling")).toHaveLength(1);
    expect(activeEffectsFor(testScenario, 5, "bennett")).toEqual([]);
    expect(activeEffectsFor(testScenario, 9, "xiangling")).toEqual([]);
  });

  it("automatically applies owner effects only to their provider", () => {
    const weapon = period("self-passive", statEffect("self-passive", "owner", "flatAtk", 200));
    const testScenario = scenario({ characters: { xiangling: { effects: [weapon] } } });

    expect(activeEffectsFor(testScenario, 5, "xiangling")).toHaveLength(1);
    expect(activeEffectsFor(testScenario, 5, "xingqiu")).toEqual([]);
  });

  it("automatically applies one party period to every party member only during uptime", () => {
    const noblesse = period(
      "noblesse",
      statEffect("noblesse", "party", "atkPercent", 0.2),
      2,
      8,
    );
    const testScenario = scenario({ characters: { bennett: { effects: [noblesse] } } });

    expect(
      (Object.keys(testScenario.characters) as CharacterKey[]).map((key) =>
        activeEffectsFor(testScenario, 5, key),
      ),
    ).toEqual(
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
    const effect = period("other-party", statEffect("other-party", "party-except-owner", "flatAtk", 1));
    const testScenario = scenario({ characters: { bennett: { effects: [effect] } } });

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
            values: [{ type: "stat", subject: "effect-owner", stat: "baseAtk" }, 1],
          },
        },
      ],
      timing: { grantDuration: 2.1, applicationInterval: 1 },
    },
    6,
    8,
  );

  const swaps = [
    { from: 0, character: "bennett" },
    { from: 6, character: "xiangling" },
    { from: 6.4, character: "xingqiu" },
  ] as const;

  it("captures recipients at each application and deduplicates overlapping refreshes", () => {
    const testScenario = scenario({
      characters: { bennett: { effects: [bennettPeriod] } },
      onField: swaps,
    });

    expect(resolveEffectApplicationTimes(bennettPeriod)).toEqual([6, 7]);
    expect(activeEffectsFor(testScenario, 6.5, "xiangling")).toHaveLength(1);
    expect(activeEffectsFor(testScenario, 6.5, "xingqiu")).toEqual([]);
    expect(activeEffectsFor(testScenario, 7.5, "xiangling")).toHaveLength(1);
    expect(activeEffectsFor(testScenario, 7.5, "xingqiu")).toHaveLength(1);
    expect(activeEffectsFor(testScenario, 8.15, "xiangling")).toEqual([]);
    expect(activeEffectsFor(testScenario, 8.15, "xingqiu")).toHaveLength(1);
  });

  it("lets the final grant outlive its source without granting later swap-ins", () => {
    const laterSwap = [...swaps, { from: 8.2, character: "shenhe" }] as const;
    const testScenario = scenario({
      characters: { bennett: { effects: [bennettPeriod] } },
      onField: laterSwap,
    });

    expect(resolveActiveEffectPeriodsAt(testScenario, 8.1)).toEqual([]);
    expect(activeEffectsFor(testScenario, 8.5, "xingqiu")).toHaveLength(1);
    expect(activeEffectsFor(testScenario, 8.5, "shenhe")).toEqual([]);
  });

  it("snapshots a retained grant after its recipient leaves the field", () => {
    const testScenario = scenario({
      characters: {
        bennett: { effects: [bennettPeriod] },
        xingqiu: {
          snapshots: [{ id: "xingqiu-cast", at: 7.5 }],
          hits: [hit("xingqiu-hit", 10, { snapshotId: "xingqiu-cast" })],
        },
      },
      onField: [...swaps, { from: 7.2, character: "shenhe" }],
    });

    expect(activeEffectsFor(testScenario, 7.5, "xingqiu")).toHaveLength(1);
    expect(calculateScenario(testScenario).hits["xingqiu-hit"].nonCritHit).toBe(850);
  });
});

describe("nested provider stats and applicability", () => {
  const noblesse = period("noblesse", statEffect("noblesse", "party", "atkPercent", 0.2));
  const quill = period("quill", {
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
          values: [{ type: "stat", subject: "effect-owner", stat: "atk" }],
        },
      },
    ],
  });
  const cryoAttack: Attack = {
    ...pyroAttack,
    definition: { ...pyroAttack.definition, id: "cryo-hit", element: "cryo" },
  };

  function quillScenario(attack: Attack, hitId: string): Scenario {
    return {
      duration: 20,
      characters: {
        bennett: character("bennett", { baseAtk: 800 }, { effects: [noblesse] }),
        shenhe: character("shenhe", { baseAtk: 1000 }, { effects: [quill] }),
        kamisatoAyaka: character(
          "kamisatoAyaka",
          { baseAtk: 100 },
          { hits: [hit(hitId, 5, { attack })] },
        ),
      },
      globalEffects: [],
      specialReactionProcs: [],
      onField: [{ from: 0, character: "bennett" }],
      enemy: { level: 90, resistances: {} },
    };
  }

  it("lets Quill read Shenhe's current party-buffed ATK", () => {
    const testScenario = quillScenario(cryoAttack, "ayaka-cryo");

    expect(calculateScenario(testScenario).hits["ayaka-cryo"].nonCritHit).toBe(660);
    const state = resolveScenarioStateAt(testScenario, 5);
    const shenhe = state.characters.shenhe!;
    expect(
      resolveStatModifiers({ party: Object.values(state.characters) }, shenhe, "atkPercent"),
    ).toEqual([
      expect.objectContaining({
        target: "atkPercent",
        value: 0.2,
        label: "noblesse",
      }),
    ]);
  });

  it("excludes Quill from an ineligible non-Cryo hit", () => {
    const testScenario = quillScenario(pyroAttack, "ayaka-pyro");

    expect(calculateScenario(testScenario).hits["ayaka-pyro"].nonCritHit).toBe(60);
  });
});
