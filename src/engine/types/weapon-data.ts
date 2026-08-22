import type { CharacterPropertyKey } from "@/engine/types/core";

export type RefinementValues = readonly number[];

export type GeneratedWeaponSecondaryStat = {
  property: CharacterPropertyKey;
  base: number;
  curve: readonly number[];
};

export type GeneratedWeaponRefinement = {
  properties: Partial<Record<CharacterPropertyKey, RefinementValues>>;
  params: readonly RefinementValues[];
};

export type GeneratedWeaponData = {
  id: number;
  baseAtk: {
    base: number;
    curve: readonly number[];
  };
  secondaryStat: GeneratedWeaponSecondaryStat | null;
  ascensions: readonly {
    ascension: number;
    normalMaxLevel: number;
    baseAtk: number;
  }[];

  refinement: GeneratedWeaponRefinement;
};

export type GeneratedWeaponDatabase = Readonly<Record<string, GeneratedWeaponData>>;
