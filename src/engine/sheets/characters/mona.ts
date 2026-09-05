import { constant } from "@/engine/expression";
import { characterText, characters, type CharacterKey } from "@/engine/sheets/generated-data";
import { makeId } from "@/engine/sheets/id";
import type { CharacterSheet } from "@/engine/sheets/types";

const key = "mona" satisfies CharacterKey;
const id = makeId(key);

const effects = [
  {
    id: id("omen"),
    name: "Omen",
    recipient: "party",
    contributions: [
      {
        label: "C4 CRIT Rate",
        target: "critRate",
        value: constant(0.15),
        minConstellation: 4,
      },
      {
        label: "C4 Hexerei CRIT DMG",
        target: "critDamage",
        value: constant(0.15),
        minConstellation: 4,
        appliesTo: {
          characterGroups: ["hexerei"],
        },
      },
    ],
  },
] as const satisfies CharacterSheet["effects"];

export const monaSheet = {
  key,
  data: characters[key],
  text: characterText[key],
  attacks: [],
  effects,
} as const satisfies CharacterSheet;
