import fs from "node:fs/promises";

export async function loadTextMap(): Promise<Record<number, string | undefined>> {
  const [mediumRaw, normalRaw] = await Promise.all([
    fs.readFile(".datamine-cache/TextMap_MediumEN.json", "utf8"),
    fs.readFile(".datamine-cache/TextMapEN.json", "utf8"),
  ]);

  return {
    ...(JSON.parse(mediumRaw) as Record<number, string>),
    ...(JSON.parse(normalRaw) as Record<number, string>),
  };
}
