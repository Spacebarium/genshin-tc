import fs from "node:fs/promises";
import path from "node:path";

import type {
  GeneratedWeaponData,
  GeneratedWeaponDatabase,
  GeneratedWeaponRefinement,
  RefinementValues,
} from "@/engine/types/weapon-data";
import { FIGHT_PROP_MAP } from "./datamine/fight-prop-map.ts";
import { loadWeaponGrowCurves, type GrowCurves } from "./datamine/load-grow-curves.ts";
import { nameToKey } from "./datamine/utils";
import { loadTextMap } from "./load-text-map";

const ID_BLACKLIST = [
  11421, // Prized Isshin Blade
  11429, // Sword of Narzissenkreuz
  11506, // Primordial Jade Cutter
  11507, // One Side
  12304, // Quartz
  13506, // Deicide
  14306, // Amber Bead
  15504, // Kunwu's Wyrmbane
  15505, // Primordial Jade Vista
  15506, // Mirror Breaker
  12505, // Primordial Jade Greatsword
  12506, // The Other Side
  13304, // The Flagstaff
  11420, // Prized Isshin Blade
  15306, // Ebony Bow
  14503, // Lost Ballade
  11419, // Prized Isshin Blade
];

type RawWeapon = {
  id: number;
  nameTextMapHash: number;
  weaponPromoteId: number;
  skillAffix: number[];

  weaponProp: {
    initValue: number;
    propType: string;
    type: string;
  }[];
};

type RawEquipAffix = {
  id: number;
  level?: number;

  addProps: {
    propType?: string;
    value?: number;
  }[];

  paramList: number[];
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
const affixPath = path.resolve(".datamine-cache/EquipAffixExcelConfigData.json");
const weapons: RawWeapon[] = JSON.parse(await fs.readFile(weaponPath, "utf8"));
const promotions: RawWeaponPromotion[] = JSON.parse(await fs.readFile(promotionPath, "utf8"));
const affixes: RawEquipAffix[] = JSON.parse(await fs.readFile(affixPath, "utf8"));

const [growCurves, textMap] = await Promise.all([loadWeaponGrowCurves(), loadTextMap()]);

// removes trailing zeroes only
function trimParams(params: number[]): number[] {
  let end = params.length;
  while (end > 0 && params[end - 1] === 0) end--;
  return params.slice(0, end);
}

function buildRefinement(
  affixes: RawEquipAffix[],
  refinementId: number,
): GeneratedWeaponRefinement {
  const refinementRows = affixes
    .filter((affix) => affix.id === refinementId)
    .sort((a, b) => (a.level ?? 0) - (b.level ?? 0));

  const basic: GeneratedWeaponRefinement["basic"] = {};
  const damageBonuses: GeneratedWeaponRefinement["damageBonuses"] = {};

  const propTypes = Array.from(
    new Set(
      refinementRows.flatMap((row) => row.addProps.map((prop) => prop.propType).filter(Boolean)),
    ),
  );

  for (const propType of propTypes) {
    const mapped = FIGHT_PROP_MAP[propType as keyof typeof FIGHT_PROP_MAP];
    if (!mapped) continue;

    const values = [
      -1,
      ...refinementRows.map(
        (row) => row.addProps.find((prop) => prop.propType === propType)?.value ?? 0,
      ),
    ] as RefinementValues;

    if (mapped.type === "stat") {
      basic[mapped.stat] = values;
    } else {
      damageBonuses[mapped.element] = values;
    }
  }

  const trimmedParams = refinementRows.map((row) => trimParams(row.paramList));
  const paramCount = Math.max(0, ...trimmedParams.map((params) => params.length));
  const params: RefinementValues[] = Array.from(
    { length: paramCount },
    (_, paramIndex) =>
      [-1, ...trimmedParams.map((row) => row[paramIndex] ?? 0)] as RefinementValues,
  );

  return { basic, damageBonuses, params };
}

function generateWeaponData(
  weapon: RawWeapon,
  promotions: RawWeaponPromotion[],
  affixes: RawEquipAffix[],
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

    ascensions: weaponPromotions.map((promotion, index) => ({
      ascension: promotion.promoteLevel ?? index,
      normalMaxLevel: promotion.unlockMaxLevel,
      baseAtk: promotion.addProps[0]?.value ?? 0,
    })),

    refinement: buildRefinement(affixes, weapon.skillAffix[0] ?? 0),
  };
}

const generatedWeapons: GeneratedWeaponDatabase = Object.fromEntries(
  weapons
    .filter(
      (weapon) => !!textMap[String(weapon.nameTextMapHash)] && !ID_BLACKLIST.includes(weapon.id),
    )
    .map((weapon) => {
      const name = textMap[String(weapon.nameTextMapHash)];
      const key = nameToKey(name);

      return [key, generateWeaponData(weapon, promotions, affixes, growCurves)];
    }),
);

const outputPath = path.resolve("src/engine/generated/weapons.json");
const previousWeapons: GeneratedWeaponDatabase = await fs
  .readFile(outputPath, "utf8")
  .then(JSON.parse)
  .catch(() => ({}));

const previousIds = new Set(Object.values(previousWeapons).map((weapon) => weapon.id));
const newWeapons = Object.entries(generatedWeapons).filter(
  ([, weapon]) => !previousIds.has(weapon.id),
);

if (newWeapons.length > 0) {
  console.log(`\n${newWeapons.length} new weapons detected:`);
  for (const [key, weapon] of newWeapons) {
    console.log(`+ ${weapon.id}: ${key}`);
  }
}

const currentIds = new Set(Object.values(generatedWeapons).map((weapon) => weapon.id));
const removedWeapons = Object.entries(previousWeapons).filter(
  ([, weapon]) => !currentIds.has(weapon.id),
);

if (removedWeapons.length > 0) {
  console.log(`\n${removedWeapons.length} weapons removed:`);
  for (const [key, weapon] of removedWeapons) {
    console.log(`- ${weapon.id}: ${key}`);
  }
}

await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, JSON.stringify(generatedWeapons, null, 2), "utf8");
