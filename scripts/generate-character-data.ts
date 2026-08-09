import fs from "node:fs/promises";
import path from "node:path";

import { CHARACTER_ID_MAP, type CharacterGameId } from "@/engine/constants/character-map.ts";
import type {
  GeneratedCharacterData,
  GeneratedCharacterDatabase,
} from "@/engine/types/character-data";
import { FIGHT_PROP_MAP } from "./datamine/fight-prop-map.ts";
import { loadAvatarGrowCurves, type GrowCurves } from "./datamine/load-grow-curves.ts";

type RawCharacter = {
  id: number;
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

const growCurves = await loadAvatarGrowCurves();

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
      em: character.elementMastery,
    },

    ascensions: characterPromotions.map((promotion) => {
      const ascensionProp = promotion.addProps[3];
      const mappedAscensionProp =
        FIGHT_PROP_MAP[ascensionProp.propType as keyof typeof FIGHT_PROP_MAP];

      // Character promotion addProps has a fixed layout:
      // [0]=FIGHT_PROP_BASE_HP, [1]=FIGHT_PROP_BASE_DEFENSE,
      // [2]=FIGHT_PROP_BASE_ATTACK, [3]=ascension bonus stat.
      const base = {
        hp: promotion.addProps[0].value,
        atk: promotion.addProps[2].value,
        def: promotion.addProps[1].value,
      };

      return {
        ascension: promotion.promoteLevel,
        normalMaxLevel: promotion.unlockMaxLevel,

        base,

        bonusStat: {
          ...mappedAscensionProp,
          value: ascensionProp.value,
        },
      };
    }),
  };
}

const generatedCharacters: GeneratedCharacterDatabase = Object.fromEntries(
  characters
    .filter((character) => character.id in CHARACTER_ID_MAP)
    .map((character) => {
      const id = character.id as CharacterGameId;
      const key = CHARACTER_ID_MAP[id];

      return [key, generateCharacterData(character, promotions, growCurves)];
    }),
);

const outputPath = path.resolve("src/engine/generated/characters.json");
await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, JSON.stringify(generatedCharacters, null, 2), "utf8");
