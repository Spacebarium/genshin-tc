import fs from "node:fs/promises";
import path from "node:path";
import stringify from "json-stringify-pretty-compact";

import type {
  GeneratedWeaponData,
  GeneratedWeaponDatabase,
  GeneratedWeaponProp,
  GeneratedWeaponRefinement,
  RefinementValues,
} from "@/engine/types/weapon-data";

import { FIGHT_PROP_MAP } from "./datamine/fight-prop-map.ts";
import { loadWeaponGrowCurves, type GrowCurves } from "./datamine/load-grow-curves.ts";
import { trimParams } from "./datamine/params";
import { nameToKey, readJson } from "./datamine/utils";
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

type RawWeaponProp = {
  initValue: number;
  propType: string;
  type: string;
};

type RawWeapon = {
  id: number;
  nameTextMapHash: number;
  weaponPromoteId: number;
  skillAffix: number[];
  weaponProp: RawWeaponProp[];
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

const [rawWeapons, rawWeaponPromotions, rawEquipAffixes, growCurves, textMap] = await Promise.all([
  readJson<RawWeapon[]>("WeaponExcelConfigData.json"),
  readJson<RawWeaponPromotion[]>("WeaponPromoteExcelConfigData.json"),
  readJson<RawEquipAffix[]>("EquipAffixExcelConfigData.json"),
  loadWeaponGrowCurves(),
  loadTextMap(),
]);

function getGrowCurve(growCurves: GrowCurves, curveType: string): readonly number[] {
  const curve = growCurves[curveType];

  if (!curve) {
    throw new Error(`Missing weapon grow curve: ${curveType}`);
  }

  return curve;
}

function resolveSecondaryStat(
  weaponId: number,
  prop: RawWeaponProp | undefined,
  growCurves: GrowCurves,
): GeneratedWeaponProp | null {
  if (!prop || !prop.propType) {
    return null;
  }

  const target = FIGHT_PROP_MAP[prop.propType as keyof typeof FIGHT_PROP_MAP];

  if (!target) {
    throw new Error(`Unsupported secondary fight prop ${prop.propType} on weapon ${weaponId}`);
  }

  return {
    target,
    base: prop.initValue,
    curve: getGrowCurve(growCurves, prop.type),
  };
}

function buildRefinement(
  affixes: RawEquipAffix[],
  refinementId: number,
): GeneratedWeaponRefinement {
  const refinementRows = affixes
    .filter((affix) => affix.id === refinementId)
    .sort((a, b) => (a.level ?? 0) - (b.level ?? 0));

  const stats: GeneratedWeaponRefinement["stats"] = {};
  const damageBonuses: GeneratedWeaponRefinement["damageBonuses"] = {};

  const propTypes = Array.from(
    new Set(
      refinementRows.flatMap((row) =>
        row.addProps
          .map((prop) => prop.propType)
          .filter((propType): propType is string => propType !== undefined),
      ),
    ),
  );

  for (const propType of propTypes) {
    const target = FIGHT_PROP_MAP[propType as keyof typeof FIGHT_PROP_MAP];

    if (!target) {
      continue;
    }

    const values: RefinementValues = [
      -1,
      ...refinementRows.map(
        (row) => row.addProps.find((prop) => prop.propType === propType)?.value ?? 0,
      ),
    ];

    if (target.type === "stat") {
      stats[target.stat] = values;
    } else {
      damageBonuses[target.element] = values;
    }
  }

  const trimmedParams = refinementRows.map((row) => trimParams(row.paramList));
  const paramCount = Math.max(0, ...trimmedParams.map((params) => params.length));
  const params: RefinementValues[] = Array.from(
    {
      length: paramCount,
    },
    (_, paramIndex) => [-1, ...trimmedParams.map((row) => row[paramIndex] ?? 0)],
  );

  return {
    stats,
    damageBonuses,
    params,
  };
}

function generateWeaponData(
  weapon: RawWeapon,
  promotions: RawWeaponPromotion[],
  affixes: RawEquipAffix[],
  growCurves: GrowCurves,
): GeneratedWeaponData {
  const baseAtkProp = weapon.weaponProp[0];

  if (!baseAtkProp) {
    throw new Error(`Weapon ${weapon.id} has no primary weapon prop`);
  }

  if (baseAtkProp.propType !== "FIGHT_PROP_BASE_ATTACK") {
    throw new Error(
      `Expected weapon ${weapon.id} primary prop to be FIGHT_PROP_BASE_ATTACK, got ${baseAtkProp.propType}`,
    );
  }

  const secondaryStat = resolveSecondaryStat(weapon.id, weapon.weaponProp[1], growCurves);

  const weaponPromotions = promotions
    .filter((promotion) => promotion.weaponPromoteId === weapon.weaponPromoteId)
    .sort((a, b) => a.promoteLevel - b.promoteLevel);

  return {
    id: weapon.id,
    baseAtk: {
      base: baseAtkProp.initValue,
      curve: getGrowCurve(growCurves, baseAtkProp.type),
    },
    secondaryStat,
    ascensions: weaponPromotions.map((promotion, index) => ({
      ascension: promotion.promoteLevel ?? index,
      normalMaxLevel: promotion.unlockMaxLevel,
      baseAtk:
        promotion.addProps.find((prop) => prop.propType === "FIGHT_PROP_BASE_ATTACK")?.value ?? 0,
    })),

    refinement: buildRefinement(affixes, weapon.skillAffix[0] ?? 0),
  };
}

const generatedWeapons: GeneratedWeaponDatabase = Object.fromEntries(
  rawWeapons
    .filter(
      (weapon) => !!textMap[String(weapon.nameTextMapHash)] && !ID_BLACKLIST.includes(weapon.id),
    )
    .map((weapon) => {
      const name = textMap[String(weapon.nameTextMapHash)];
      const key = nameToKey(name);
      return [key, generateWeaponData(weapon, rawWeaponPromotions, rawEquipAffixes, growCurves)];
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
await fs.writeFile(outputPath, stringify(generatedWeapons), "utf8");
