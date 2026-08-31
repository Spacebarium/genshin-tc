import { makeCharacter } from "@/engine/testing/make-character";
import type { AttackDefinition } from "@/engine/types/core";
import type { EffectSpan, Scenario, ScenarioAttack } from "@/engine/scenario/types";

const pyronado: AttackDefinition = {
  id: "prototype-pyronado",
  name: "Pyronado",
  element: "pyro",
  category: "burst",
  damageFormula: { type: "standard" },
  baseDamageScalings: [{ stat: "atk", multiplier: { type: "constant", value: 1.8 } }],
};

function pyronadoHit(at: number): ScenarioAttack {
  return {
    definition: pyronado,
    at,
    captureAt: 5,
    element: "pyro",
    inputs: {},
  };
}

const bennettField: EffectSpan = {
  startsAt: 2,
  endsAt: 8,
  definition: {
    id: "prototype-bennett-field",
    name: "Inspiration Field",
    recipientScope: "all-party-members",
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
};

export const prototypeScenario: Scenario = {
  characters: [
    {
      character: makeCharacter("bennett", {
        baseAtk: 865,
        critRate: 0.45,
        critDamage: 0.9,
        energyRecharge: 2.1,
      }),
      attacks: [],
      transformativeReactions: [],
      effects: [bennettField],
    },
    {
      character: makeCharacter("xiangling", {
        baseAtk: 920,
        critRate: 0.62,
        critDamage: 1.24,
        pyroDamageBonus: 0.466,
        em: 180,
      }),
      attacks: [pyronadoHit(6), pyronadoHit(9), pyronadoHit(12)],
      transformativeReactions: [],
      effects: [],
    },
  ],
  teamEffects: [],
  specialReactionProcs: [],
  enemy: {
    level: 90,
    resistances: { pyro: 0.1 },
  },
};
