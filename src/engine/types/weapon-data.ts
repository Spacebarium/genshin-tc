import type { CharacterPropertyKey, WeaponType } from "@/engine/types/core";

export type RefinementValues = readonly number[];

export type GeneratedWeaponSecondaryStat = {
  property: CharacterPropertyKey;
  base: number;
  curve: readonly number[];
};

export type GeneratedWeaponData = {
  id: number;
  weaponType: WeaponType;
  rarity: number;
  maxRefinement: 1 | 5;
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
};

export type GeneratedWeaponParams = {
  passive?: {
    properties: Partial<Record<CharacterPropertyKey, RefinementValues>>;
    params: readonly RefinementValues[];
  };
};

export type GeneratedWeaponText = {
  name: string;
  passive?: {
    name: string;
    descriptions: readonly string[];
  };
};

export type GeneratedWeaponDatabase = Readonly<Record<string, GeneratedWeaponData>>;
export type GeneratedWeaponParamsDatabase = Readonly<Record<string, GeneratedWeaponParams>>;
export type GeneratedWeaponTextDatabase = Readonly<Record<string, GeneratedWeaponText>>;
