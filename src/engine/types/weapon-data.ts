import type { DamageElement } from "@/engine/constants/elements";
import type { BasicStatKey } from "@/engine/types/core";

export type WeaponSecondaryStat =
  | {
      type: "stat";
      stat: BasicStatKey;
      base: number;
      curve: number[];
    }
  | {
      type: "damage-bonus";
      element: DamageElement;
      base: number;
      curve: number[];
    };

/**
 * Sentinel-first refinement values: [-1, R1, ...].
 * Not a fixed-length tuple because quest/event weapons can have fewer than 5
 * refinements (e.g. R1 only). Also kept as plain number[] so it casts
 * directly from JSON (tuples would require an `as unknown` bridge).
 * Index by refinement rank: values[1] = R1 ... values[5] = R5.
 */
export type RefinementValues = number[];

export type GeneratedWeaponRefinement = {
  basic: Partial<Record<BasicStatKey, RefinementValues>>;
  damageBonuses: Partial<Record<DamageElement, RefinementValues>>;
  params: RefinementValues[];
};

export type GeneratedWeaponData = {
  id: number;

  baseAtk: {
    base: number;
    curve: number[];
  };

  /** null for 1* weapons that have no secondary stat */
  secondaryStat: WeaponSecondaryStat | null;

  ascensions: {
    ascension: number;
    normalMaxLevel: number;
    baseAtk: number;
  }[];

  refinement: GeneratedWeaponRefinement;
};

export type GeneratedWeaponDatabase = Record<string, GeneratedWeaponData>;
