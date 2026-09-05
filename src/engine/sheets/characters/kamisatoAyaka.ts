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

const key = "kamisatoAyaka" satisfies CharacterKey;
const id = makeId(key);
const data = characters[key];
const params = characterParams[key];
const text = characterText[key];
const p = makeTalentParams(params, text);
const atk = makeAttackHelpers(id, data);

const dm = {
  normal: p.normal([0, 1, 2, 3, 4]),
} as const;
