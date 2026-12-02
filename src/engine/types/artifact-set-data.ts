import type { CharacterPropertyKey } from "@/engine/types/core";

export type GeneratedArtifactSetData = {
  id: number;
  bonusPieceCounts: readonly number[];
};

export type GeneratedArtifactSetBonusParams = {
  properties: Partial<Record<CharacterPropertyKey, number>>;
  /** Raw fight properties not yet supported by the calculator; never silently discarded. */
  unsupportedProperties?: Readonly<Record<string, number>>;
  /** Positional parameters, without refinement/talent-level indexing. */
  params: readonly number[];
};

export type GeneratedArtifactSetParams = {
  bonuses: Readonly<Record<number, GeneratedArtifactSetBonusParams>>;
};

export type GeneratedArtifactSetText = {
  name: string;
  /** Bonus descriptions keyed by required piece count, including one-piece sets. */
  bonuses: Readonly<Record<number, string>>;
};

export type GeneratedArtifactSetDatabase = Readonly<Record<string, GeneratedArtifactSetData>>;
export type GeneratedArtifactSetParamsDatabase = Readonly<
  Record<string, GeneratedArtifactSetParams>
>;
export type GeneratedArtifactSetTextDatabase = Readonly<Record<string, GeneratedArtifactSetText>>;
