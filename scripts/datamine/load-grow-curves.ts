import fs from "node:fs/promises";
import path from "node:path";

type RawCurveInfo = {
  type: string;
  value: number;
};

type RawAvatarCurve = {
  curveInfos: RawCurveInfo[];
  level: number;
};

export type GrowCurves = Record<string, number[]>;

export async function loadAvatarGrowCurves(): Promise<GrowCurves> {
  const inputPath = path.resolve(".datamine-cache/AvatarCurveExcelConfigData.json");
  const obj: RawAvatarCurve[] = JSON.parse(await fs.readFile(inputPath, "utf8"));
  const curves: GrowCurves = {};

  for (const { curveInfos, level } of obj) {
    for (const { type, value } of curveInfos) {
      curves[type] ??= [-1];
      curves[type][level] = value;
    }
  }

  return curves;
}

export async function loadWeaponGrowCurves(): Promise<GrowCurves> {
  const inputPath = path.resolve(".datamine-cache/WeaponCurveExcelConfigData.json");
  const obj: RawAvatarCurve[] = JSON.parse(await fs.readFile(inputPath, "utf8"));
  const curves: GrowCurves = {};

  for (const { curveInfos, level } of obj) {
    for (const { type, value } of curveInfos) {
      curves[type] ??= [-1];
      curves[type][level] = value;
    }
  }

  return curves;
}
