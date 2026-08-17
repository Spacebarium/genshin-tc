import fs from "node:fs/promises";
import path from "node:path";
import stringify from "json-stringify-pretty-compact";

import type {
  GeneratedCharacterData,
  GeneratedCharacterDatabase,
  GeneratedCharacterParamIds,
  GeneratedCharacterParams,
} from "@/engine/types/character-data";

import { FIGHT_PROP_MAP } from "./datamine/fight-prop-map";
import {
  getInherentProudSkillGroupIds,
  getLockedProudSkillGroupIds,
  getProudSkillParams,
  getSkillParams,
  getTalentParams,
  loadCharacterKitDatamine,
  type CharacterKitDatamine,
  type RawSkillDepot,
} from "./datamine/load-character-kit-data";
import { loadAvatarGrowCurves, type GrowCurves } from "./datamine/load-grow-curves";
import { nameToKey } from "./datamine/utils";
import { loadTextMap } from "./load-text-map";

const TRAVELER_ID_MAP = {
  10000005: "aether",
  10000007: "lumine",
} as const;

const ID_BLACKLIST = [
  10000117, // mannequin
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
 *   unused,
 *   geo,
 *   electro,
 *   dendro,
 * ]
 */
const TRAVELER_DEPOT_INDEX = {
  pyro: 1,
  hydro: 2,
  anemo: 3,
  geo: 5,
  electro: 6,
  dendro: 7,
} as const;

type TravelerElement = keyof typeof TRAVELER_DEPOT_INDEX;

type RawCharacter = {
  id: number;
  nameTextMapHash: number;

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

type RawPromotion = {
  avatarPromoteId: number;
  promoteLevel?: number;
  unlockMaxLevel: number;

  addProps: {
    propType: string;
    value?: number;
  }[];
};

const characterPath = path.resolve(".datamine-cache/AvatarExcelConfigData.json");
const promotionPath = path.resolve(".datamine-cache/AvatarPromoteExcelConfigData.json");
const characters: RawCharacter[] = JSON.parse(await fs.readFile(characterPath, "utf8"));
const promotions: RawPromotion[] = JSON.parse(await fs.readFile(promotionPath, "utf8"));

const [growCurves, textMap, kitDatamine] = await Promise.all([
  loadAvatarGrowCurves(),
  loadTextMap(),
  loadCharacterKitDatamine(),
]);

function getCharacterKey(character: RawCharacter, textMap: Record<string, string>): string {
  if (character.id in TRAVELER_ID_MAP) {
    return TRAVELER_ID_MAP[character.id as keyof typeof TRAVELER_ID_MAP];
  }

  const name = textMap[String(character.nameTextMapHash)];

  return nameToKey(name);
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
): {
  paramIds: GeneratedCharacterParamIds;
  params: GeneratedCharacterParams;
} {
  const normalId = depot.skills[0];
  const skillId = depot.skills[1];
  const sprintId = depot.skills[2] || undefined;
  const burstId = depot.energySkill;

  const passiveIds = getInherentProudSkillGroupIds(depot);
  const lockedPassiveIds = getLockedProudSkillGroupIds(depot);
  const [
    constellation1,
    constellation2,
    constellation3,
    constellation4,
    constellation5,
    constellation6,
  ] = depot.talents;

  const paramIds: GeneratedCharacterParamIds = {
    skillDepot: depot.id,

    normal: normalId,
    skill: skillId,
    burst: burstId,

    ...(sprintId ? { sprint: sprintId } : {}),
    ...(passiveIds[0] ? { passive1: passiveIds[0] } : {}),
    ...(passiveIds[1] ? { passive2: passiveIds[1] } : {}),
    ...(passiveIds[2] ? { passive3: passiveIds[2] } : {}),
    ...(lockedPassiveIds[0]
      ? {
          lockedPassive: lockedPassiveIds[0],
        }
      : {}),

    constellation1,
    constellation2,
    constellation3,
    constellation4,
    constellation5,
    constellation6,
  };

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
    ...(lockedPassiveIds[0]
      ? {
          lockedPassive: getProudSkillParams(datamine, lockedPassiveIds[0]),
        }
      : {}),

    constellation1: getTalentParams(datamine, constellation1),
    constellation2: getTalentParams(datamine, constellation2),
    constellation3: getTalentParams(datamine, constellation3),
    constellation4: getTalentParams(datamine, constellation4),
    constellation5: getTalentParams(datamine, constellation5),
    constellation6: getTalentParams(datamine, constellation6),
  };

  return {
    paramIds,
    params,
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

  const { paramIds, params } = buildParams(kitDatamine, depot);

  return {
    id: character.id,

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
          ...mappedAscensionProp,
          value: ascensionProp.value ?? 0,
        },
      };
    }),

    paramIds,
    params,
  };
}

/**
 * Regular character:
 *
 * character.skillDepotId
 */
function generateRegularCharacter(character: RawCharacter): [string, GeneratedCharacterData] {
  const key = getCharacterKey(character, textMap);
  const depot = kitDatamine.skillDepots.get(character.skillDepotId ?? 0);

  if (!depot) {
    throw new Error(`Missing skill depot ${character.skillDepotId} for ${key}`);
  }

  return [key, generateCharacterData(character, depot, promotions, growCurves, kitDatamine)];
}

/**
 * Traveler:
 *
 * one AvatarExcelConfigData entry fans out into
 * separately keyed elemental kits.
 */
function generateTravelerCharacters(character: RawCharacter): [string, GeneratedCharacterData][] {
  const baseKey = getCharacterKey(character, textMap);
  const candidateDepots = character.candSkillDepotIds ?? [];
  const entries: [string, GeneratedCharacterData][] = [];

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

    entries.push([
      `${baseKey}-${element}`,
      generateCharacterData(character, depot, promotions, growCurves, kitDatamine),
    ]);
  }

  return entries;
}

const generatedCharacters: GeneratedCharacterDatabase = Object.fromEntries(
  characters
    .filter(
      (character) =>
        character.id >= 10000002 &&
        character.id <= 10000899 &&
        !ID_BLACKLIST.includes(character.id),
    )
    .flatMap((character) => {
      const isTraveler = character.id in TRAVELER_ID_MAP;

      return isTraveler
        ? generateTravelerCharacters(character)
        : [generateRegularCharacter(character)];
    }),
);

const outputPath = path.resolve("src/engine/generated/characters.json");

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
await fs.writeFile(outputPath, stringify(generatedCharacters), "utf8");
