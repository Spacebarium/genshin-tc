import type { DamageElement } from "@/engine/constants/elements";
import type { CharacterPropertyKey, ResolvedCharacter } from "@/engine/types/core";

export function readCharacterProperty(
  character: ResolvedCharacter,
  property: CharacterPropertyKey,
): number {
  return character.properties[property];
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

export function readElementDamageBonus(character: ResolvedCharacter, element: DamageElement): number {
  return readCharacterProperty(character, DAMAGE_BONUS_PROPERTY_BY_ELEMENT[element]);
}
