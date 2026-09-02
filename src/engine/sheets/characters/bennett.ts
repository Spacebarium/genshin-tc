import characterText from "@/engine/generated/character-text.json";
import characters from "@/engine/generated/characters.json";
import type { CharacterSheet } from "@/engine/sheets/types";
import type { GeneratedCharacterData } from "@/engine/types/character-data";
import type { GeneratedCharacterText } from "@/engine/types/character-text";
import type {
  AttackCategory,
  AttackDefinition,
  BaseDamageScaling,
  TalentKey,
} from "@/engine/types/core";

const data = characters.bennett as GeneratedCharacterData;
const text = characterText.bennett as GeneratedCharacterText;

function talentScaling(
  stat: BaseDamageScaling["stat"],
  talent: TalentKey,
  values: readonly number[],
): BaseDamageScaling {
  return {
    stat,
    multiplier: {
      type: "product",
      factors: [{ type: "talent", subject: "damage-owner", talent, values }],
    },
  };
}

function attack(
  id: string,
  name: string,
  category: AttackCategory,
  talent: TalentKey,
  paramIndex: number,
): AttackDefinition {
  return {
    id: `bennett-${id}`,
    name,
    element:
      category === "normal" || category === "charged" || category === "plunge"
        ? "physical"
        : "pyro",
    category,
    damageFormula: { type: "standard" },
    baseDamageScalings: [talentScaling("atk", talent, data.params[talent][paramIndex])],
  };
}

const attacks: readonly AttackDefinition[] = [
  attack("normal-1", text.normal.params[0]!, "normal", "normal", 0),
  attack("normal-2", text.normal.params[1]!, "normal", "normal", 1),
  attack("normal-3", text.normal.params[2]!, "normal", "normal", 2),
  attack("normal-4", text.normal.params[3]!, "normal", "normal", 3),
  attack("normal-5", text.normal.params[4]!, "normal", "normal", 4),
  attack("charged-1", "Charged Attack 1-Hit DMG", "charged", "normal", 5),
  attack("charged-2", "Charged Attack 2-Hit DMG", "charged", "normal", 6),
  attack("plunge", text.normal.params[8]!, "plunge", "normal", 8),
  attack("low-plunge", "Low Plunge DMG", "plunge", "normal", 9),
  attack("high-plunge", "High Plunge DMG", "plunge", "normal", 10),

  attack("skill-press", "Press DMG", "skill", "skill", 0),
  attack("skill-charge-1-hit-1", "Charge Level 1 1-Hit DMG", "skill", "skill", 1),
  attack("skill-charge-1-hit-2", "Charge Level 1 2-Hit DMG", "skill", "skill", 2),
  attack("skill-charge-2-hit-1", "Charge Level 2 1-Hit DMG", "skill", "skill", 3),
  attack("skill-charge-2-hit-2", "Charge Level 2 2-Hit DMG", "skill", "skill", 4),
  attack("skill-charge-2-explosion", text.skill.params[5]!, "skill", "skill", 5),

  attack("burst", text.burst.params[0]!, "burst", "burst", 0),
  {
    id: "bennett-c4-additional-attack",
    name: `${text.c4.name} Additional Attack DMG`,
    element: "pyro",
    category: "skill",
    damageFormula: { type: "standard" },
    baseDamageScalings: [talentScaling("atk", "skill", data.params.skill[2])],
    formulaModifiers: {
      baseDamageMultiplier: { type: "constant", value: data.params.c4[0] },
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
        value: {
          type: "product",
          factors: [
            { type: "stat", subject: "effect-owner", stat: "baseAtk" },
            {
              type: "talent",
              subject: "effect-owner",
              talent: "burst",
              values: data.params.burst[3],
            },
          ],
        },
      },
    ],
    timing: { grantedDuration: data.params.burst[4][1] },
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
        value: {
          type: "product",
          factors: [
            { type: "stat", subject: "effect-owner", stat: "baseAtk" },
            { type: "constant", value: data.params.c1[0] },
          ],
        },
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
        value: { type: "constant", value: data.params.c2[1] },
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
        value: { type: "constant", value: data.params.c6[0] },
      },
    ],
    properties: [{ type: "infusion", element: "pyro" }],
  },
] as const satisfies CharacterSheet["effects"];

export const bennettSheet = {
  key: "bennett",
  data,
  text,
  attacks,
  effects,
} as const satisfies CharacterSheet;
