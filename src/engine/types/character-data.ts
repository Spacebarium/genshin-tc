import type {
  BaseStatKey,
  CharacterGroup,
  CharacterPropertyKey,
  WeaponType,
} from "@/engine/types/core";
import type { DamageElement } from "@/engine/constants/elements";

export type CharacterAscensionBonus = {
  property: CharacterPropertyKey;
  value: number;
};

export type GeneratedCharacterData = {
  id: number;
  element: DamageElement;
  weaponType: WeaponType;
  characterGroups: readonly CharacterGroup[];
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
};

export type GeneratedCharacterDatabase = Record<string, GeneratedCharacterData>;
