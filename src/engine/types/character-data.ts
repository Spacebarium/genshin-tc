import type { DamageElement } from "@/engine/constants/elements";
import type { BasicStatKey } from "@/engine/types/core";

export type GeneratedCharacterStats = {
  base: {
    hp: number;
    atk: number;
    def: number;
  };

  curves: {
    hp: number[];
    atk: number[];
    def: number[];
  };

  inherent: {
    critRate: number;
    critDamage: number;
    energyRecharge: number;
    em: number;
  };

  ascensions: {
    ascension: number;
    normalMaxLevel: number;

    base: {
      hp: number;
      atk: number;
      def: number;
    };

    bonusStat:
      | {
          type: "stat";
          stat: BasicStatKey;
          value: number;
        }
      | {
          type: "damage-bonus";
          element: DamageElement;
          value: number;
        }
      | null;
  }[];
};
