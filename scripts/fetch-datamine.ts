import fs from "node:fs/promises";
import path from "node:path";

const CACHE_DIR = path.resolve(".datamine-cache");

const files = [
  "ExcelBinOutput/AvatarExcelConfigData.json",             // chars + skill depot id
  "ExcelBinOutput/AvatarCurveExcelConfigData.json",        // char growth curve
  "ExcelBinOutput/AvatarPromoteExcelConfigData.json",      // char ascension
  "ExcelBinOutput/AvatarSkillDepotExcelConfigData.json",   // char talent skill id
  "ExcelBinOutput/AvatarSkillExcelConfigData.json",        // char proud skill talent id
  "ExcelBinOutput/ProudSkillExcelConfigData.json",         // char proud skill MVs
  "ExcelBinOutput/AvatarTalentExcelConfigData.json",       // char constellation
  "ExcelBinOutput/WeaponExcelConfigData.json",             // weapons
  "ExcelBinOutput/WeaponCurveExcelConfigData.json",        // weapon growth curve
  "ExcelBinOutput/WeaponPromoteExcelConfigData.json",      // weapon ascension
  "ExcelBinOutput/EquipAffixExcelConfigData.json",         // weapon passive + artifact set effect
  // "ExcelBinOutput/ReliquarySetExcelConfigData.json",  // artifacts?
  "ExcelBinOutput/ElementCoeffExcelConfigData.json",       // reaction level multiplier curves
  "TextMap/TextMapEN.json",
  "TextMap/TextMap_MediumEN.json",

  // "BinOutput/Talent/EquipTalents/ConfigAffix_Bow.json",
  // "BinOutput/Talent/EquipTalents/ConfigAffix_Catalyst.json",
  // "BinOutput/Talent/EquipTalents/ConfigAffix_Claymore.json",
  // "BinOutput/Talent/EquipTalents/ConfigAffix_Pole.json",
  // "BinOutput/Talent/EquipTalents/ConfigAffix_Sword.json",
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
