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
    baseDamageScalings: [{ stat: "atk", multiplier: 1.8 }],
  },
  inputs: {},
};

function pyronadoHit(at: number): Hit {
  return {
    id: `pyronado-${at}`,
    at,
    attack: pyronado,
    snapshotId: "pyronado-cast",
  };
}

export const prototypeScenario: Scenario = {
  duration: 15,
  characters: {
    bennett: {
      build: makeCharacter("bennett", {
        baseAtk: 865,
        critRate: 0.45,
        critDamage: 0.9,
        energyRecharge: 2.1,
      }),
      hits: [],
      snapshots: [],
      effects: [
        {
          id: "bennett-field-period",
          startsAt: 2,
          endsAt: 8,
          definition: {
            id: "prototype-bennett-field",
            name: "Inspiration Field",
            recipient: "onfield",
            contributions: [
              {
                label: "Inspiration Field",
                target: "flatAtk",
                value: {
                  type: "product",
                  values: [{ type: "stat", subject: "effect-owner", stat: "baseAtk" }, 0.8],
                },
              },
            ],
            timing: {
              applicationInterval: 1,
              applicationOffset: 0,
              grantDuration: 2.1,
            },
          },
          inputs: {},
        },
      ],
      transformativeReactions: [],
    },
    xiangling: {
      build: makeCharacter("xiangling", {
        baseAtk: 920,
        critRate: 0.62,
        critDamage: 1.24,
        pyroDamageBonus: 0.466,
        em: 180,
      }),
      hits: [pyronadoHit(6), pyronadoHit(9), pyronadoHit(12)],
      snapshots: [{ id: "pyronado-cast", at: 5 }],
      effects: [],
      transformativeReactions: [],
    },
  },
  globalEffects: [],
  specialReactionProcs: [],
  onField: [{ from: 0, character: "xiangling" }],
  enemy: { level: 90, resistances: { pyro: 0.1 } },
};
