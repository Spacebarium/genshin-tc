import { makeCharacter } from "@/engine/testing/make-character";
import type { Attack } from "@/engine/types/core";
import type { Hit, Scenario } from "@/engine/scenario/types";

const pyronado: Attack = {
  definition: {
    id: "prototype-pyronado",
    name: "Pyronado",
    element: "pyro",
    category: "burst",
    damageFormula: { type: "standard" },
    baseDamageScalings: [{ stat: "atk", multiplier: { type: "constant", value: 1.8 } }],
  },
  element: "pyro",
  inputs: {},
};

function pyronadoHit(at: number): Hit {
  return {
    id: `pyronado-${at}`,
    ownerId: "xiangling",
    at,
    attack: pyronado,
    snapshotId: "pyronado-cast",
    selectedEffectIds: at === 6 ? ["bennett-field-period"] : [],
  };
}

export const prototypeScenario: Scenario = {
  duration: 15,
  characters: [
    makeCharacter("bennett", {
      baseAtk: 865,
      critRate: 0.45,
      critDamage: 0.9,
      energyRecharge: 2.1,
    }),
    makeCharacter("xiangling", {
      baseAtk: 920,
      critRate: 0.62,
      critDamage: 1.24,
      pyroDamageBonus: 0.466,
      em: 180,
    }),
  ],
  onField: [{ from: 0, characterId: "xiangling" }],
  hits: [pyronadoHit(6), pyronadoHit(9), pyronadoHit(12)],
  snapshots: [{ id: "pyronado-cast", at: 5, selectedEffectIds: ["bennett-field-period"] }],
  effects: [
    {
      id: "bennett-field-period",
      providerId: "bennett",
      startsAt: 2,
      endsAt: 8,
      definition: {
        id: "prototype-bennett-field",
        name: "Inspiration Field",
        application: "selected",
        contributions: [
          {
            id: "inspiration-atk",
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
        ],
      },
      inputs: {},
    },
  ],
  transformativeReactions: [],
  specialReactionProcs: [],
  enemy: { level: 90, resistances: { pyro: 0.1 } },
};
