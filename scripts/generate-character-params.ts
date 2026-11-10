import fs from "node:fs/promises";
import path from "node:path";
import stringify from "json-stringify-pretty-compact";

import type {
  GeneratedCharacterParams,
  GeneratedCharacterParamsDatabase,
} from "@/engine/types/character-params";
import type {
  GeneratedCharacterText,
  GeneratedCharacterTextDatabase,
  GeneratedTalentText,
} from "@/engine/types/character-text";

import {
  getCharacterGenerationEntries,
  type CharacterIdentity,
} from "./datamine/character-generation";
import { getProudSkillName, getSkillText, getTalentName } from "./datamine/character-text";
import {
  getInherentProudSkillGroupIds,
  getProudSkillParams,
  getSkillParams,
  getSpecialProudSkillGroupIds,
  getTalentParams,
  loadCharacterKitDatamine,
  type CharacterKitDatamine,
  type RawSkillDepot,
} from "./datamine/load-character-kit-data";
import { readJson } from "./datamine/utils";
import { loadTextMap } from "./load-text-map";

type RawCharacter = CharacterIdentity;

const [rawCharacters, textMap, kitDatamine] = await Promise.all([
  readJson<RawCharacter[]>("AvatarExcelConfigData.json"),
  loadTextMap(),
  loadCharacterKitDatamine(),
]);

function buildParams(
  datamine: CharacterKitDatamine,
  depot: RawSkillDepot,
): GeneratedCharacterParams {
  const normalId = depot.skills[0];
  const skillId = depot.skills[1];
  // if have proudSkillGroupId == alt sprint (for now at least)
  const sprintId = datamine.skills.get(depot.skills[2])?.proudSkillGroupId
    ? depot.skills[2]
    : undefined;
  const passiveIds = getInherentProudSkillGroupIds(depot);
  const specialPassiveIds = getSpecialProudSkillGroupIds(depot);
  if (specialPassiveIds.length > 1) {
    throw new Error(`Expected at most one special passive for skill depot ${depot.id}`);
  }
  const [c1, c2, c3, c4, c5, c6] = depot.talents;

  return {
    normal: getSkillParams(datamine, normalId),
    skill: getSkillParams(datamine, skillId),
    burst: getSkillParams(datamine, depot.energySkill),
    ...(sprintId ? { sprint: getSkillParams(datamine, sprintId).map((param) => param[1]!) } : {}),
    ...(passiveIds[0] ? { passive1: getProudSkillParams(datamine, passiveIds[0]) } : {}),
    ...(passiveIds[1] ? { passive2: getProudSkillParams(datamine, passiveIds[1]) } : {}),
    ...(passiveIds[2] ? { passive3: getProudSkillParams(datamine, passiveIds[2]) } : {}),
    ...(specialPassiveIds[0]
      ? { specialPassive: getProudSkillParams(datamine, specialPassiveIds[0]) }
      : {}),
    c1: getTalentParams(datamine, c1),
    c2: getTalentParams(datamine, c2),
    c3: getTalentParams(datamine, c3),
    c4: getTalentParams(datamine, c4),
    c5: getTalentParams(datamine, c5),
    c6: getTalentParams(datamine, c6),
  };
}

let skippedTextParamReferences = 0;

function buildSkillText(
  datamine: CharacterKitDatamine,
  skillId: number,
  paramCount: number,
): GeneratedTalentText {
  const result = getSkillText(datamine, textMap, skillId, paramCount);
  skippedTextParamReferences += result.skippedParamReferences;
  return result.text;
}

function buildCharacterText(
  character: RawCharacter,
  depot: RawSkillDepot,
  params: GeneratedCharacterParams,
): GeneratedCharacterText {
  const normalId = depot.skills[0];
  const skillId = depot.skills[1];
  const sprintId = depot.skills[2] || undefined;
  const passiveIds = getInherentProudSkillGroupIds(depot);
  const specialPassiveIds = getSpecialProudSkillGroupIds(depot);
  const [c1, c2, c3, c4, c5, c6] = depot.talents;

  return {
    name: textMap[character.nameTextMapHash]!,
    normal: buildSkillText(kitDatamine, normalId, params.normal.length),
    skill: buildSkillText(kitDatamine, skillId, params.skill.length),
    burst: buildSkillText(kitDatamine, depot.energySkill, params.burst.length),
    ...(sprintId && params.sprint
      ? { sprint: buildSkillText(kitDatamine, sprintId, params.sprint.length) }
      : {}),
    ...(passiveIds[0] ? { passive1: getProudSkillName(kitDatamine, textMap, passiveIds[0]) } : {}),
    ...(passiveIds[1] ? { passive2: getProudSkillName(kitDatamine, textMap, passiveIds[1]) } : {}),
    ...(passiveIds[2] ? { passive3: getProudSkillName(kitDatamine, textMap, passiveIds[2]) } : {}),
    ...(specialPassiveIds[0]
      ? { specialPassive: getProudSkillName(kitDatamine, textMap, specialPassiveIds[0]) }
      : {}),
    c1: getTalentName(kitDatamine, textMap, c1),
    c2: getTalentName(kitDatamine, textMap, c2),
    c3: getTalentName(kitDatamine, textMap, c3),
    c4: getTalentName(kitDatamine, textMap, c4),
    c5: getTalentName(kitDatamine, textMap, c5),
    c6: getTalentName(kitDatamine, textMap, c6),
  };
}

function validateActiveTalentText(
  key: string,
  talentKey: "normal" | "skill" | "burst" | "sprint",
  params: GeneratedCharacterParams,
  text: GeneratedCharacterText,
): void {
  const numericTalent = params[talentKey];
  const talentText = text[talentKey];
  if ((numericTalent === undefined) !== (talentText === undefined)) {
    throw new Error(`Generated ${key}.${talentKey} optional fields do not match`);
  }
  if (!numericTalent || !talentText) return;
  if (!talentText.name) throw new Error(`Generated ${key}.${talentKey} has no name`);
  if (numericTalent.length !== talentText.params.length) {
    throw new Error(`Generated ${key}.${talentKey} parameter counts do not match`);
  }
}

function validateCharacterText(
  key: string,
  params: GeneratedCharacterParams,
  text: GeneratedCharacterText,
): void {
  if (!text.name) throw new Error(`Generated character text ${key} has no name`);

  for (const talentKey of ["normal", "skill", "burst", "sprint"] as const) {
    validateActiveTalentText(key, talentKey, params, text);
  }

  for (const namedKey of ["passive1", "passive2", "passive3", "specialPassive"] as const) {
    if ((params[namedKey] === undefined) !== (text[namedKey] === undefined)) {
      throw new Error(`Generated ${key}.${namedKey} optional fields do not match`);
    }
  }

  if (text.specialPassive && !text.specialPassive.name) {
    throw new Error(`Generated ${key}.specialPassive has no name`);
  }
  for (const constellationKey of ["c1", "c2", "c3", "c4", "c5", "c6"] as const) {
    if (!text[constellationKey].name) {
      throw new Error(`Generated ${key}.${constellationKey} has no name`);
    }
  }
}

const artifacts = getCharacterGenerationEntries(rawCharacters, textMap).map(
  ({ key, character, depotId }) => {
    try {
      const depot = kitDatamine.skillDepots.get(depotId);
      if (!depot) throw new Error(`Missing AvatarSkillDepotExcelConfigData.json[id=${depotId}]`);
      const params = buildParams(kitDatamine, depot);
      const text = buildCharacterText(character, depot, params);
      validateCharacterText(key, params, text);
      return { key, params, text };
    } catch (cause) {
      throw new Error(
        `Failed to generate ${textMap[character.nameTextMapHash] ?? key} (${key}; avatar ${
          character.id
        }; skill depot ${depotId}): ${cause instanceof Error ? cause.message : String(cause)}`,
        { cause },
      );
    }
  },
);

const generatedParams: GeneratedCharacterParamsDatabase = Object.fromEntries(
  artifacts.map(({ key, params }) => [key, params]),
);
const generatedText: GeneratedCharacterTextDatabase = Object.fromEntries(
  artifacts.map(({ key, text }) => [key, text]),
);

const paramsOutputPath = path.resolve("src/engine/generated/character-params.json");
const textOutputPath = path.resolve("src/engine/generated/character-text.json");
await fs.mkdir(path.dirname(paramsOutputPath), { recursive: true });
await Promise.all([
  fs.writeFile(paramsOutputPath, stringify(generatedParams), "utf8"),
  fs.writeFile(textOutputPath, stringify(generatedText), "utf8"),
]);

if (skippedTextParamReferences > 0) {
  console.log(
    `Skipped ${skippedTextParamReferences} TextMap parameter references outside generated numeric arrays`,
  );
}
