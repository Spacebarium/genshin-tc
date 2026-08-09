import type { WeaponKey } from "@/engine/constants/weapon-map";
import type { DamageElement } from "@/engine/constants/elements";
import type { BasicStatKey } from "@/engine/types/core";

export type WeaponSecondaryStat = {
  type: "stat";
  stat: BasicStatKey;
  base: number;
  curve: number[];
} | {
  type: "damage-bonus";
  element: DamageElement;
  base: number;
  curve: number[];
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
};

export type GeneratedWeaponDatabase = Partial<Record<WeaponKey, GeneratedWeaponData>>;
