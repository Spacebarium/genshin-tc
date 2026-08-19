import data from "@/engine/generated/reaction-level-multiplier.json";

export function getReactionLevelMultiplier(level: number): number {
  const multiplier = data[level];

  if (level < 1 || multiplier === undefined) {
    throw new Error(`No reaction level multiplier for level ${level}`);
  }

  return multiplier;
}
