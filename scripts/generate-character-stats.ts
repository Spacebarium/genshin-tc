import fs from "node:fs/promises";
import path from "node:path";

import { loadAvatarGrowCurves, type GrowCurves } from "./load-grow-curves.ts";

const ASCENSION_PROP_MAP = {
  FIGHT_PROP_ATTACK_PERCENT: { type: "percent-stat", stat: "atk" },
  FIGHT_PROP_CHARGE_EFFICIENCY: { type: "additive-stat", stat: "energyRecharge" },
  FIGHT_PROP_CRITICAL: { type: "additive-stat", stat: "critRate" },
  FIGHT_PROP_CRITICAL_HURT: { type: "additive-stat", stat: "critDamage" },
  FIGHT_PROP_DEFENSE_PERCENT: { type: "percent-stat", stat: "def" },
  FIGHT_PROP_ELEC_ADD_HURT: { type: "damage-bonus", element: "electro" },
  FIGHT_PROP_ELEMENT_MASTERY: { type: "additive-stat", stat: "em" },
  FIGHT_PROP_FIRE_ADD_HURT: { type: "damage-bonus", element: "pyro" },
  FIGHT_PROP_GRASS_ADD_HURT: { type: "damage-bonus", element: "dendro" },
  FIGHT_PROP_HEAL_ADD: null, // currently not supported in engine hold on
  FIGHT_PROP_HP_PERCENT: { type: "percent-stat", stat: "hp" },
  FIGHT_PROP_ICE_ADD_HURT: { type: "damage-bonus", element: "cryo" },
  FIGHT_PROP_PHYSICAL_ADD_HURT: { type: "damage-bonus", element: "physical" },
  FIGHT_PROP_ROCK_ADD_HURT: { type: "damage-bonus", element: "geo" },
  FIGHT_PROP_WATER_ADD_HURT: { type: "damage-bonus", element: "hydro" },
  FIGHT_PROP_WIND_ADD_HURT: { type: "damage-bonus", element: "anemo" },
} as const;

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

function generateCharacterStats(
  character: RawCharacter,
  promotions: RawPromotion[],
  growCurves: GrowCurves,
) {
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

const CHAR_ID = 10000033;
const char = characters.find((character) => character.id === CHAR_ID);
if (!char) {
  throw new Error("Char not found");
}
console.dir(generateCharacterStats(char, promotions, growCurves), { depth: null });
