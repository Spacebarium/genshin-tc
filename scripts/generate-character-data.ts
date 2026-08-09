import fs from "node:fs/promises";
import path from "node:path";

import type {
  GeneratedCharacterData,
  GeneratedCharacterDatabase,
} from "@/engine/types/character-data";
import { CHARACTER_ID_MAP, type CharacterGameId } from "../src/engine/constants/character-map.ts";
import { ASCENSION_PROP_MAP } from "./datamine/ascension-prop-map.ts";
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

function getGrowCurve(character: RawCharacter, propType: string): string {
  const entry = character.propGrowCurves.find((curve) => curve.type === propType);
  if (!entry) throw new Error(`Missing grow curve for ${propType}`);
  return entry.growCurve;
}

function getPromotionValue(promotion: RawPromotion, propType: string): number {
  return promotion.addProps.find((prop) => prop.propType === propType)?.value ?? 0;
}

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
  const hpCurve = getGrowCurve(character, "FIGHT_PROP_BASE_HP");
  const atkCurve = getGrowCurve(character, "FIGHT_PROP_BASE_ATTACK");
  const defCurve = getGrowCurve(character, "FIGHT_PROP_BASE_DEFENSE");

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
      hp: growCurves[hpCurve],
      atk: growCurves[atkCurve],
      def: growCurves[defCurve],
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
        ASCENSION_PROP_MAP[ascensionProp.propType as keyof typeof ASCENSION_PROP_MAP];

      return {
        ascension: promotion.promoteLevel,
        normalMaxLevel: promotion.unlockMaxLevel,

        base: {
          hp: getPromotionValue(promotion, "FIGHT_PROP_BASE_HP"),
          atk: getPromotionValue(promotion, "FIGHT_PROP_BASE_ATTACK"),
          def: getPromotionValue(promotion, "FIGHT_PROP_BASE_DEFENSE"),
        },

        bonusStat: mappedAscensionProp && {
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
