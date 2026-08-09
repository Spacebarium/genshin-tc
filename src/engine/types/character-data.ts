import type { CharacterKey } from "@/engine/constants/character-map";
import type { DamageElement } from "@/engine/constants/elements";
import type { BaseStatKey, BasicStatKey } from "@/engine/types/core";

export type CharacterAscensionBonus =
  | {
      type: "stat";
      stat: BasicStatKey;
      value: number;
    }
  | {
      type: "damage-bonus";
      element: DamageElement;
      value: number;
    };

export type GeneratedCharacterData = {
  id: number;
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

export type GeneratedCharacterDatabase = Partial<Record<CharacterKey, GeneratedCharacterData>>;
