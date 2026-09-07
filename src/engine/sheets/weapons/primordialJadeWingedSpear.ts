import { at, gte, inputNumber, prod, refinement } from "@/engine/expression";
import { weaponParams, weapons, weaponText, type WeaponKey } from "@/engine/sheets/generated-data";
import { makeId } from "@/engine/sheets/id";
import { makeRefinementParams } from "@/engine/sheets/refinement-params";
import type { WeaponSheet } from "@/engine/sheets/types";
import type { EffectDefinition } from "@/engine/types/core";

const key = "primordialJadeWingedSpear" satisfies WeaponKey;
const id = makeId(key);
const data = weapons[key];
const params = weaponParams[key];
const text = weaponText[key];
const r = makeRefinementParams(params, text);

// weapon-affix-labels.md: Rate -> %1, Rate2 -> %2.
const dm = {
  atkPerStack: r.param(0),
  maxStackCommonDmgBonus: r.param(1),
  maxStacks: 7,
} as const;

const stacks = inputNumber("stacks");
const ref = refinement("effect-owner");

const effects = [
  {
    id: id("passive"),
    name: text.passive.name,
    recipient: "owner",
    inputs: [
      {
        type: "number",
        key: "stacks",
        label: "Stacks",
        min: 0,
        max: dm.maxStacks,
        step: 1,
        defaultValue: 0,
      },
    ],
    contributions: [
      {
        target: "atkPercent",
        value: prod(stacks, at(dm.atkPerStack, ref)),
      },
      {
        target: "commonDamageBonus",
        value: gte(stacks, dm.maxStacks, at(dm.maxStackCommonDmgBonus, ref)),
      },
    ],
  },
] as const satisfies readonly EffectDefinition[];

export const primordialJadeWingedSpearSheet = {
  key,
  data,
  text,
  attacks: [],
  effects,
} as const satisfies WeaponSheet;
