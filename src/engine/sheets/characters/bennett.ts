import { constant, prod, stat, talent, talentDamageScaling } from "@/engine/expression";
import type { CharacterSheet } from "@/engine/sheets/types";

import type { AttackCategory, AttackDefinition, EffectDefinition, TalentKey } from "@/engine/types/core";
import {
  characterParams,
  characterText,
  characters,
  type CharacterKey,
} from "@/engine/sheets/generated-data";
import { makeId } from "@/engine/sheets/id";

const key = "bennett" satisfies CharacterKey;
const id = makeId(key);
const data = characters[key];
const params = characterParams[key];
const text = characterText[key];

let a = 0,
  s = 0,
  b = 0;

const dm = {
  normal: {
    dmg1: params.normal[a++],
    dmg2: params.normal[a++],
    dmg3: params.normal[a++],
    dmg4: params.normal[a++],
    dmg5: params.normal[a++],
  },
  charged: {
    dmg1: params.normal[a++],
    dmg2: params.normal[a++],
    stamina: params.normal[a++],
  },
  plunge: {
    collision: params.normal[a++],
    low: params.normal[a++],
    high: params.normal[a],
  },
  skill: {
    press: params.skill[s++],
    hold1_1: params.skill[s++],
    hold1_2: params.skill[s++],
    hold2_1: params.skill[s++],
    hold2_2: params.skill[s++],
    explosion: params.skill[s],
    // cd press
    // cd hold1
    // cd hold2
  },
  burst: {
    dmg: params.burst[b++],
    healMult: params.burst[b++],
    healFlat: params.burst[b++],
    atkBonusMult: params.burst[b++],
    duration: params.burst[b++][0],
    cd: params.burst[b++][0],
    cost: params.burst[b][0],
  },
  c1: {
    addlAtkBonusMult: params.c1[0],
  },
  c2: {
    er: params.c2[1],
  },
  c4: {
    dmg: params.c4[0],
  },
  c6: {
    pyroDmgBonus: params.c6[0],
  },
} as const;

function atk(
  attackId: string,
  attackCategory: AttackCategory,
  talentKey: TalentKey,
  param: number,
  name?: string,
): AttackDefinition {
  return {
    id: id(attackId),
    name: name ?? text[talentKey].params[param]!,
    element: ["normal", "charged", "plunge"].includes(attackCategory) ? "physical" : "pyro",
    category: attackCategory,
    damageFormula: { type: "standard" },
    baseDamageScalings: [talentDamageScaling("atk", talentKey, params[talentKey][param])],
  };
}

const attacks = [
  attack("n1", text.normal.params[0], "normal", "normal", 0),
  attack("n2", text.normal.params[1], "normal", "normal", 1),
  attack("n3", text.normal.params[2], "normal", "normal", 2),
  attack("n4", text.normal.params[3], "normal", "normal", 3),
  attack("n5", text.normal.params[4], "normal", "normal", 4),
  attack("ca_1", "Charged Attack DMG (1)", "charged", "normal", 5),
  attack("ca_2", "Charged Attack DMG (2)", "charged", "normal", 6),
  attack("plunge", text.normal.params[8], "plunge", "normal", 8),
  attack("plunge_low", "Low Plunge DMG", "plunge", "normal", 9),
  attack("plunge_high", "High Plunge DMG", "plunge", "normal", 10),

  attack("skill_press", "Press DMG", "skill", "skill", 0),
  attack("skill_hold1_1", "Charge Level 1 DMG (1)", "skill", "skill", 1),
  attack("skill_hold1_2", "Charge Level 1 DMG (2)", "skill", "skill", 2),
  attack("skill_hold2_1", "Charge Level 2 DMG (1)", "skill", "skill", 3),
  attack("skill_hold2_2", "Charge Level 2 DMG (2)", "skill", "skill", 4),
  attack("skill_explosion", text.skill.params[5], "skill", "skill", 5),

  attack("burst", text.burst.params[0], "burst", "burst", 0),
  {
    id: id("c4_dmg"),
    name: `${text.c4.name} DMG`,
    element: "pyro",
    category: "skill",
    damageFormula: { type: "standard" },
    baseDamageScalings: [talentDamageScaling("atk", "skill", dm.skill.hold1_2)],
    baseDamageMultiplier: constant(dm.c4.dmg),
    minConstellation: 4,
  },
] as const satisfies readonly AttackDefinition[];

const effects = [
  {
    id: id("burst_field"),
    name: "Inspiration Field",
    recipient: "onfield",
    duration: dm.burst.duration,
    contributions: [
      {
        label: "ATK Bonus",
        target: "flatAtk",
        value: prod(
          stat("effect-owner", "baseAtk"),
          talent("effect-owner", "burst", dm.burst.atkBonusMult),
        ),
      },
      {
        minConstellation: 1,
        label: "Additional ATK Bonus",
        target: "flatAtk",
        value: prod(stat("effect-owner", "baseAtk"), constant(dm.c1.addlAtkBonusMult)),
      },
      {
        minConstellation: 6,
        label: "Pyro DMG Bonus",
        target: "pyroDamageBonus",
        value: constant(dm.c6.pyroDmgBonus),
      },
    ],

    elementOverrides: [
      {
        element: "pyro",
        minConstellation: 6,
      },
    ],
    timing: {
      applicationInterval: 1,
      applicationOffset: 0,
      grantDuration: 2.1,
    },
  },
  {
    id: id("c2_er"),
    name: text.c2.name,
    recipient: "owner",
    minConstellation: 2,
    contributions: [
      {
        label: "Energy Recharge",
        target: "energyRecharge",
        value: constant(dm.c2.er),
      },
    ],
  },
] as const satisfies EffectDefinition[];

export const bennettSheet = {
  key,
  data,
  text,
  attacks,
  effects,
} as const satisfies CharacterSheet;

function attack(
  attackId: string,
  name: string | null,
  category: AttackCategory,
  talent: TalentKey,
  paramIndex: number,
): AttackDefinition {
  if (name === null) {
    throw new Error(`Missing Bennett attack name`);
  }

  return {
    id: id(attackId),
    name,
    element:
      category === "normal" || category === "charged" || category === "plunge"
        ? "physical"
        : "pyro",
    category,
    damageFormula: { type: "standard" },
    baseDamageScalings: [talentDamageScaling("atk", talent, params[talent][paramIndex])],
  };
}
