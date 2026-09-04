import type { BaseStatKey, CharacterPropertyKey, WeaponType } from "@/engine/types/core";

export type CharacterAscensionBonus = {
  property: CharacterPropertyKey;
  value: number;
};

export type GeneratedCharacterParams = {
  normal: number[][];
  skill: number[][];
  burst: number[][];
  sprint?: number[][];
  passive1?: number[];
  passive2?: number[];
  passive3?: number[];

  /**
   * Quest-unlocked passives:
   * Witch's Eve Rite, Lucid Revelation, Traveler upgrade, etc.
   */
  specialPassive?: number[];

  c1: number[];
  c2: number[];
  c3: number[];
  c4: number[];
  c5: number[];
  c6: number[];
};

export type GeneratedCharacterData = {
  id: number;
  weaponType: WeaponType;
  base: Record<BaseStatKey, number>;
  curves: Record<BaseStatKey, number[]>;

  inherent: {
    critRate: number;
    critDamage: number;
    energyRecharge: number;
    em: number;
  };

  ascensions: {
    ascension: number;
    normalMaxLevel: number;
    base: Record<BaseStatKey, number>;
    bonusStat: CharacterAscensionBonus;
  }[];

  params: GeneratedCharacterParams;
};

export type GeneratedCharacterDatabase = Record<string, GeneratedCharacterData>;
