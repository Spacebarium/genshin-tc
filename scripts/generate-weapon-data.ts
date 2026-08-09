import fs from "node:fs/promises";
import path from "node:path";

import type { WeaponGameId } from "@/engine/constants/weapon-map";
import { WEAPON_ID_MAP } from "@/engine/constants/weapon-map";
import { FIGHT_PROP_MAP } from "./datamine/fight-prop-map.ts";
import { loadWeaponGrowCurves, type GrowCurves } from "./datamine/load-grow-curves.ts";

type RawWeaponProp = {
  initValue: number;
  propType: string;
  type: string;
};

type RawWeapon = {
  id: number;
  weaponPromoteId: number;
  weaponProp: RawWeaponProp[];
};

type RawWeaponPromotion = {
  weaponPromoteId: number;
  promoteLevel: number;
  unlockMaxLevel: number;

  addProps: {
    propType: string;
    value: number;
  }[];
};

function getPromotionValue(promotion: RawWeaponPromotion, propType: string): number {
  return promotion.addProps.find((prop) => prop.propType === propType)?.value ?? 0;
}

const weaponPath = path.resolve(".datamine-cache/WeaponExcelConfigData.json");
const promotionPath = path.resolve(".datamine-cache/WeaponPromoteExcelConfigData.json");
const weapons: RawWeapon[] = JSON.parse(await fs.readFile(weaponPath, "utf8"));
const promotions: RawWeaponPromotion[] = JSON.parse(await fs.readFile(promotionPath, "utf8"));

const growCurves = await loadWeaponGrowCurves();

function generateWeaponData(
  weapon: RawWeapon,
  promotions: RawWeaponPromotion[],
  growCurves: GrowCurves,
) {
  const baseAtkProp = weapon.weaponProp[0];
  const secondaryProp = weapon.weaponProp[1];

  const weaponPromotions = promotions
    .filter((promotion) => promotion.weaponPromoteId === weapon.weaponPromoteId)
    .sort((a, b) => a.promoteLevel - b.promoteLevel);

  const secondaryStat = FIGHT_PROP_MAP[secondaryProp.propType as keyof typeof FIGHT_PROP_MAP];

  return {
    id: weapon.id,

    baseAtk: {
      base: baseAtkProp.initValue,
      curve: growCurves[baseAtkProp.type],
    },

    secondaryStat: {
      stat: secondaryStat,
      base: secondaryProp.initValue,
      curve: growCurves[secondaryProp.type],
    },

    ascensions: weaponPromotions.map((promotion) => ({
      ascension: promotion.promoteLevel,
      normalMaxLevel: promotion.unlockMaxLevel,

      baseAtk: getPromotionValue(promotion, "FIGHT_PROP_BASE_ATTACK"),

      secondaryStat: secondaryProp ? getPromotionValue(promotion, secondaryProp.propType) : 0,
    })),
  };
}

const generatedWeapons = Object.fromEntries(
  weapons
    .filter((weapon) => weapon.id in WEAPON_ID_MAP)
    .map((weawpon) => {
      const id = weawpon.id as WeaponGameId;
      const key = WEAPON_ID_MAP[id];

      return [key, generateWeaponData(weawpon, promotions, growCurves)];
    }),
);

const outputPath = path.resolve("src/engine/generated/weapons.json");
await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, JSON.stringify(generatedWeapons, null, 2), "utf8");
