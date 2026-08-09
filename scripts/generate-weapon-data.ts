import fs from "node:fs/promises";
import path from "node:path";

import type { WeaponGameId } from "@/engine/constants/weapon-map";
import { WEAPON_ID_MAP } from "@/engine/constants/weapon-map";
import type { GeneratedWeaponData, GeneratedWeaponDatabase } from "@/engine/types/weapon-data";
import { FIGHT_PROP_MAP } from "./datamine/fight-prop-map.ts";
import { loadWeaponGrowCurves, type GrowCurves } from "./datamine/load-grow-curves.ts";

type RawWeapon = {
  id: number;
  weaponPromoteId: number;

  weaponProp: {
    initValue: number;
    propType: string;
    type: string;
  }[];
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

// Weapon promotion addProps has a fixed layout:
// [0]=FIGHT_PROP_BASE_ATTACK, [1]=CRITICAL, [2]=CRITICAL_HURT,
// [3]=CHARGE_EFFICIENCY, [4]=ELEMENT_MASTERY.
// Only the base ATK at [0] is ever populated; the secondary stat does not
// grow with ascension (its base+curve fully describe it), so no other field
// is read here.

const weaponPath = path.resolve(".datamine-cache/WeaponExcelConfigData.json");
const promotionPath = path.resolve(".datamine-cache/WeaponPromoteExcelConfigData.json");
const weapons: RawWeapon[] = JSON.parse(await fs.readFile(weaponPath, "utf8"));
const promotions: RawWeaponPromotion[] = JSON.parse(await fs.readFile(promotionPath, "utf8"));

const growCurves = await loadWeaponGrowCurves();

function generateWeaponData(
  weapon: RawWeapon,
  promotions: RawWeaponPromotion[],
  growCurves: GrowCurves,
): GeneratedWeaponData {
  const baseAtkProp = weapon.weaponProp[0];
  const secondaryProp = weapon.weaponProp[1];

  const weaponPromotions = promotions
    .filter((promotion) => promotion.weaponPromoteId === weapon.weaponPromoteId)
    .sort((a, b) => a.promoteLevel - b.promoteLevel);

  const secondaryStat = FIGHT_PROP_MAP[secondaryProp.propType as keyof typeof FIGHT_PROP_MAP];

  // Some 1-star starter weapons have FIGHT_PROP_NONE as their secondary prop,
  // i.e. no secondary stat at all.
  const resolvedSecondaryStat = secondaryStat
    ? {
        ...secondaryStat,
        base: secondaryProp.initValue,
        curve: growCurves[secondaryProp.type],
      }
    : null;

  return {
    id: weapon.id,

    baseAtk: {
      base: baseAtkProp.initValue,
      curve: growCurves[baseAtkProp.type],
    },

    secondaryStat: resolvedSecondaryStat,

    ascensions: weaponPromotions.map((promotion) => ({
      ascension: promotion.promoteLevel,
      normalMaxLevel: promotion.unlockMaxLevel,
      baseAtk: promotion.addProps[0].value,
    })),
  };
}

const generatedWeapons: GeneratedWeaponDatabase = Object.fromEntries(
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
