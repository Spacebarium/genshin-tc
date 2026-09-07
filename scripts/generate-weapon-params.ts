import fs from "node:fs/promises";
import path from "node:path";
import stringify from "json-stringify-pretty-compact";

import type {
  GeneratedWeaponParams,
  GeneratedWeaponParamsDatabase,
  GeneratedWeaponText,
  GeneratedWeaponTextDatabase,
  RefinementValues,
} from "@/engine/types/weapon-data";

import { FIGHT_PROP_MAP } from "./datamine/fight-prop-map";
import { trimParams } from "./datamine/params";
import { readJson } from "./datamine/utils";
import {
  getWeaponGenerationEntries,
  getWeaponRefinementRows,
  type RawEquipAffix,
  type RawWeapon,
} from "./datamine/weapon-generation";
import { loadTextMap } from "./load-text-map";

const IGNORED_PASSIVE_FIGHT_PROPS = new Set([
  // Shield Strength is outside the current damage/stat model.
  "FIGHT_PROP_SHIELD_COST_MINUS_RATIO",
]);

const [rawWeapons, rawEquipAffixes, textMap] = await Promise.all([
  readJson<RawWeapon[]>("WeaponExcelConfigData.json"),
  readJson<RawEquipAffix[]>("EquipAffixExcelConfigData.json"),
  loadTextMap(),
]);

function buildPassiveParams(rows: readonly RawEquipAffix[]): GeneratedWeaponParams["passive"] {
  if (rows.length === 0) return undefined;

  const properties: NonNullable<GeneratedWeaponParams["passive"]>["properties"] = {};
  const propTypes = new Set(
    rows.flatMap((row) =>
      row.addProps.flatMap(({ propType }) => (propType === undefined ? [] : [propType])),
    ),
  );

  for (const propType of propTypes) {
    const property = FIGHT_PROP_MAP[propType as keyof typeof FIGHT_PROP_MAP];
    if (property === undefined) {
      if (IGNORED_PASSIVE_FIGHT_PROPS.has(propType)) continue;
      throw new Error(`Unsupported weapon passive fight prop ${propType}`);
    }

    properties[property] = [
      -1,
      ...rows.map((row) => row.addProps.find((prop) => prop.propType === propType)?.value ?? 0),
    ];
  }

  const trimmedParams = rows.map((row) => trimParams(row.paramList));
  const paramCount = Math.max(0, ...trimmedParams.map((params) => params.length));
  const params: RefinementValues[] = Array.from({ length: paramCount }, (_, paramIndex) => [
    -1,
    ...trimmedParams.map((row) => row[paramIndex] ?? 0),
  ]);

  return { properties, params };
}

function requiredText(hash: number, label: string): string {
  const value = textMap[hash];
  if (value === undefined) throw new Error(`Missing ${label} text map hash ${hash}`);
  return value;
}

function buildWeaponText(name: string, rows: readonly RawEquipAffix[]): GeneratedWeaponText {
  if (rows.length === 0) return { name };

  const passiveNames = new Set(
    rows.map((row) => requiredText(row.nameTextMapHash, "weapon passive name")),
  );
  if (passiveNames.size !== 1) {
    throw new Error(`Weapon "${name}" has inconsistent passive names across refinements`);
  }

  return {
    name,
    passive: {
      name: passiveNames.values().next().value!,
      descriptions: rows.map((row) =>
        requiredText(row.descTextMapHash, "weapon passive description"),
      ),
    },
  };
}

const artifacts = getWeaponGenerationEntries(rawWeapons, textMap).map((entry) => {
  const rows = getWeaponRefinementRows(rawEquipAffixes, entry.weapon.skillAffix[0] ?? 0);
  const passive = buildPassiveParams(rows);
  const params: GeneratedWeaponParams = passive === undefined ? {} : { passive };
  return { key: entry.key, params, text: buildWeaponText(entry.name, rows) };
});

const generatedParams: GeneratedWeaponParamsDatabase = Object.fromEntries(
  artifacts.map(({ key, params }) => [key, params]),
);
const generatedText: GeneratedWeaponTextDatabase = Object.fromEntries(
  artifacts.map(({ key, text }) => [key, text]),
);

const paramsOutputPath = path.resolve("src/engine/generated/weapon-params.json");
const textOutputPath = path.resolve("src/engine/generated/weapon-text.json");
await fs.mkdir(path.dirname(paramsOutputPath), { recursive: true });
await Promise.all([
  fs.writeFile(paramsOutputPath, stringify(generatedParams), "utf8"),
  fs.writeFile(textOutputPath, stringify(generatedText), "utf8"),
]);
