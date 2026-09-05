import { constant, prod, stat, talent, talentDamageScaling } from "@/engine/expression";
import { makeAttackHelpers, normalAttacks, plungeAttacks } from "@/engine/sheets/attack-helpers";
import {
  characterParams,
  characterText,
  characters,
  type CharacterKey,
} from "@/engine/sheets/generated-data";
import { makeId } from "@/engine/sheets/id";
import { makeTalentParams } from "@/engine/sheets/talent-params";
import type { CharacterSheet } from "@/engine/sheets/types";
import type { AttackDefinition, EffectDefinition } from "@/engine/types/core";

const key = "bennett" satisfies CharacterKey;
const id = makeId(key);
const data = characters[key];
const params = characterParams[key];
const text = characterText[key];
const p = makeTalentParams(params, text);
const atk = makeAttackHelpers({ id, element: data.element, weaponType: data.weaponType });

const dm = {
  normal: p.normal.take(5),
  charged: {
    dmg1: p.normal.next(),
    dmg2: p.normal.next(),
    stamina: p.normal.next().value[0],
  },
  plunge: p.normal.takePlunge(),
  skill: {
    press: p.skill.next(),
    hold1_1: p.skill.next(),
    hold1_2: p.skill.next(),
    hold2_1: p.skill.next(),
    hold2_2: p.skill.next(),
    explosion: p.skill.next(),
    // cd press
    // cd hold1
    // cd hold2
  },
  burst: {
    dmg: p.burst.next(),
    healMult: p.burst.next().value,
    healFlat: p.burst.next().value,
    atkBonusMult: p.burst.next().value,
    duration: p.burst.next().value[0],
    cd: p.burst.next().value[0],
    cost: p.burst.next().value[0],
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

const attacks = [
  ...normalAttacks(atk, dm.normal),

  atk.charged("ca_1", dm.charged.dmg1, { name: `${dm.charged.dmg1.name} (1)` }),
  atk.charged("ca_2", dm.charged.dmg2, { name: `${dm.charged.dmg2.name} (2)` }),

  ...plungeAttacks(atk, dm.plunge),

  atk.skill("skill_press", dm.skill.press, { name: "Press DMG" }),
  atk.skill("skill_hold1_1", dm.skill.hold1_1, { name: `${dm.skill.hold1_1.name} (1)` }),
  atk.skill("skill_hold1_2", dm.skill.hold1_2, { name: `${dm.skill.hold1_2.name} (2)` }),
  atk.skill("skill_hold2_1", dm.skill.hold2_1, { name: `${dm.skill.hold2_1.name} (1)` }),
  atk.skill("skill_hold2_2", dm.skill.hold2_2, { name: `${dm.skill.hold2_2.name} (2)` }),
  atk.skill("skill_explosion", dm.skill.explosion),

  atk.burst("burst", dm.burst.dmg),
  {
    id: id("c4_dmg"),
    name: `${text.c4.name} DMG`,
    element: data.element,
    category: "skill",
    damageFormula: { type: "standard" },
    baseDamageScalings: [talentDamageScaling("atk", "skill", dm.skill.hold1_2.value)],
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
    elementOverrides: [{ element: "pyro", minConstellation: 6 }],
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
