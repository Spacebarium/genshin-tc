import { constant, prod, stat, talent, talentDamageScaling } from "@/engine/expression";
import type { CharacterSheet } from "@/engine/sheets/types";

import type { AttackCategory, AttackDefinition, TalentKey } from "@/engine/types/core";
import { characterText, characters, type CharacterKey } from "@/engine/sheets/generated-data";
import { makeId } from "@/engine/sheets/id";

const key = "bennett" satisfies CharacterKey;
const id = makeId(key);
const data = characters[key];
const text = characterText[key];

let a = 0,
  s = 0,
  b = 0;

const dm = {
  normal: {
    dmg1: data.params.normal[a++],
    dmg2: data.params.normal[a++],
    dmg3: data.params.normal[a++],
    dmg4: data.params.normal[a++],
    dmg5: data.params.normal[a++],
  },
  charged: {
    dmg1: data.params.normal[a++],
    dmg2: data.params.normal[a++],
    stamina: data.params.normal[a++],
  },
  plunge: {
    collision: data.params.normal[a++],
    low: data.params.normal[a++],
    high: data.params.normal[a],
  },
  skill: {
    press: data.params.skill[s++],
    hold1_1: data.params.skill[s++],
    hold1_2: data.params.skill[s++],
    hold2_1: data.params.skill[s++],
    hold2_2: data.params.skill[s++],
    explosion: data.params.skill[s],
    // cd press
    // cd hold1
    // cd hold2
  },
  burst: {
    dmg: data.params.burst[b++],
    healMult: data.params.burst[b++],
    healFlat: data.params.burst[b++],
    atkBonusMult: data.params.burst[b++],
    duration: data.params.burst[b++],
    cd: data.params.burst[b++],
    cost: data.params.burst[b],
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
    baseDamageScalings: [talentDamageScaling("atk", talentKey, data.params[talentKey][param])],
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
    baseDamageScalings: [talentDamageScaling("atk", "skill", data.params.skill[2])],
    baseDamageMultiplier: constant(data.params.c4[0]),
    minConstellation: 4,
  },
] as const satisfies readonly AttackDefinition[];

const effects = [
  {
    id: id("burst_field"),
    name: "Inspiration Field",
    recipient: "onfield",
    duration: data.params.burst[4][1],
    contributions: [
      {
        label: "ATK Bonus",
        target: "flatAtk",
        value: prod(
          stat("effect-owner", "baseAtk"),
          talent("effect-owner", "burst", data.params.burst[3]),
        ),
      },
      {
        minConstellation: 1,
        label: "Additional ATK Bonus",
        target: "flatAtk",
        value: prod(stat("effect-owner", "baseAtk"), constant(data.params.c1[0])),
      },
      {
        minConstellation: 6,
        label: "Pyro DMG Bonus",
        target: "pyroDamageBonus",
        value: constant(data.params.c6[0]),
      },
    ],

    properties: [
      {
        type: "infusion",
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
        value: constant(data.params.c2[1]),
      },
    ],
  },
] as const satisfies CharacterSheet["effects"];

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
    baseDamageScalings: [talentDamageScaling("atk", talent, data.params[talent][paramIndex])],
  };
}
