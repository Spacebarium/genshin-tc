import { constant, prod, stat, talent, talentDamageScaling } from "@/engine/expression";
import type { CharacterSheet } from "@/engine/sheets/types";

import type { AttackCategory, AttackDefinition, TalentKey } from "@/engine/types/core";
import { characterText, characters, type CharacterKey } from "@/engine/sheets/generated-data";

const key = "bennett" satisfies CharacterKey;
const data = characters[key];
const text = characterText[key];

function attack(
  name: string | null,
  category: AttackCategory,
  talent: TalentKey,
  paramIndex: number,
  variant?: string,
): AttackDefinition {
  if (name === null) {
    throw new Error(`Missing Bennett attack name`);
  }

  return {
    id: [key, talent, paramIndex, variant].filter((part) => part !== undefined).join(":"),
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

const attacks: readonly AttackDefinition[] = [
  attack(text.normal.params[0], "normal", "normal", 0),
  attack(text.normal.params[1], "normal", "normal", 1),
  attack(text.normal.params[2], "normal", "normal", 2),
  attack(text.normal.params[3], "normal", "normal", 3),
  attack(text.normal.params[4], "normal", "normal", 4),
  attack("Charged Attack DMG (1)", "charged", "normal", 5),
  attack("Charged Attack DMG (2)", "charged", "normal", 6),
  attack(text.normal.params[8], "plunge", "normal", 8),
  attack("Low Plunge DMG", "plunge", "normal", 9),
  attack("High Plunge DMG", "plunge", "normal", 10),

  attack("Press DMG", "skill", "skill", 0),
  attack("Charge Level 1 DMG (1)", "skill", "skill", 1),
  attack("Charge Level 1 DMG (2)", "skill", "skill", 2),
  attack("Charge Level 2 DMG (1)", "skill", "skill", 3),
  attack("Charge Level 2 DMG (2)", "skill", "skill", 4),
  attack(text.skill.params[5], "skill", "skill", 5),

  attack(text.burst.params[0], "burst", "burst", 0),
  {
    id: "bennett-c4-additional-attack",
    name: `${text.c4.name} DMG`,
    element: "pyro",
    category: "skill",
    damageFormula: { type: "standard" },
    baseDamageScalings: [talentDamageScaling("atk", "skill", data.params.skill[2])],
    formulaModifiers: {
      baseDamageMultiplier: constant(data.params.c4[0]),
    },
  },
];

const effects = [
  {
    id: "bennett-inspiration-field",
    name: "Inspiration Field",
    application: "selected",
    contributions: [
      {
        id: "bennett-inspiration-field-atk",
        label: "ATK Bonus",
        target: "flatAtk",
        value: prod(
          stat("effect-owner", "baseAtk"),
          talent("effect-owner", "burst", data.params.burst[3]),
        ),
      },
    ],
    timing: {
      applicationInterval: 1,
      grantedDuration: 2.1,
      hitlagExtendable: true,
    },
  },
  {
    id: "bennett-c1-grand-expectation",
    name: text.c1.name,
    application: "selected",
    contributions: [
      {
        id: "bennett-c1-grand-expectation-atk",
        label: "Additional ATK Bonus",
        target: "flatAtk",
        value: prod(stat("effect-owner", "baseAtk"), constant(data.params.c1[0])),
      },
    ],
  },
  {
    id: "bennett-c2-impasse-conqueror",
    name: text.c2.name,
    application: "owner",
    contributions: [
      {
        id: "bennett-c2-impasse-conqueror-energy-recharge",
        label: "Energy Recharge",
        target: "energyRecharge",
        value: constant(data.params.c2[1]),
      },
    ],
  },
  {
    id: "bennett-c6-fire-ventures-with-me",
    name: text.c6.name,
    application: "selected",
    contributions: [
      {
        id: "bennett-c6-fire-ventures-with-me-pyro-damage",
        label: "Pyro DMG Bonus",
        target: "pyroDamageBonus",
        value: constant(data.params.c6[0]),
      },
    ],
    properties: [{ type: "infusion", element: "pyro" }],
  },
] as const satisfies CharacterSheet["effects"];

export const bennettSheet = {
  key,
  data,
  text,
  attacks,
  effects,
} as const satisfies CharacterSheet;
