import { getElementDamageBonusProperty } from "@/engine/calculation/character-properties";
import { ELEMENTAL_DAMAGE_ELEMENTS } from "@/engine/constants/elements";
import { at, eq, refinement, selected } from "@/engine/expression";
import { weaponParams, weapons, weaponText, type WeaponKey } from "@/engine/sheets/generated-data";
import { makeId } from "@/engine/sheets/id";
import { makeRefinementParams } from "@/engine/sheets/refinement-params";
import type { WeaponSheet } from "@/engine/sheets/types";
import type { EffectDefinition } from "@/engine/types/core";

const key = "theWidsith" satisfies WeaponKey;
const id = makeId(key);
const data = weapons[key];
const params = weaponParams[key];
const text = weaponText[key];
const r = makeRefinementParams(params, text);

// weapon-affix-labels.md:
// AttackUp -> %1, Actor_ElementAddDelta -> %2, ElemMastery -> %3,
// Time -> %4, CDTime -> %5.
const dm = {
  atkBonus: r.param(0),
  elementalDmgBonus: r.param(1),
  emBonus: r.param(2),
  duration: r.param(3)[1],
} as const;

const debut = selected("debut");
const ref = refinement("effect-owner");

const effects = [
  {
    id: id("debut"),
    name: text.passive.name,
    recipient: "owner",
    duration: dm.duration,
    inputs: [
      {
        type: "select",
        key: "debut",
        label: "Debut",
        options: [
          { value: "recitative", label: "Recitative" },
          { value: "aria", label: "Aria" },
          { value: "interlude", label: "Interlude" },
        ],
      },
    ],
    contributions: [
      {
        target: "atkPercent",
        value: eq(debut, "recitative", at(dm.atkBonus, ref)),
      },
      ...ELEMENTAL_DAMAGE_ELEMENTS.map((element) => ({
        target: getElementDamageBonusProperty(element),
        value: eq(debut, "aria", at(dm.elementalDmgBonus, ref)),
      })),
      {
        target: "em",
        value: eq(debut, "interlude", at(dm.emBonus, ref)),
      },
    ],
  },
] as const satisfies readonly EffectDefinition[];

export const theWidsithSheet = {
  key,
  data,
  text,
  attacks: [],
  effects,
} as const satisfies WeaponSheet;
