import type { CharacterState } from "@/engine/types/core";

export function meetsConstellationRequirement(
  minConstellation: number | undefined,
  character: Pick<CharacterState, "constellation"> | undefined,
): boolean {
  if (minConstellation === undefined) return true;
  if (character === undefined) {
    throw new Error(`Constellation requirement C${minConstellation} has no character to check`);
  }
  return character.constellation >= minConstellation;
}
