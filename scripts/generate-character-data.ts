import fs from "node:fs/promises";
import path from "node:path";

import type {
  GeneratedCharacterData,
  GeneratedCharacterDatabase,
} from "@/engine/types/character-data";
import { FIGHT_PROP_MAP } from "./datamine/fight-prop-map.ts";
import { loadAvatarGrowCurves, type GrowCurves } from "./datamine/load-grow-curves.ts";
import { nameToKey } from "./datamine/utils";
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

type RawCharacter = {
  id: number;
  nameTextMapHash: number;
  avatarPromoteId: number;

  hpBase: number;
  attackBase: number;
  defenseBase: number;

  critical: number;
  criticalHurt: number;
  chargeEfficiency: number;
  elementMastery: number;

  propGrowCurves: {
    type: string;
    growCurve: string;
  }[];
};

type RawPromotion = {
  avatarPromoteId: number;
  promoteLevel: number;
  unlockMaxLevel: number;

  addProps: {
    propType: string;
    value: number;
  }[];
};

const characterPath = path.resolve(".datamine-cache/AvatarExcelConfigData.json");
const promotionPath = path.resolve(".datamine-cache/AvatarPromoteExcelConfigData.json");
const characters: RawCharacter[] = JSON.parse(await fs.readFile(characterPath, "utf8"));
const promotions: RawPromotion[] = JSON.parse(await fs.readFile(promotionPath, "utf8"));

const [growCurves, textMap] = await Promise.all([loadAvatarGrowCurves(), loadTextMap()]);

function getCharacterKey(character: RawCharacter, textMap: Record<string, string>): string {
  if (character.id in TRAVELER_ID_MAP) {
    return TRAVELER_ID_MAP[character.id as keyof typeof TRAVELER_ID_MAP];
  }

  const name = textMap[String(character.nameTextMapHash)];

  return nameToKey(name);
}

function generateCharacterData(
  character: RawCharacter,
  promotions: RawPromotion[],
  growCurves: GrowCurves,
): GeneratedCharacterData {
  const characterPromotions = promotions
    .filter((promotion) => promotion.avatarPromoteId === character.avatarPromoteId)
    .sort((a, b) => a.promoteLevel - b.promoteLevel);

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

      // Character promotion addProps has a fixed layout:
      // [0]=FIGHT_PROP_BASE_HP, [1]=FIGHT_PROP_BASE_DEFENSE,
      // [2]=FIGHT_PROP_BASE_ATTACK, [3]=ascension bonus stat.
      // The datamine drops zero-valued fields, so every read needs a `?? 0`
      // fallback and promoteLevel (dropped when 0) falls back to the index.
      const base = {
        hp: promotion.addProps[0]?.value ?? 0,
        atk: promotion.addProps[2]?.value ?? 0,
        def: promotion.addProps[1]?.value ?? 0,
      };

      return {
        ascension: promotion.promoteLevel ?? index,
        normalMaxLevel: promotion.unlockMaxLevel,

        base,

        bonusStat: {
          ...mappedAscensionProp,
          value: ascensionProp.value ?? 0,
        },
      };
    }),
  };
}

const generatedCharacters: GeneratedCharacterDatabase = Object.fromEntries(
  characters
    .filter(
      (character) =>
        character.id >= 10000002 &&
        character.id <= 10000899 &&
        !ID_BLACKLIST.includes(character.id),
    )
    .map((character) => {
      const key = getCharacterKey(character, textMap);

      return [key, generateCharacterData(character, promotions, growCurves)];
    }),
);

const outputPath = path.resolve("src/engine/generated/characters.json");
const previousCharacters: GeneratedCharacterDatabase = await fs
  .readFile(outputPath, "utf8")
  .then(JSON.parse)
  .catch(() => ({}));

const previousIds = new Set(Object.values(previousCharacters).map((character) => character.id));
const newCharacters = Object.entries(generatedCharacters).filter(
  ([, character]) => !previousIds.has(character.id),
);

if (newCharacters.length > 0) {
  console.log(`\n${newCharacters.length} new characters detected:`);
  for (const [key, character] of newCharacters) {
    console.log(`+ ${character.id}: ${key}`);
  }
}

const currentIds = new Set(Object.values(generatedCharacters).map((character) => character.id));
const removedCharacters = Object.entries(previousCharacters).filter(
  ([, character]) => !currentIds.has(character.id),
);

if (removedCharacters.length > 0) {
  console.log(`\n${removedCharacters.length} characters removed:`);
  for (const [key, character] of removedCharacters) {
    console.log(`+ ${character.id}: ${key}`);
  }
}

await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, JSON.stringify(generatedCharacters, null, 2), "utf8");
