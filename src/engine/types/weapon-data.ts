import type { DamageElement } from "@/engine/constants/elements";
import type { CharacterStatComponent } from "@/engine/types/core";

export type FightPropTarget =
  | {
      type: "stat";
      stat: CharacterStatComponent;
    }
  | {
      type: "damage-bonus";
      element: DamageElement;
    };

export type RefinementValues = readonly number[];

export type GeneratedWeaponProp = {
  target: FightPropTarget;
  base: number;
  curve: readonly number[];
};

export type GeneratedWeaponRefinement = {
  stats: Partial<Record<Extract<FightPropTarget, { type: "stat" }>["stat"], RefinementValues>>;
  damageBonuses: Partial<
    Record<Extract<FightPropTarget, { type: "damage-bonus" }>["element"], RefinementValues>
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
