import fs from "node:fs/promises";
import path from "node:path";
import stringify from "json-stringify-pretty-compact";

import type {
  GeneratedCharacterData,
  GeneratedCharacterDatabase,
  GeneratedCharacterParams,
} from "@/engine/types/character-data";
import type {
  GeneratedCharacterText,
  GeneratedCharacterTextDatabase,
  GeneratedTalentText,
} from "@/engine/types/character-text";
import type { WeaponType } from "@/engine/types/core";

import { FIGHT_PROP_MAP } from "./datamine/fight-prop-map";
import {
  getOptionalProudSkillName,
  getProudSkillName,
  getSkillText,
  getTalentName,
} from "./datamine/character-text";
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
import { loadAvatarGrowCurves, type GrowCurves } from "./datamine/load-grow-curves";
import { nameToKey, readJson } from "./datamine/utils";
import { loadTextMap } from "./load-text-map";

const TRAVELER_ID_MAP = {
  10000005: "aether",
  10000007: "lumine",
} as const;

const ID_BLACKLIST = [
  10000117, // manekin
  10000118,
  10000134, // tps
  10000135,
];

/**
 * animegamedata2 candSkillDepotIds layout currently used by GO:
 *
 * [
 *   unused,
 *   pyro,
 *   hydro,
 *   anemo,
 *   cryo,
 *   geo,
 *   electro,
 *   dendro,
 * ]
 */
const TRAVELER_DEPOT_INDEX = {
  pyro: 1,
  hydro: 2,
  anemo: 3,
  cryo: 4,
  geo: 5,
  electro: 6,
  dendro: 7,
} as const;

type TravelerElement = keyof typeof TRAVELER_DEPOT_INDEX;

type RawCharacter = {
  id: number;
  nameTextMapHash: number;
  weaponType: string;

  avatarPromoteId: number;

  skillDepotId?: number;
  candSkillDepotIds?: number[];

  hpBase: number;
  attackBase: number;
  defenseBase: number;

  critical: number;
  criticalHurt: number;
  chargeEfficiency: number;
  elementMastery?: number;

  propGrowCurves: {
    type: string;
    growCurve: string;
  }[];
};

const WEAPON_TYPE_MAP: Record<string, WeaponType> = {
  WEAPON_SWORD_ONE_HAND: "sword",
  WEAPON_CLAYMORE: "claymore",
  WEAPON_POLE: "polearm",
  WEAPON_BOW: "bow",
  WEAPON_CATALYST: "catalyst",
};

type RawPromotion = {
  avatarPromoteId: number;
  promoteLevel?: number;
  unlockMaxLevel: number;

  addProps: {
    propType: string;
    value?: number;
  }[];
};

const [rawCharacters, rawPromotions, growCurves, textMap, kitDatamine] = await Promise.all([
  readJson<RawCharacter[]>("AvatarExcelConfigData.json"),
  readJson<RawPromotion[]>("AvatarPromoteExcelConfigData.json"),
  loadAvatarGrowCurves(),
  loadTextMap(),
  loadCharacterKitDatamine(),
]);

function getCharacterKey(
  character: RawCharacter,
  textMap: Record<number, string | undefined>,
): string {
  if (character.id in TRAVELER_ID_MAP) {
    return TRAVELER_ID_MAP[character.id as keyof typeof TRAVELER_ID_MAP];
  }

  return nameToKey(textMap[character.nameTextMapHash]!);
}

// function getGrowCurve(character: RawCharacter, growCurves: GrowCurves, propType: string): number[] {
//   const curve = character.propGrowCurves.find((entry) => entry.type === propType);

//   if (!curve) {
//     throw new Error(`Missing ${propType} grow curve for avatar ${character.id}`);
//   }

//   return growCurves[curve.growCurve];
// }

function buildParams(
  datamine: CharacterKitDatamine,
  depot: RawSkillDepot,
): GeneratedCharacterParams {
  const normalId = depot.skills[0];
  const skillId = depot.skills[1];
  const sprintId = depot.skills[2] || undefined;
  const burstId = depot.energySkill;

  const passiveIds = getInherentProudSkillGroupIds(depot);
  const specialPassiveIds = getSpecialProudSkillGroupIds(depot);
  if (specialPassiveIds.length > 1) {
    throw new Error(`Expected at most one special passive for skill depot ${depot.id}`);
  }
  const [c1, c2, c3, c4, c5, c6] = depot.talents;

  // const paramIds: GeneratedCharacterParamIds = {
  //   skillDepot: depot.id,

  //   normal: normalId,
  //   skill: skillId,
  //   burst: burstId,

  //   ...(sprintId ? { sprint: sprintId } : {}),
  //   ...(passiveIds[0] ? { passive1: passiveIds[0] } : {}),
  //   ...(passiveIds[1] ? { passive2: passiveIds[1] } : {}),
  //   ...(passiveIds[2] ? { passive3: passiveIds[2] } : {}),
  //   ...(specialPassiveIds[0]
  //     ? {
  //         specialPassive: specialPassiveIds[0],
  //       }
  //     : {}),

  //   constellation1,
  //   constellation2,
  //   constellation3,
  //   constellation4,
  //   constellation5,
  //   constellation6,
  // };

  const params: GeneratedCharacterParams = {
    normal: getSkillParams(datamine, normalId),
    skill: getSkillParams(datamine, skillId),
    burst: getSkillParams(datamine, burstId),

    ...(sprintId
      ? {
          sprint: getSkillParams(datamine, sprintId),
        }
      : {}),
    ...(passiveIds[0]
      ? {
          passive1: getProudSkillParams(datamine, passiveIds[0]),
        }
      : {}),
    ...(passiveIds[1]
      ? {
          passive2: getProudSkillParams(datamine, passiveIds[1]),
        }
      : {}),
    ...(passiveIds[2]
      ? {
          passive3: getProudSkillParams(datamine, passiveIds[2]),
        }
      : {}),
    ...(specialPassiveIds[0]
      ? {
          specialPassive: getProudSkillParams(datamine, specialPassiveIds[0]),
        }
      : {}),

    c1: getTalentParams(datamine, c1),
    c2: getTalentParams(datamine, c2),
    c3: getTalentParams(datamine, c3),
    c4: getTalentParams(datamine, c4),
    c5: getTalentParams(datamine, c5),
    c6: getTalentParams(datamine, c6),
  };

  return params;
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
  const burstId = depot.energySkill;
  const passiveIds = getInherentProudSkillGroupIds(depot);
  const specialPassiveIds = getSpecialProudSkillGroupIds(depot);
  const [c1, c2, c3, c4, c5, c6] = depot.talents;

  if (specialPassiveIds.length > 1) {
    throw new Error(`Expected at most one special passive for skill depot ${depot.id}`);
  }

  return {
    name: textMap[character.nameTextMapHash]!,
    normal: buildSkillText(kitDatamine, normalId, params.normal.length),
    skill: buildSkillText(kitDatamine, skillId, params.skill.length),
    burst: buildSkillText(kitDatamine, burstId, params.burst.length),
    ...(sprintId && params.sprint
      ? { sprint: buildSkillText(kitDatamine, sprintId, params.sprint.length) }
      : {}),
    ...(passiveIds[0]
      ? { passive1: getOptionalProudSkillName(kitDatamine, textMap, passiveIds[0]) }
      : {}),
    ...(passiveIds[1]
      ? { passive2: getOptionalProudSkillName(kitDatamine, textMap, passiveIds[1]) }
      : {}),
    ...(passiveIds[2]
      ? { passive3: getOptionalProudSkillName(kitDatamine, textMap, passiveIds[2]) }
      : {}),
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

type GeneratedCharacterArtifacts = {
  data: GeneratedCharacterData;
  text: GeneratedCharacterText;
};

function generateCharacterArtifacts(
  character: RawCharacter,
  depot: RawSkillDepot,
): GeneratedCharacterArtifacts {
  const data = generateCharacterData(character, depot, rawPromotions, growCurves, kitDatamine);

  return {
    data,
    text: buildCharacterText(character, depot, data.params),
  };
}

function generateCharacterData(
  character: RawCharacter,
  depot: RawSkillDepot,
  promotions: RawPromotion[],
  growCurves: GrowCurves,
  kitDatamine: CharacterKitDatamine,
): GeneratedCharacterData {
  const characterPromotions = promotions
    .filter((promotion) => promotion.avatarPromoteId === character.avatarPromoteId)
    .sort((a, b) => (a.promoteLevel ?? 0) - (b.promoteLevel ?? 0));

  const params = buildParams(kitDatamine, depot);

  return {
    id: character.id,
    weaponType: WEAPON_TYPE_MAP[character.weaponType]!,

    base: {
      hp: character.hpBase,
      atk: character.attackBase,
      def: character.defenseBase,
    },

    curves: {
      hp: growCurves[character.propGrowCurves[0].growCurve],
      atk: growCurves[character.propGrowCurves[1].growCurve],
      def: growCurves[character.propGrowCurves[2].growCurve],
    },

    inherent: {
      critRate: character.critical,
      critDamage: character.criticalHurt,
      energyRecharge: character.chargeEfficiency,
      em: character.elementMastery ?? 0,
    },

    ascensions: characterPromotions.map((promotion, index) => {
      const ascensionProp = promotion.addProps[3];

      const mappedAscensionProp =
        FIGHT_PROP_MAP[ascensionProp.propType as keyof typeof FIGHT_PROP_MAP];

      return {
        ascension: promotion.promoteLevel ?? index,
        normalMaxLevel: promotion.unlockMaxLevel,

        base: {
          hp: promotion.addProps[0]?.value ?? 0,
          atk: promotion.addProps[2]?.value ?? 0,
          def: promotion.addProps[1]?.value ?? 0,
        },

        bonusStat: {
          property: mappedAscensionProp,
          value: ascensionProp.value ?? 0,
        },
      };
    }),

    // paramIds,
    params,
  };
}

/**
 * Regular character:
 *
 * character.skillDepotId
 */
function generateRegularCharacter(character: RawCharacter): [string, GeneratedCharacterArtifacts] {
  const key = getCharacterKey(character, textMap);
  const depot = kitDatamine.skillDepots.get(character.skillDepotId ?? 0);

  if (!depot) {
    throw new Error(`Missing skill depot ${character.skillDepotId} for ${key}`);
  }

  return [key, generateCharacterArtifacts(character, depot)];
}

/**
 * Traveler:
 *
 * one AvatarExcelConfigData entry fans out into
 * separately keyed elemental kits.
 */
function generateTravelerCharacters(
  character: RawCharacter,
): [string, GeneratedCharacterArtifacts][] {
  const baseKey = getCharacterKey(character, textMap);
  const candidateDepots = character.candSkillDepotIds ?? [];
  const entries: [string, GeneratedCharacterArtifacts][] = [];

  for (const [element, depotIndex] of Object.entries(TRAVELER_DEPOT_INDEX) as [
    TravelerElement,
    number,
  ][]) {
    const depotId = candidateDepots[depotIndex];
    if (!depotId) continue;
    const depot = kitDatamine.skillDepots.get(depotId);
    if (!depot) {
      throw new Error(`Missing Traveler skill depot ${depotId}`);
    }

    entries.push([`${baseKey}-${element}`, generateCharacterArtifacts(character, depot)]);
  }

  return entries;
}

const generatedEntries = rawCharacters
  .filter(
    (character) =>
      character.id >= 10000002 && character.id <= 10000899 && !ID_BLACKLIST.includes(character.id),
  )
  .flatMap((character) => {
    const isTraveler = character.id in TRAVELER_ID_MAP;

    return isTraveler
      ? generateTravelerCharacters(character)
      : [generateRegularCharacter(character)];
  });

const generatedCharacters: GeneratedCharacterDatabase = Object.fromEntries(
  generatedEntries.map(([key, artifacts]) => [key, artifacts.data]),
);

const generatedCharacterText: GeneratedCharacterTextDatabase = Object.fromEntries(
  generatedEntries.map(([key, artifacts]) => [key, artifacts.text]),
);

function validateGeneratedCharacterText(
  characters: GeneratedCharacterDatabase,
  characterText: GeneratedCharacterTextDatabase,
): void {
  const characterKeys = Object.keys(characters);
  const textKeys = Object.keys(characterText);

  if (
    characterKeys.length !== textKeys.length ||
    characterKeys.some((key) => !Object.hasOwn(characterText, key))
  ) {
    throw new Error("Generated character data and text keys do not match");
  }

  for (const key of characterKeys) {
    validateCharacterTextEntry(key, characters[key], characterText[key]);
  }
}

function validateCharacterTextEntry(
  key: string,
  data: GeneratedCharacterData,
  text: GeneratedCharacterText,
): void {
  if (!text.name) {
    throw new Error(`Generated character text ${key} has no name`);
  }

  for (const talentKey of ["normal", "skill", "burst", "sprint"] as const) {
    validateActiveTalentText(key, talentKey, data, text);
  }

  for (const namedKey of ["passive1", "passive2", "passive3", "specialPassive"] as const) {
    if ((data.params[namedKey] === undefined) !== (text[namedKey] === undefined)) {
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

function validateActiveTalentText(
  key: string,
  talentKey: "normal" | "skill" | "burst" | "sprint",
  data: GeneratedCharacterData,
  text: GeneratedCharacterText,
): void {
  const numericTalent = data.params[talentKey];
  const talentText = text[talentKey];

  if ((numericTalent === undefined) !== (talentText === undefined)) {
    throw new Error(`Generated ${key}.${talentKey} optional fields do not match`);
  }
  if (!numericTalent || !talentText) return;
  if (!talentText.name) {
    throw new Error(`Generated ${key}.${talentKey} has no name`);
  }
  if (numericTalent.length !== talentText.params.length) {
    throw new Error(`Generated ${key}.${talentKey} parameter counts do not match`);
  }
}

validateGeneratedCharacterText(generatedCharacters, generatedCharacterText);

const outputPath = path.resolve("src/engine/generated/characters.json");
const textOutputPath = path.resolve("src/engine/generated/character-text.json");

const previousCharacters: GeneratedCharacterDatabase = await fs
  .readFile(outputPath, "utf8")
  .then(JSON.parse)
  .catch(() => ({}));

const previousKeys = new Set(Object.keys(previousCharacters));
const currentKeys = new Set(Object.keys(generatedCharacters));

const newCharacters = Object.entries(generatedCharacters).filter(([key]) => !previousKeys.has(key));

if (newCharacters.length > 0) {
  console.log(`\n${newCharacters.length} new characters detected:`);

  for (const [key, character] of newCharacters) {
    console.log(`+ ${character.id}: ${key}`);
  }
}

const removedCharacters = Object.entries(previousCharacters).filter(
  ([key]) => !currentKeys.has(key),
);

if (removedCharacters.length > 0) {
  console.log(`\n${removedCharacters.length} characters removed:`);

  for (const [key, character] of removedCharacters) {
    console.log(`- ${character.id}: ${key}`);
  }
}

await fs.mkdir(path.dirname(outputPath), { recursive: true });
await Promise.all([
  fs.writeFile(outputPath, stringify(generatedCharacters), "utf8"),
  fs.writeFile(textOutputPath, stringify(generatedCharacterText), "utf8"),
]);

if (skippedTextParamReferences > 0) {
  console.log(
    `Skipped ${skippedTextParamReferences} TextMap parameter references outside generated numeric arrays`,
  );
}
