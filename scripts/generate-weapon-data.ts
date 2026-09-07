import fs from "node:fs/promises";
import path from "node:path";
import stringify from "json-stringify-pretty-compact";

import type {
  GeneratedWeaponData,
  GeneratedWeaponDatabase,
  GeneratedWeaponSecondaryStat,
} from "@/engine/types/weapon-data";

import { FIGHT_PROP_MAP } from "./datamine/fight-prop-map";
import { loadWeaponGrowCurves, type GrowCurves } from "./datamine/load-grow-curves";
import { readJson } from "./datamine/utils";
import {
  getWeaponGenerationEntries,
  getWeaponMaxRefinement,
  getWeaponRefinementRows,
  type RawEquipAffix,
  type RawWeapon,
  type RawWeaponProp,
} from "./datamine/weapon-generation";
import { loadTextMap } from "./load-text-map";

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
  if (!curve) throw new Error(`Missing weapon grow curve: ${curveType}`);
  return curve;
}

function resolveSecondaryStat(
  weaponId: number,
  prop: RawWeaponProp | undefined,
  growCurves: GrowCurves,
): GeneratedWeaponSecondaryStat | null {
  if (!prop || !prop.propType) return null;

  const property = FIGHT_PROP_MAP[prop.propType as keyof typeof FIGHT_PROP_MAP];
  if (!property) {
    throw new Error(`Unsupported secondary fight prop ${prop.propType} on weapon ${weaponId}`);
  }

  return {
    property,
    base: prop.initValue,
    curve: getGrowCurve(growCurves, prop.type),
  };
}

function generateWeaponData(
  entry: ReturnType<typeof getWeaponGenerationEntries>[number],
  promotions: readonly RawWeaponPromotion[],
  affixes: readonly RawEquipAffix[],
  curves: GrowCurves,
): GeneratedWeaponData {
  const { weapon, weaponType } = entry;
  const baseAtkProp = weapon.weaponProp[0];
  if (!baseAtkProp) throw new Error(`Weapon ${weapon.id} has no primary weapon prop`);
  if (baseAtkProp.propType !== "FIGHT_PROP_BASE_ATTACK") {
    throw new Error(
      `Expected weapon ${weapon.id} primary prop to be FIGHT_PROP_BASE_ATTACK, got ${baseAtkProp.propType}`,
    );
  }

  const weaponPromotions = promotions
    .filter((promotion) => promotion.weaponPromoteId === weapon.weaponPromoteId)
    .sort((a, b) => a.promoteLevel - b.promoteLevel);
  const refinementRows = getWeaponRefinementRows(affixes, weapon.skillAffix[0] ?? 0);

  return {
    id: weapon.id,
    weaponType,
    rarity: weapon.rankLevel,
    maxRefinement: getWeaponMaxRefinement(refinementRows),
    baseAtk: {
      base: baseAtkProp.initValue,
      curve: getGrowCurve(curves, baseAtkProp.type),
    },
    secondaryStat: resolveSecondaryStat(weapon.id, weapon.weaponProp[1], curves),
    ascensions: weaponPromotions.map((promotion, index) => ({
      ascension: promotion.promoteLevel ?? index,
      normalMaxLevel: promotion.unlockMaxLevel,
      baseAtk:
        promotion.addProps.find((prop) => prop.propType === "FIGHT_PROP_BASE_ATTACK")?.value ?? 0,
    })),
  };
}

const generatedWeapons: GeneratedWeaponDatabase = Object.fromEntries(
  getWeaponGenerationEntries(rawWeapons, textMap).map((entry) => [
    entry.key,
    generateWeaponData(entry, rawWeaponPromotions, rawEquipAffixes, growCurves),
  ]),
);

const outputPath = path.resolve("src/engine/generated/weapons.json");
const previousWeapons: GeneratedWeaponDatabase = await fs
  .readFile(outputPath, "utf8")
  .then(JSON.parse)
  .catch(() => ({}));

const previousIds = new Set(Object.values(previousWeapons).map((weapon) => weapon.id));
const currentIds = new Set(Object.values(generatedWeapons).map((weapon) => weapon.id));
for (const [key, weapon] of Object.entries(generatedWeapons)) {
  if (!previousIds.has(weapon.id)) console.log(`+ ${weapon.id}: ${key}`);
}
for (const [key, weapon] of Object.entries(previousWeapons)) {
  if (!currentIds.has(weapon.id)) console.log(`- ${weapon.id}: ${key}`);
}

await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, stringify(generatedWeapons), "utf8");
