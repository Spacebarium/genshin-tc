import { describe, expect, it } from "vitest";

import { resolveStatModifiers } from "@/engine/calculation/stat-resolver";
import { makeCharacter } from "@/engine/testing/make-character";
import type { Attack, EffectDefinition } from "@/engine/types/core";

import {
  calculateScenario,
  resolveAvailableEffectsAt,
  resolveScenarioStateAt,
  resolveSelectableEffectsForHit,
} from "./scenario-calculation";
import type { EffectPeriod, Hit, Scenario, Snapshot } from "./types";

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
  application: EffectDefinition["application"],
  target: "flatAtk" | "atkPercent",
  value: number,
): EffectDefinition {
  return {
    id,
    name: id,
    application,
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
  options: Partial<Pick<Hit, "snapshotId" | "selectedEffectIds" | "attack">> = {},
): Hit {
  return {
    id,
    ownerId,
    at,
    attack: options.attack ?? pyroAttack,
    snapshotId: options.snapshotId,
    selectedEffectIds: options.selectedEffectIds ?? [],
  };
}

function scenario(overrides: Partial<Scenario> = {}): Scenario {
  return {
    characters: [
      makeCharacter("bennett", { baseAtk: 800 }),
      makeCharacter("xiangling", { baseAtk: 1000 }),
      makeCharacter("xingqiu", { baseAtk: 900 }),
      makeCharacter("shenhe", { baseAtk: 1000 }),
    ],
    hits: [],
    snapshots: [],
    effects: [],
    transformativeReactions: [],
    specialReactionProcs: [],
    enemy: { level: 90, resistances: {} },
    ...overrides,
  };
}

function activeEffectsFor(
  testScenario: Scenario,
  time: number,
  characterId: string,
  selectedEffectIds: readonly string[] = [],
) {
  return resolveScenarioStateAt(testScenario, time, characterId, selectedEffectIds).party.find(
    ({ id }) => id === characterId,
  )!.activeEffects;
}

describe("scenario effect availability", () => {
  it("discovers active periods and rejects inactive selected periods", () => {
    const bennett = period(
      "bennett-field",
      statEffect("bennett-atk", "selected", "flatAtk", 500),
      "bennett",
      2,
      8,
    );
    const testScenario = scenario({ effects: [bennett] });

    expect(resolveAvailableEffectsAt(testScenario, 5)).toEqual([bennett]);
    expect(resolveAvailableEffectsAt(testScenario, 1)).toEqual([]);
    expect(activeEffectsFor(testScenario, 5, "xiangling", [bennett.id])).toHaveLength(1);
    expect(() => activeEffectsFor(testScenario, 9, "xiangling", [bennett.id])).toThrow(
      'Selected effect period "bennett-field" is not active at 9',
    );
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
});

describe("selectable effects for hits", () => {
  const quill = period(
    "quill",
    {
      id: "icy-quill",
      name: "Icy Quill",
      application: "selected",
      contributions: [
        {
          label: "Icy Quill",
          target: "additiveBaseDamage",
          appliesTo: { elements: ["cryo"] },
          value: { type: "constant", value: 100 },
        },
      ],
    },
    "shenhe",
  );

  const noblesse = period(
    "noblesse",
    statEffect("noblesse", "party", "atkPercent", 0.2),
    "bennett",
  );

  const cryoAttack: Attack = {
    ...pyroAttack,
    definition: { ...pyroAttack.definition, id: "cryo-hit", element: "cryo" },
    element: "cryo",
  };

  it("offers an active selected effect when one of its contributions applies to the hit", () => {
    const ayaka = makeCharacter("ayaka", { baseAtk: 100 });
    const testScenario = scenario({
      characters: [...scenario().characters, ayaka],
      effects: [quill],
    });

    expect(
      resolveSelectableEffectsForHit(
        testScenario,
        hit("ayaka-cryo", "ayaka", 5, { attack: cryoAttack }),
      ),
    ).toEqual([quill]);
  });

  it("does not offer an active selected effect whose contributions cannot apply to the hit", () => {
    const testScenario = scenario({ effects: [quill] });

    expect(resolveSelectableEffectsForHit(testScenario, hit("xiangling-pyro", "xiangling", 5))).toEqual(
      [],
    );
  });

  it("does not offer automatic effects as selectable choices", () => {
    const testScenario = scenario({ effects: [noblesse] });

    expect(resolveSelectableEffectsForHit(testScenario, hit("xiangling-pyro", "xiangling", 5))).toEqual(
      [],
    );
  });

  it("does not offer otherwise-applicable selected effects outside their uptime", () => {
    const shortQuill = { ...quill, startsAt: 2, endsAt: 4 };
    const ayaka = makeCharacter("ayaka", { baseAtk: 100 });
    const testScenario = scenario({
      characters: [...scenario().characters, ayaka],
      effects: [shortQuill],
    });

    expect(
      resolveSelectableEffectsForHit(
        testScenario,
        hit("ayaka-cryo", "ayaka", 5, { attack: cryoAttack }),
      ),
    ).toEqual([]);
  });
});

describe("selected effects and shared snapshots", () => {
  const bennettPeriod = period(
    "bennett-field",
    {
      id: "bennett-atk",
      name: "Inspiration Field",
      application: "selected",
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
    },
    "bennett",
  );
  const snapshot: Snapshot = { id: "pyronado-cast", at: 5, selectedEffectIds: [bennettPeriod.id] };

  it("allows Bennett to be selected for Xiangling or Bennett and omitted for Xingqiu", () => {
    const testScenario = scenario({
      effects: [bennettPeriod],
      hits: [
        hit("xiangling-hit", "xiangling", 6, { selectedEffectIds: [bennettPeriod.id] }),
        hit("xingqiu-hit", "xingqiu", 6),
        hit("bennett-hit", "bennett", 6, { selectedEffectIds: [bennettPeriod.id] }),
      ],
    });

    const results = calculateScenario(testScenario).hits;
    expect(results["xiangling-hit"].nonCritHit).toBe(900);
    expect(results["xingqiu-hit"].nonCritHit).toBe(450);
    expect(results["bennett-hit"].nonCritHit).toBe(800);
  });

  it("reuses one selected snapshot for every linked Pyronado hit", () => {
    const hits = [6, 9, 12].map((at) =>
      hit(`pyronado-${at}`, "xiangling", at, { snapshotId: snapshot.id }),
    );
    const testScenario = scenario({ effects: [bennettPeriod], snapshots: [snapshot], hits });

    const results = calculateScenario(testScenario).hits;
    expect(hits.map(({ id }) => results[id].nonCritHit)).toEqual([900, 900, 900]);

    const edited = { ...testScenario, snapshots: [{ ...snapshot, selectedEffectIds: [] }] };
    const editedResults = calculateScenario(edited).hits;
    expect(hits.map(({ id }) => editedResults[id].nonCritHit)).toEqual([500, 500, 500]);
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
      application: "selected",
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

  it("lets selected Quill read Shenhe's current party-buffed ATK", () => {
    const ayaka = makeCharacter("ayaka", { baseAtk: 100 });
    const testScenario = scenario({
      characters: [...scenario().characters, ayaka],
      effects: [noblesse, quill],
      hits: [hit("ayaka-cryo", "ayaka", 5, { attack: cryoAttack, selectedEffectIds: [quill.id] })],
    });

    expect(calculateScenario(testScenario).hits["ayaka-cryo"].nonCritHit).toBe(660);
    const state = resolveScenarioStateAt(testScenario, 5, "ayaka", [quill.id]);
    const shenhe = state.party.find(({ id }) => id === "shenhe")!;
    expect(resolveStatModifiers(state, shenhe, "atkPercent")).toEqual([
      expect.objectContaining({
        target: "atkPercent",
        value: 0.2,
        label: "noblesse",
      }),
    ]);
  });

  it("keeps Quill selected but excludes it from an ineligible non-Cryo hit", () => {
    const ayaka = makeCharacter("ayaka", { baseAtk: 100 });
    const testScenario = scenario({
      characters: [...scenario().characters, ayaka],
      effects: [noblesse, quill],
      hits: [hit("ayaka-pyro", "ayaka", 5, { selectedEffectIds: [quill.id] })],
    });

    expect(calculateScenario(testScenario).hits["ayaka-pyro"].nonCritHit).toBe(60);
  });
});
