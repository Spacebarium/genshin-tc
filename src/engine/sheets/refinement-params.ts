import type {
  GeneratedWeaponParams,
  GeneratedWeaponText,
  RefinementValues,
} from "@/engine/types/weapon-data";
import type { CharacterPropertyKey } from "@/engine/types/core";

export type RefinementParamReader = {
  param(index: number): RefinementValues;
  property(property: CharacterPropertyKey): RefinementValues;
};

export function makeRefinementParams(
  params: GeneratedWeaponParams,
  text: GeneratedWeaponText,
): RefinementParamReader {
  if ((params.passive === undefined) !== (text.passive === undefined)) {
    throw new Error(`Weapon "${text.name}" passive parameters and text do not match`);
  }

  return {
    param(index) {
      const value = params.passive?.params[index];
      if (value === undefined) {
        throw new Error(`Missing passive parameter ${index} for weapon "${text.name}"`);
      }
      return value;
    },
    property(property) {
      const value = params.passive?.properties[property];
      if (value === undefined) {
        throw new Error(`Missing passive property "${property}" for weapon "${text.name}"`);
      }
      return value;
    },
  };
}
