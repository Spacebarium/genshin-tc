import type { DamageElement } from "@/engine/constants/elements";
import type {
  CharacterCalculationState,
  CharacterPropertyKey,
  CharacterStatKey,
} from "@/engine/types/core";

import { assertNever } from "@/engine/calculation/util/resolver-helpers";

export function readCharacterProperty(
  state: CharacterCalculationState,
  property: CharacterPropertyKey,
): number {
  return state.properties[property];
}

export const DAMAGE_BONUS_PROPERTY_BY_ELEMENT = {
  physical: "physicalDamageBonus",
  anemo: "anemoDamageBonus",
  cryo: "cryoDamageBonus",
  dendro: "dendroDamageBonus",
  electro: "electroDamageBonus",
  geo: "geoDamageBonus",
  hydro: "hydroDamageBonus",
  pyro: "pyroDamageBonus",
} satisfies Record<DamageElement, CharacterPropertyKey>;

export function readElementDamageBonus(
  state: CharacterCalculationState,
  element: DamageElement,
): number {
  return readCharacterProperty(state, DAMAGE_BONUS_PROPERTY_BY_ELEMENT[element]);
}

export function readCharacterStat(
  state: CharacterCalculationState,
  stat: CharacterStatKey,
): number {
  switch (stat) {
    case "baseHp":
    case "baseAtk":
    case "baseDef":
    case "em":
    case "critRate":
    case "critDamage":
    case "energyRecharge":
    case "healingBonus":
      return readCharacterProperty(state, stat);

    case "hp":
      return (
        readCharacterProperty(state, "baseHp") * (1 + readCharacterProperty(state, "hpPercent")) +
        readCharacterProperty(state, "flatHp")
      );

    case "atk":
      return (
        readCharacterProperty(state, "baseAtk") * (1 + readCharacterProperty(state, "atkPercent")) +
        readCharacterProperty(state, "flatAtk")
      );

    case "def":
      return (
        readCharacterProperty(state, "baseDef") * (1 + readCharacterProperty(state, "defPercent")) +
        readCharacterProperty(state, "flatDef")
      );
  }

  return assertNever(stat);
}
