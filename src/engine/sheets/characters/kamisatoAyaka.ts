import { constant, prod, stat, talent, talentDamageScaling } from "@/engine/expression";
import type { CharacterSheet } from "@/engine/sheets/types";

import type { AttackCategory, AttackDefinition, TalentKey } from "@/engine/types/core";
import { characterText, characters, type CharacterKey } from "@/engine/sheets/generated-data";
import { makeId } from "@/engine/sheets/id";

const key = "kamisatoAyaka" satisfies CharacterKey;
const id = makeId(key);
const data = characters[key];
const text = characterText[key];

const dm = {
  normal
} as const;