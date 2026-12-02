import fs from "node:fs/promises";
import path from "node:path";
import stringify from "json-stringify-pretty-compact";

import type {
  GeneratedArtifactSetDatabase,
  GeneratedArtifactSetParamsDatabase,
  GeneratedArtifactSetTextDatabase,
} from "@/engine/types/artifact-set-data";

import {
  getArtifactSetGenerationEntries,
  type RawArtifactSet,
} from "./datamine/artifact-set-generation";
import { readJson } from "./datamine/utils";
import type { RawEquipAffix } from "./datamine/weapon-generation";
import { loadTextMap } from "./load-text-map";

const [sets, affixes, textMap] = await Promise.all([
  readJson<RawArtifactSet[]>("ReliquarySetExcelConfigData.json"),
  readJson<RawEquipAffix[]>("EquipAffixExcelConfigData.json"),
  loadTextMap(),
]);
const entries = getArtifactSetGenerationEntries(sets, affixes, textMap);
const data: GeneratedArtifactSetDatabase = Object.fromEntries(entries.map((e) => [e.key, e.data]));
const params: GeneratedArtifactSetParamsDatabase = Object.fromEntries(
  entries.map((e) => [e.key, e.params]),
);
const text: GeneratedArtifactSetTextDatabase = Object.fromEntries(
  entries.map((e) => [e.key, e.text]),
);

const outputDir = path.resolve("src/engine/generated");
const previous: GeneratedArtifactSetDatabase = await fs
  .readFile(path.join(outputDir, "artifact-sets.json"), "utf8")
  .then(JSON.parse)
  .catch(() => ({}));
const previousIds = new Set(Object.values(previous).map((set) => set.id));
const currentIds = new Set(Object.values(data).map((set) => set.id));
for (const [key, set] of Object.entries(data)) {
  if (!previousIds.has(set.id)) console.log(`+ ${set.id}: ${key}`);
}
for (const [key, set] of Object.entries(previous)) {
  if (!currentIds.has(set.id)) console.log(`- ${set.id}: ${key}`);
}
await fs.mkdir(outputDir, { recursive: true });
await Promise.all([
  fs.writeFile(path.join(outputDir, "artifact-sets.json"), stringify(data), "utf8"),
  fs.writeFile(path.join(outputDir, "artifact-set-params.json"), stringify(params), "utf8"),
  fs.writeFile(path.join(outputDir, "artifact-set-text.json"), stringify(text), "utf8"),
]);
