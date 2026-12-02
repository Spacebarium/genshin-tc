import type {
  GeneratedArtifactSetParams,
  GeneratedArtifactSetText,
} from "@/engine/types/artifact-set-data";
import type { CharacterPropertyKey } from "@/engine/types/core";

export function makeArtifactSetParams(
  params: GeneratedArtifactSetParams,
  text: GeneratedArtifactSetText,
) {
  return {
    param(pieces: number, index: number): number {
      const value = params.bonuses[pieces]?.params[index];
      if (value === undefined) {
        throw new Error(`Missing ${pieces}pc parameter ${index} for artifact set "${text.name}"`);
      }
      return value;
    },
    property(pieces: number, property: CharacterPropertyKey): number {
      const value = params.bonuses[pieces]?.properties[property];
      if (value === undefined) {
        throw new Error(
          `Missing ${pieces}pc property "${property}" for artifact set "${text.name}"`,
        );
      }
      return value;
    },
  };
}
