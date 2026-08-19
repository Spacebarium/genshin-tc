import fs from "node:fs/promises";
import path from "node:path";

type RawElementCoeff = {
  level?: number;
  playerElementLevelCo: number;
};

const inputPath = path.resolve(".datamine-cache/ElementCoeffExcelConfigData.json");
const outputPath = path.resolve("src/engine/generated/reaction-level-multiplier.json");
const rows = JSON.parse(await fs.readFile(inputPath, "utf8")) as RawElementCoeff[];
const maxLevel = Math.max(...rows.map((row) => row.level ?? 0));
const multipliers = new Array<number>(maxLevel + 1).fill(-1);

for (const row of rows) {
  if (row.level === undefined) continue;
  multipliers[row.level] = row.playerElementLevelCo;
}

await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, JSON.stringify(multipliers, null, 2), "utf8");
