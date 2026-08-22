import fs from "node:fs/promises";
import path from "node:path";

export function nameToKey(name: string): string {
  const words = name
    .replace(/['’]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/);

  return words
    .map((word, index) =>
      index === 0
        ? word.charAt(0).toLowerCase() + word.slice(1)
        : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join("");
}

export async function readJson<T>(filename: string): Promise<T> {
  const inputPath = path.resolve(".datamine-cache", filename);
  const raw = await fs.readFile(inputPath, "utf8");

  return JSON.parse(raw) as T;
}
