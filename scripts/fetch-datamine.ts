import fs from "node:fs/promises";
import path from "node:path";

const CACHE_DIR = path.resolve(".datamine-cache");

const files = [
  "ExcelBinOutput/AvatarExcelConfigData.json",
  "ExcelBinOutput/AvatarCurveExcelConfigData.json",
  "ExcelBinOutput/AvatarPromoteExcelConfigData.json",
  "ExcelBinOutput/WeaponExcelConfigData.json",
  "ExcelBinOutput/WeaponCurveExcelConfigData.json",
  "ExcelBinOutput/WeaponPromoteExcelConfigData.json",
  "ExcelBinOutput/EquipAffixExcelConfigData.json",
  "TextMap/TextMapEN.json",
  "TextMap/TextMap_MediumEN.json",
];

async function fetchFile(filePath: string) {
  const url = `https://gitlab.com/Dimbreath/animegamedata2/-/raw/main/${filePath}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to fetch ${filePath}: ${response.status}`);
  }

  const data = await response.text();
  const outputPath = path.join(CACHE_DIR, path.basename(filePath));

  await fs.writeFile(outputPath, data);
}

await fs.mkdir(CACHE_DIR, { recursive: true });

for (const file of files) {
  await fetchFile(file);
}
