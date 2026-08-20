import type { CharacterPropertyTarget } from "@/engine/calculation/util/apply-character-properties";

export type RefinementValues = readonly number[];

export type GeneratedWeaponProp = {
  target: CharacterPropertyTarget;
  base: number;
  curve: readonly number[];
};

export type GeneratedWeaponRefinement = {
  stats: Partial<Record<Extract<CharacterPropertyTarget, { type: "stat" }>["stat"], RefinementValues>>;
  damageBonuses: Partial<
    Record<Extract<CharacterPropertyTarget, { type: "damage-bonus" }>["element"], RefinementValues>
  >;
  params: readonly RefinementValues[];
};

export type GeneratedWeaponData = {
  id: number;
  baseAtk: {
    base: number;
    curve: readonly number[];
  };
  secondaryStat: GeneratedWeaponProp | null;
  ascensions: readonly {
    ascension: number;
    normalMaxLevel: number;
    baseAtk: number;
  }[];

  refinement: GeneratedWeaponRefinement;
};

export type GeneratedWeaponDatabase = Readonly<Record<string, GeneratedWeaponData>>;
